import { daysSince, formatAge, formatDate } from "@/lib/labels";

// How old a post is. The newest ones are bold, because an early application has
// the best chance.
export function JobAge({ postedAt, firstSeenAt }: { postedAt: Date | null; firstSeenAt: Date }) {
  const date = postedAt ?? firstSeenAt;

  return (
    <time
      dateTime={date.toISOString()}
      title={formatDate(date)}
      className={daysSince(date) <= 3 ? "font-semibold text-ink" : undefined}
    >
      {/* Without a date in the post, we only know when we found it. */}
      {postedAt ? "Posted" : "Found"} {formatAge(date)}
    </time>
  );
}
