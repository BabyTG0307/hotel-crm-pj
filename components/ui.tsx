export function StatCard({
  label,
  value,
  sub,
  accent = "ink",
}: {
  label: string;
  value: string;
  sub?: string;
  accent?: "ink" | "teal" | "brass" | "rust" | "sage";
}) {
  const accentColor = `var(--${accent})`;
  return (
    <div
      style={{
        background: "var(--paper-raised)",
        border: "1px solid var(--line)",
        borderRadius: 6,
        padding: "18px 20px",
        flex: 1,
        minWidth: 180,
      }}
    >
      <div
        style={{
          fontSize: 11,
          letterSpacing: "0.08em",
          textTransform: "uppercase",
          color: "var(--ink-soft)",
          marginBottom: 10,
        }}
      >
        {label}
      </div>
      <div
        className="mono"
        style={{ fontSize: 28, fontWeight: 500, color: accentColor, lineHeight: 1 }}
      >
        {value}
      </div>
      <hr
        className="ledger-rule"
        style={{ margin: "12px 0 8px", borderTopColor: accentColor, opacity: 0.35 }}
      />
      {sub && (
        <div style={{ fontSize: 12.5, color: "var(--ink-soft)" }}>{sub}</div>
      )}
    </div>
  );
}

export function TierPill({ tier }: { tier: string }) {
  const map: Record<string, { bg: string; fg: string }> = {
    Platinum: { bg: "var(--ink)", fg: "var(--paper)" },
    Gold: { bg: "var(--brass-soft)", fg: "var(--brass)" },
    Silver: { bg: "var(--teal-soft)", fg: "var(--teal)" },
    Bronze: { bg: "var(--line)", fg: "var(--ink-soft)" },
  };
  const c = map[tier] ?? map.Bronze;
  return (
    <span
      style={{
        display: "inline-block",
        fontSize: 11.5,
        padding: "3px 9px",
        borderRadius: 20,
        background: c.bg,
        color: c.fg,
        fontWeight: 500,
        whiteSpace: "nowrap",
      }}
    >
      {tier}
    </span>
  );
}

export function StatusPill({ status }: { status: string }) {
  const map: Record<string, { bg: string; fg: string }> = {
    Paid: { bg: "var(--sage-soft)", fg: "var(--sage)" },
    Resolved: { bg: "var(--sage-soft)", fg: "var(--sage)" },
    Open: { bg: "var(--brass-soft)", fg: "var(--brass)" },
    Escalated: { bg: "var(--rust-soft)", fg: "var(--rust)" },
    Forfeited: { bg: "var(--rust-soft)", fg: "var(--rust)" },
    "Charged (No-Show)": { bg: "var(--rust-soft)", fg: "var(--rust)" },
    Refunded: { bg: "var(--teal-soft)", fg: "var(--teal)" },
  };
  const c = map[status] ?? { bg: "var(--line)", fg: "var(--ink-soft)" };
  return (
    <span
      style={{
        display: "inline-block",
        fontSize: 11.5,
        padding: "3px 9px",
        borderRadius: 20,
        background: c.bg,
        color: c.fg,
        fontWeight: 500,
        whiteSpace: "nowrap",
      }}
    >
      {status}
    </span>
  );
}
