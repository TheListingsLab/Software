export const stageLabel: Record<string, string> = {
  new: "New",
  discovery: "Discovery",
  strategy: "Strategy",
  enrollment: "Enrollment",
  closed_won: "Closed-Won",
  closed_lost: "Closed-Lost",
  nurture: "Nurture",
};

export const callTypeLabel: Record<string, string> = {
  discovery: "Discovery",
  strategy: "Strategy",
  enrollment: "Enrollment",
  coaching: "Coaching",
  follow_up: "Follow-up",
  other: "Other",
};

export const outcomeLabel: Record<string, string> = {
  scheduled: "Scheduled",
  no_show: "No-show",
  rescheduled: "Rescheduled",
  booked_strategy: "Booked Strategy",
  booked_enrollment: "Booked Enrollment",
  closed_won: "Closed-Won",
  closed_lost: "Closed-Lost",
  nurture: "Nurture",
  completed: "Completed",
};

export const objectionLabel: Record<string, string> = {
  none: "None",
  price: "Price",
  timing: "Timing",
  spouse: "Spouse",
  fit: "Fit",
  competitor: "Competitor",
  ghosted: "Ghosted",
  other: "Other",
};

export function formatPercent(n: number): string {
  return `${Math.round(n * 100)}%`;
}

export function formatDate(d: Date | string | null | undefined): string {
  if (!d) return "—";
  const date = typeof d === "string" ? new Date(d) : d;
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function formatDateTime(d: Date | string | null | undefined): string {
  if (!d) return "—";
  const date = typeof d === "string" ? new Date(d) : d;
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}
