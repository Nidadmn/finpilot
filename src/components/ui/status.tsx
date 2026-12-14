/** "info" is neutral: news, not a state, so it never borrows a status color. */
export type StatusTone = "good" | "warning" | "serious" | "critical" | "info";

const color: Record<StatusTone, string> = {
  good: "var(--status-good)",
  warning: "var(--status-warning)",
  serious: "var(--status-serious)",
  critical: "var(--status-critical)",
  info: "var(--status-info)",
};

export const statusColor = (tone: StatusTone) => color[tone];

/** A distinct shape per tone, so the state reads without color too. */
function StatusIcon({ tone }: { tone: StatusTone }) {
  const stroke = color[tone];
  return (
    <svg
      viewBox="0 0 16 16"
      width="16"
      height="16"
      aria-hidden="true"
      fill="none"
      stroke={stroke}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="shrink-0"
    >
      {tone === "good" && (
        <>
          <circle cx="8" cy="8" r="6.5" strokeWidth="1.5" />
          <path d="M5 8.2l2 2 4-4.2" />
        </>
      )}
      {tone === "warning" && (
        <>
          <path d="M8 1.8L14.6 13.5H1.4z" strokeWidth="1.5" />
          <path d="M8 6.2v3.2M8 11.6v.1" />
        </>
      )}
      {tone === "serious" && (
        <>
          <rect x="1.8" y="1.8" width="12.4" height="12.4" rx="2" strokeWidth="1.5" />
          <path d="M5 8h6" />
        </>
      )}
      {tone === "info" && (
        <>
          <circle cx="8" cy="8" r="6.5" strokeWidth="1.5" />
          <path d="M8 7.4v3.8M8 4.9v.1" />
        </>
      )}
      {tone === "critical" && (
        <>
          <circle cx="8" cy="8" r="6.5" strokeWidth="1.5" />
          <path d="M5.8 5.8l4.4 4.4M10.2 5.8l-4.4 4.4" />
        </>
      )}
    </svg>
  );
}

/** Icon + label. The label stays in the text color; only the icon is tinted. */
export function StatusBadge({ tone, label }: { tone: StatusTone; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-300">
      <StatusIcon tone={tone} />
      {label}
    </span>
  );
}
