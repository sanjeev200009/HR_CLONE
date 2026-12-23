import { useState } from "react";
import { ActivityIndicator, FlatList, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useQuery } from "convex/react";
import { api } from "../convex/_generated/api";
import { Id } from "../convex/_generated/dataModel";
import { s, c, radius, shadowCard } from "./ui";
import { BuddyPeekCard, FloatingBuddy } from "./AuraBuddy";

// Gallery HR Payslip Module:
//   - Year selector (2026 / 2025 / 2024) + Payroll Company selector
//   - Vaulty Privacy Toggle (covers eyes when hidden -> Sprout when revealed)
//   - Finalised monthly payslips only, every statutory EPF/ETF/PAYE line itemised.

type OrgChoice = { orgId: Id<"organizations">; orgName: string };
type Props = { orgId: Id<"organizations">; orgs?: OrgChoice[] };

const money = (cents: number) => {
  const sign = cents < 0 ? "-" : "";
  const abs = Math.abs(cents);
  return `${sign}${Math.floor(abs / 100).toLocaleString("en-US")}.${String(abs % 100).padStart(2, "0")}`;
};

export default function Pay({ orgId, orgs }: Props) {
  const currentYear = new Date().getFullYear();
  const [selectedOrgId, setSelectedOrgId] = useState<Id<"organizations">>(orgId);
  const [year, setYear] = useState<number>(currentYear);
  const [privateMode, setPrivateMode] = useState(true);

  const companies = orgs && orgs.length > 0 ? orgs : [{ orgId, orgName: "Current Company" }];
  const slips = useQuery(api.payroll.myPayslips, { orgId: selectedOrgId, year });

  if (slips === undefined) {
    return (
      <View style={[s.screen, { backgroundColor: "transparent", justifyContent: "center" }]}>
        <ActivityIndicator color={c.brand} />
      </View>
    );
  }

  const mask = (v: string) => (privateMode ? "•••,•••.••" : v);

  return (
    <FlatList
      style={{ backgroundColor: "transparent" }}
      contentContainerStyle={{ padding: 20, paddingBottom: 28 }}
      data={slips}
      keyExtractor={(p) => p._id}
      ListHeaderComponent={
        <>
          <View style={{ alignItems: "center", paddingTop: 4, paddingBottom: 8 }}>
            <Text style={s.caption}>Earnings & Statutory</Text>
            <Text style={[s.display, { marginTop: 4, textAlign: "center" }]}>Payslip</Text>
            <Text style={[s.muted, { textAlign: "center" }]}>Finalised payslips · Amounts in LKR.</Text>
          </View>

          {/* Gallery HR Filter Card: Year + Payroll Company */}
          <View style={styles.filterCard}>
            <Text style={styles.filterLabel}>Year</Text>
            <View style={{ flexDirection: "row", gap: 8, marginTop: 6 }}>
              {[currentYear, currentYear - 1, currentYear - 2].map((y) => (
                <TouchableOpacity
                  key={y}
                  onPress={() => setYear(y)}
                  style={[styles.yearPill, year === y && styles.yearPillOn]}
                >
                  <Text style={[styles.yearTxt, year === y && styles.yearTxtOn]}>{y}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={[styles.filterLabel, { marginTop: 12 }]}>Payroll Company</Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 6 }}>
              {companies.map((co) => {
                const on = co.orgId === selectedOrgId;
                return (
                  <TouchableOpacity
                    key={co.orgId}
                    onPress={() => setSelectedOrgId(co.orgId)}
                    style={[styles.yearPill, on && styles.yearPillOn]}
                  >
                    <Text style={[styles.yearTxt, on && styles.yearTxtOn]}>{co.orgName}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <TouchableOpacity
              onPress={() => setPrivateMode((v) => !v)}
              style={[s.buttonSecondary, { marginTop: 14, alignSelf: "flex-start" }]}
            >
              <Text style={s.buttonSecondaryText}>
                {privateMode ? "Reveal amounts" : "Hide amounts (privacy)"}
              </Text>
            </TouchableOpacity>
          </View>
        </>
      }
      ListEmptyComponent={
        <View style={[s.card, { alignItems: "center", paddingVertical: 28 }]}>
          <FloatingBuddy character="vaulty" size={80} />
          <Text style={[s.rowTitle, { marginTop: 12 }]}>Data is not available</Text>
          <Text style={[s.muted, { textAlign: "center", marginTop: 4 }]}>
            No finalised payslips found for {year}. They appear here once HR finalises a pay run.
          </Text>
        </View>
      }
      renderItem={({ item, index }) => (
        <BuddyPeekCard
          align="right"
          mood={privateMode ? "privacy" : "happy"}
          autoPeek={index === 0}
          onBuddyPress={() => setPrivateMode((v) => !v)}
          cardStyle={[s.card, { marginTop: 0 }]}
          containerStyle={{ marginTop: 58 }}
        >
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <Text style={s.rowTitle}>{item.period}</Text>
            <Text style={s.fine}>{item.orgName}</Text>
          </View>
          <Text style={s.big}>{mask(money(item.netCents))}</Text>
          <Text style={s.fine}>take-home pay</Text>

          <View style={{ marginTop: 16, gap: 6 }}>
            <Line label="Basic" value={mask(money(item.basicCents))} />
            {item.allowancesCents > 0 && (
              <Line label="Allowances" value={mask(money(item.allowancesCents))} />
            )}
            {item.unpaidLeaveDays > 0 && (
              <Line
                label={`Unpaid leave (${item.unpaidLeaveDays} day${item.unpaidLeaveDays === 1 ? "" : "s"})`}
                value={privateMode ? "−••,•••.••" : `−${money(item.unpaidLeaveDeductionCents)}`}
                negative
              />
            )}
            {item.otHours > 0 && (
              <Line label={`Overtime (${item.otHours}h)`} value={mask(money(item.otPayCents))} />
            )}
            <Line label="Gross" value={mask(money(item.grossCents))} bold />
            <Line
              label="EPF (your share)"
              value={privateMode ? "−••,•••.••" : `−${money(item.epfEmployeeCents)}`}
              negative
            />
            {item.payeCalculated ? (
              <Line
                label="PAYE"
                value={privateMode ? "−••,•••.••" : `−${money(item.payeCents)}`}
                negative
              />
            ) : (
              <Line label="PAYE" value="not applied" />
            )}
            {item.otherDeductionsCents > 0 && (
              <Line
                label="Other deductions"
                value={privateMode ? "−••,•••.••" : `−${money(item.otherDeductionsCents)}`}
                negative
              />
            )}
            <Line label="Net pay" value={mask(money(item.netCents))} bold />
          </View>

          <Text style={s.fine}>
            Your employer also paid {mask(money(item.epfEmployerCents))} EPF and{" "}
            {mask(money(item.etfEmployerCents))} ETF on your behalf.
          </Text>
        </BuddyPeekCard>
      )}
    />
  );
}

function Line({
  label,
  value,
  negative,
  bold,
}: {
  label: string;
  value: string;
  negative?: boolean;
  bold?: boolean;
}) {
  return (
    <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
      <Text style={{ fontSize: 13.5, color: c.ink2, fontWeight: bold ? "500" : "400" }}>
        {label}
      </Text>
      <Text
        style={{
          fontSize: 13.5,
          fontVariant: ["tabular-nums"],
          color: negative ? c.error : c.text,
          fontWeight: bold ? "500" : "400",
        }}
      >
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  filterCard: {
    backgroundColor: c.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: c.border,
    padding: 16,
    marginTop: 8,
    ...shadowCard,
  },
  filterLabel: { color: c.ink3, fontSize: 11.5, fontWeight: "500", textTransform: "uppercase", letterSpacing: 0.4 },
  yearPill: {
    backgroundColor: c.surface2,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: radius.full,
  },
  yearPillOn: { backgroundColor: c.brand },
  yearTxt: { color: c.ink2, fontSize: 13, fontWeight: "500" },
  yearTxtOn: { color: "#FFFFFF" },
});
