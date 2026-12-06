export type EventListingRow = { id: string; date: string; end_date?: string | null; local_start_time?: string | null; is_pinned?: boolean };

function calendarDay(value?: string | null): number | null {
  const match = String(value || "").split("T")[0].match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;
  const year = Number(match[1]), month = Number(match[2]), day = Number(match[3]);
  const stamp = Date.UTC(year, month - 1, day);
  const parsed = new Date(stamp);
  return parsed.getUTCFullYear() === year && parsed.getUTCMonth() === month - 1 && parsed.getUTCDate() === day ? stamp : null;
}

export function eventSpansMultipleDays(event: Pick<EventListingRow, "date" | "end_date">) {
  const start = calendarDay(event.date), end = calendarDay(event.end_date);
  return start !== null && end !== null && end > start;
}

export function sortEventListing<T extends EventListingRow>(events: readonly T[], period: "upcoming" | "previous" = "upcoming"): T[] {
  const priority = (event: T) => event.is_pinned ? 0 : eventSpansMultipleDays(event) ? 2 : 1;
  return [...events].sort((a, b) => {
    if (period === "upcoming") {
      const group = priority(a) - priority(b);
      if (group) return group;
    }
    const dates = (calendarDay(a.date) ?? Number.MAX_SAFE_INTEGER) - (calendarDay(b.date) ?? Number.MAX_SAFE_INTEGER);
    if (dates) return period === "previous" ? -dates : dates;
    const times = String(a.local_start_time || "").localeCompare(String(b.local_start_time || ""));
    return (period === "previous" ? -times : times) || a.id.localeCompare(b.id);
  });
}


/** Homepage weekly cards exclude carry-over events unless an administrator pinned them. */
export function groupHomepageEvents<T extends EventListingRow>(events: readonly T[], monday: Date, sunday: Date) {
  const dayStamp = (value: Date) => Date.UTC(value.getFullYear(), value.getMonth(), value.getDate());
  const first = dayStamp(monday), last = dayStamp(sunday);
  const thisWeek = events.filter((event) => {
    const start = calendarDay(event.date);
    if (start === null || start > last) return false;
    const end = Math.max(start, calendarDay(event.end_date) ?? start);
    return end >= first && (start >= first || Boolean(event.is_pinned));
  });
  return {
    thisWeek: sortEventListing(thisWeek),
    later: events.filter((event) => {
      const start = calendarDay(event.date);
      return start !== null && start > last;
    }),
  };
}
