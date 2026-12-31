import { daysSince, formatAge, formatDate } from "@/lib/labels";
import { Icon } from "./icons";

// How old a post is. The newest ones get a color, because an early application
// has the best chance.
export function JobAge({ postedAt, firstSeenAt }: { postedAt: Date | null; firstSeenAt: Date }) {
  const date = postedAt ?? firstSeenAt;
  const days = daysSince(date);
  const color =
    days <= 3
      ? "bg-accent text-ink"
      : days <= 14
        ? "bg-brand-soft text-brand-dark"
        : "bg-slate-200/70 text-slate-700";

  return (
    <time
      dateTime={date.toISOString()}
      title={formatDate(date)}
      className={`inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-1 text-sm font-medium ${color}`}
    >
      <Icon name="calendar" className="size-4" />
      {/* Without a date in the post, we only know when we found it. */}
      {postedAt ? "Posted" : "Found"} {formatAge(date)}
    </time>
  );
}
