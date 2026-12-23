import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import * as WebBrowser from "expo-web-browser";
import { useMutation, useQuery } from "convex/react";
import { api } from "../convex/_generated/api";
import { Id } from "../convex/_generated/dataModel";
import { s, c, radius, shadowCard } from "./ui";
import { BuddyPeekCard, FloatingBuddy } from "./AuraBuddy";

// Gallery HR "My Info" (3-Tab Self-Service Profile):
//   - Header: Avatar photo picker, Preferred Name, Job Title, Employee Number (e.g. Number: I004)
//   - Tab 1 (Personal): Initials, First Name, Middle Name, Last Name, Preferred Name, Full Name,
//     Title, Date of Birth, Phone, Emergency Contact, About (editable by employee)
//   - Tab 2 (Job): Employee Number, Clock Employee Number, Clock Card Number, MSPS Number,
//     Hire Date, Employment Status (Probation / Confirmed), EPF Number, ETF Number, Dept, Manager
//   - Tab 3 (Documents): View/download HR letters & upload personal documents to Convex Storage.

type Props = {
  orgId: Id<"organizations">;
  onDone: () => void;
  onSignOut?: () => void;
};

type InfoTab = "personal" | "job" | "documents";

export default function MyProfile({ orgId, onDone, onSignOut }: Props) {
  const info = useQuery(api.directory.myInfo, { orgId });
  const docs = useQuery(api.documents.mine, { orgId });

  const update = useMutation(api.directory.updateMyProfile);
  const avatarUploadUrl = useMutation(api.directory.avatarUploadUrl);
  const docUploadUrl = useMutation(api.documents.uploadUrl);
  const addDocument = useMutation(api.documents.add);
  const removeDocument = useMutation(api.documents.remove);

  const [tab, setTab] = useState<InfoTab>("personal");
  const [editing, setEditing] = useState(false);

  // Personal form state (populated once `info` loads)
  const [initials, setInitials] = useState("");
  const [firstName, setFirstName] = useState("");
  const [middleName, setMiddleName] = useState("");
  const [lastName, setLastName] = useState("");
  const [preferredName, setPreferredName] = useState("");
  const [fullName, setFullName] = useState("");
  const [title, setTitle] = useState("");
  const [dob, setDob] = useState("");
  const [phone, setPhone] = useState("");
  const [emergency, setEmergency] = useState("");
  const [about, setAbout] = useState("");
  const [photo, setPhoto] = useState<string | null>(null);
  const [storageId, setStorageId] = useState<Id<"_storage"> | null>(null);

  // Document upload form
  const [docTitle, setDocTitle] = useState("");
  const [docCat, setDocCat] = useState<"letter" | "id" | "tax" | "medical" | "other">("id");
  const [uploadingDoc, setUploadingDoc] = useState(false);

  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);

  useEffect(() => {
    if (!info) return;
    setInitials(info.personal.initials ?? "");
    setFirstName(info.personal.firstName ?? "");
    setMiddleName(info.personal.middleName ?? "");
    setLastName(info.personal.lastName ?? "");
    setPreferredName(info.personal.preferredName ?? "");
    setFullName(info.personal.fullName ?? "");
    setTitle(info.personal.title ?? "");
    setDob(info.personal.dateOfBirth ?? "");
    setPhone(info.personal.phone ?? "");
    setEmergency(info.personal.emergencyContact ?? "");
    setAbout(info.personal.about ?? "");
    if (info.avatarUrl) setPhoto(info.avatarUrl);
  }, [info]);

  if (info === undefined) {
    return (
      <View style={[s.screen, { backgroundColor: "transparent", justifyContent: "center" }]}>
        <ActivityIndicator color={c.brand} />
      </View>
    );
  }

  async function pickPhoto() {
    setError(null);
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      setError("Photo permission is off. Turn it on in Settings.");
      return;
    }
    const picked = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.6,
    });
    if (picked.canceled) return;

    const asset = picked.assets[0];
    setUploadingAvatar(true);
    try {
      const url = await avatarUploadUrl({ orgId });
      const blob = await (await fetch(asset.uri)).blob();
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": asset.mimeType ?? "image/jpeg" },
        body: blob,
      });
      if (!res.ok) throw new Error("Upload failed.");
      const { storageId: id } = (await res.json()) as { storageId: Id<"_storage"> };
      setStorageId(id);
      setPhoto(asset.uri);
      await update({ orgId, avatarStorageId: id });
      setSaved("Profile photo updated.");
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setUploadingAvatar(false);
    }
  }

  async function savePersonal() {
    setBusy(true);
    setError(null);
    setSaved(null);
    try {
      await update({
        orgId,
        initials: initials.trim() || undefined,
        firstName: firstName.trim() || undefined,
        middleName: middleName.trim() || undefined,
        lastName: lastName.trim() || undefined,
        preferredName: preferredName.trim() || undefined,
        fullName: fullName.trim() || info!.personal.fullName,
        title: title.trim() || undefined,
        dateOfBirth: dob.trim(),
        phone: phone.trim() || undefined,
        emergencyContact: emergency.trim() || undefined,
        about: about.trim() || undefined,
        avatarStorageId: storageId ?? undefined,
      });
      setEditing(false);
      setSaved("Personal info saved.");
    } catch (e) {
      const raw = e instanceof Error ? e.message : String(e);
      setError(raw.replace(/^[\s\S]*Uncaught Error:\s*/, "").split("\n")[0]);
    } finally {
      setBusy(false);
    }
  }

  async function uploadDoc() {
    if (!docTitle.trim()) {
      setError("Enter a title for the document first (e.g. NIC Copy).");
      return;
    }
    setError(null);
    setSaved(null);
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      setError("Media permission is off. Turn it on in Settings.");
      return;
    }
    const picked = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      quality: 0.75,
    });
    if (picked.canceled) return;

    const asset = picked.assets[0];
    setUploadingDoc(true);
    try {
      const url = await docUploadUrl({ orgId });
      const blob = await (await fetch(asset.uri)).blob();
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": asset.mimeType ?? "image/jpeg" },
        body: blob,
      });
      if (!res.ok) throw new Error("Document upload failed.");
      const { storageId: id } = (await res.json()) as { storageId: Id<"_storage"> };
      await addDocument({
        orgId,
        title: docTitle.trim(),
        category: docCat,
        storageId: id,
        fileName: asset.fileName ?? `${docTitle.trim().toLowerCase().replace(/\s+/g, "-")}.jpg`,
      });
      setDocTitle("");
      setSaved("Document uploaded.");
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setUploadingDoc(false);
    }
  }

  const mon = info.personal.fullName.trim().charAt(0).toUpperCase() || "?";

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: "transparent" }}
      contentContainerStyle={{ paddingHorizontal: 18, paddingTop: 10, paddingBottom: 32 }}
    >
      {/* Top nav bar */}
      <View style={styles.topRow}>
        <TouchableOpacity onPress={onDone}>
          <Text style={styles.backTxt}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>My Info</Text>
        {onSignOut ? (
          <TouchableOpacity onPress={onSignOut}>
            <Text style={[styles.backTxt, { color: c.ink2 }]}>Sign out</Text>
          </TouchableOpacity>
        ) : (
          <View style={{ width: 52 }} />
        )}
      </View>

      {/* Airy AURA Profile Card with Sprout peeking playfully on top */}
      <BuddyPeekCard
        align="center"
        character="sprout"
        mood={saved ? "happy" : "idle"}
        cardStyle={styles.banner}
        containerStyle={{ marginTop: 52 }}
      >
        <TouchableOpacity onPress={pickPhoto} disabled={uploadingAvatar} style={styles.avatarRing}>
          {photo ? (
            <Image source={{ uri: photo }} style={{ width: 68, height: 68, borderRadius: 999 }} />
          ) : (
            <Text style={styles.avatarTxt}>{mon}</Text>
          )}
        </TouchableOpacity>
        <Text style={styles.bannerName}>{info.personal.preferredName || info.personal.fullName}</Text>
        {info.job.jobTitle && <Text style={styles.bannerTitle}>{info.job.jobTitle}</Text>}
        <Text style={styles.bannerNum}>
          {info.job.employeeNumber ? `Number: ${info.job.employeeNumber}` : info.email}
        </Text>
      </BuddyPeekCard>

      {/* 3-Tab Segmented Bar: Personal | Job | Documents */}
      <View style={styles.segWrap}>
        {(
          [
            { k: "personal", l: "Personal" },
            { k: "job", l: "Job" },
            { k: "documents", l: "Documents" },
          ] as const
        ).map((t) => {
          const on = tab === t.k;
          return (
            <TouchableOpacity
              key={t.k}
              onPress={() => {
                setTab(t.k);
                setError(null);
                setSaved(null);
              }}
              style={[styles.segBtn, on && styles.segBtnOn]}
            >
              <Text style={[styles.segTxt, on && styles.segTxtOn]}>{t.l}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {error && <Text style={s.error}>{error}</Text>}
      {saved && <Text style={s.ok}>{saved}</Text>}

      {/* TAB 1: PERSONAL INFORMATION */}
      {tab === "personal" && (
        <View style={s.card}>
          <View style={styles.secHead}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <View style={styles.accentBar} />
              <Text style={styles.secTitle}>Basic Information</Text>
            </View>
            <TouchableOpacity onPress={() => setEditing((v) => !v)}>
              <Text style={{ color: c.brand, fontSize: 13, fontWeight: "500" }}>
                {editing ? "Cancel" : "Edit"}
              </Text>
            </TouchableOpacity>
          </View>

          {!editing ? (
            <>
              <ReadField label="Initials" value={info.personal.initials} />
              <ReadField label="First Name" value={info.personal.firstName} />
              <ReadField label="Middle Name" value={info.personal.middleName} />
              <ReadField label="Last Name" value={info.personal.lastName} />
              <ReadField label="Preferred Name" value={info.personal.preferredName} />
              <ReadField label="Full Name" value={info.personal.fullName} />
              <ReadField label="Title" value={info.personal.title} />
              <ReadField label="Date Of Birth" value={info.personal.dateOfBirth} />
              <ReadField label="Phone" value={info.personal.phone} />
              <ReadField label="Emergency Contact" value={info.personal.emergencyContact} />
              <ReadField label="About" value={info.personal.about} last />
            </>
          ) : (
            <>
              <Text style={s.label}>Initials</Text>
              <TextInput style={s.input} value={initials} onChangeText={setInitials} placeholder="S.R." />
              <Text style={s.label}>First Name</Text>
              <TextInput style={s.input} value={firstName} onChangeText={setFirstName} />
              <Text style={s.label}>Middle Name</Text>
              <TextInput style={s.input} value={middleName} onChangeText={setMiddleName} />
              <Text style={s.label}>Last Name</Text>
              <TextInput style={s.input} value={lastName} onChangeText={setLastName} />
              <Text style={s.label}>Preferred Name</Text>
              <TextInput style={s.input} value={preferredName} onChangeText={setPreferredName} />
              <Text style={s.label}>Full Name</Text>
              <TextInput style={s.input} value={fullName} onChangeText={setFullName} />
              <Text style={s.label}>Title</Text>
              <TextInput style={s.input} value={title} onChangeText={setTitle} placeholder="Mr. / Ms." />
              <Text style={s.label}>Date Of Birth (YYYY-MM-DD)</Text>
              <TextInput style={s.input} value={dob} onChangeText={setDob} placeholder="2000-09-12" />
              <Text style={s.label}>Phone</Text>
              <TextInput style={s.input} value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
              <Text style={s.label}>Emergency Contact</Text>
              <TextInput style={s.input} value={emergency} onChangeText={setEmergency} />
              <Text style={s.label}>About</Text>
              <TextInput style={s.input} value={about} onChangeText={setAbout} multiline />

              <TouchableOpacity style={s.button} onPress={savePersonal} disabled={busy}>
                {busy ? <ActivityIndicator color={c.onDark} /> : <Text style={s.buttonText}>Save changes</Text>}
              </TouchableOpacity>
            </>
          )}
        </View>
      )}

      {/* TAB 2: JOB INFORMATION (Read-only HR facts matching Gallery HR) */}
      {tab === "job" && (
        <View style={s.card}>
          <View style={styles.secHead}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <View style={styles.accentBar} />
              <Text style={styles.secTitle}>Job Information</Text>
            </View>
          </View>
          <ReadField label="Number" value={info.job.employeeNumber} />
          <ReadField label="Clock Employee Number" value={info.job.clockEmployeeNumber} />
          <ReadField label="Clock Card Number" value={info.job.clockCardNumber} />
          <ReadField label="MSPS Number" value={info.job.mspsNumber} />
          <ReadField label="Hire Date" value={info.job.hireDate} />
          <ReadField label="Employment Status" value={info.job.employmentStatus} />
          <ReadField label="EPF Number" value={info.job.epfNumber} />
          <ReadField label="ETF Number" value={info.job.etfNumber} />
          <ReadField label="Department" value={info.job.department} />
          <ReadField label="Manager" value={info.job.managerName} />
          <ReadField label="Assigned Workplace" value={info.job.workplaceName} last />
          <Text style={s.fine}>
            Employment, EPF/ETF, and hire date records are maintained by your HR administrator.
          </Text>
        </View>
      )}

      {/* TAB 3: DOCUMENTS (View HR letters + upload personal ID / medical documents) */}
      {tab === "documents" && (
        <>
          <View style={s.card}>
            <View style={styles.secHead}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <View style={styles.accentBar} />
                <Text style={styles.secTitle}>Upload Document</Text>
              </View>
            </View>

            <Text style={s.label}>Document Title</Text>
            <TextInput
              style={s.input}
              value={docTitle}
              onChangeText={setDocTitle}
              placeholder="e.g. NIC Copy / Medical Certificate"
              placeholderTextColor={c.ink3}
            />

            <Text style={s.label}>Category</Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              {(
                [
                  { k: "id", l: "NIC / ID" },
                  { k: "medical", l: "Medical" },
                  { k: "letter", l: "Letter" },
                  { k: "tax", l: "Tax / T10" },
                  { k: "other", l: "Other" },
                ] as const
              ).map((cat) => (
                <TouchableOpacity
                  key={cat.k}
                  onPress={() => setDocCat(cat.k)}
                  style={[s.chip, docCat === cat.k && s.chipOn]}
                >
                  <Text style={docCat === cat.k ? s.chipTextOn : s.chipText}>{cat.l}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity style={s.button} onPress={uploadDoc} disabled={uploadingDoc}>
              {uploadingDoc ? (
                <ActivityIndicator color={c.onDark} />
              ) : (
                <Text style={s.buttonText}>Select image & upload</Text>
              )}
            </TouchableOpacity>
          </View>

          <Text style={s.h2}>My Documents</Text>
          {docs === undefined ? (
            <ActivityIndicator color={c.brand} />
          ) : docs.length === 0 ? (
            <View style={[s.card, { alignItems: "center", paddingVertical: 22 }]}>
              <FloatingBuddy character="scholar" size={72} />
              <Text style={[s.muted, { marginTop: 8, textAlign: "center" }]}>
                No documents on file yet.
              </Text>
            </View>
          ) : (
            docs.map((d) => (
              <View key={d._id} style={s.row}>
                <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                  <Text style={s.rowTitle}>{d.title}</Text>
                  <View style={[s.pill, { backgroundColor: c.brandTint }]}>
                    <Text style={[s.pillText, { color: c.brand }]}>{d.category}</Text>
                  </View>
                </View>
                <Text style={s.rowSub}>
                  {d.fileName} · Uploaded by {d.uploadedByName}
                </Text>
                <View style={{ flexDirection: "row", gap: 16, marginTop: 8 }}>
                  {d.url && (
                    <TouchableOpacity onPress={() => void WebBrowser.openBrowserAsync(d.url!)}>
                      <Text style={{ color: c.brand, fontSize: 13.5, fontWeight: "500" }}>Open / View</Text>
                    </TouchableOpacity>
                  )}
                  {d.canDelete && (
                    <TouchableOpacity
                      onPress={() =>
                        removeDocument({ orgId, documentId: d._id }).catch((e) =>
                          setError(e instanceof Error ? e.message : String(e)),
                        )
                      }
                    >
                      <Text style={{ color: c.danger, fontSize: 13.5 }}>Delete</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            ))
          )}
        </>
      )}
    </ScrollView>
  );
}

function ReadField({ label, value, last }: { label: string; value?: string | null; last?: boolean }) {
  return (
    <View style={[styles.fieldRow, !last && styles.fieldBorder]}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <Text style={styles.fieldVal}>{value && value.trim() ? value : "-"}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  backTxt: { color: c.brand, fontSize: 14, fontWeight: "500" },
  headerTitle: { fontSize: 17, fontWeight: "500", color: c.ink },
  banner: {
    backgroundColor: c.surface,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: c.border,
    paddingVertical: 18,
    paddingHorizontal: 16,
    alignItems: "center",
    ...shadowCard,
  },
  avatarRing: {
    width: 72,
    height: 72,
    borderRadius: radius.full,
    borderWidth: 2,
    borderColor: c.brand,
    backgroundColor: c.brandSoft,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  avatarTxt: { color: c.brand, fontSize: 26, fontWeight: "600" },
  bannerName: { color: c.ink, fontSize: 19, fontWeight: "500", marginTop: 10 },
  bannerTitle: { color: c.ink2, fontSize: 13, marginTop: 2 },
  bannerNum: { color: c.brand, fontSize: 12.5, fontWeight: "500", marginTop: 3 },
  segWrap: {
    flexDirection: "row",
    backgroundColor: c.surface,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: c.border,
    padding: 4,
    marginTop: 12,
  },
  segBtn: { flex: 1, paddingVertical: 8, borderRadius: radius.full, alignItems: "center" },
  segBtnOn: { backgroundColor: c.brand },
  segTxt: { fontSize: 13, fontWeight: "500", color: c.ink2 },
  segTxtOn: { color: c.onDark },
  secHead: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  accentBar: { width: 4, height: 18, borderRadius: 2, backgroundColor: "#F59E0B" },
  secTitle: { fontSize: 15.5, fontWeight: "600", color: c.ink },
  fieldRow: { paddingVertical: 10 },
  fieldBorder: { borderBottomWidth: 1, borderBottomColor: c.border },
  fieldLabel: { fontSize: 12, color: c.ink3 },
  fieldVal: { fontSize: 14.5, fontWeight: "500", color: c.ink, marginTop: 3 },
});
