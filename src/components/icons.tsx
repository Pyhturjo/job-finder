// Small line drawings for buttons and facts. The words next to an icon say what
// it means, so screen readers skip the drawing.
const paths = {
  home: "M4 11l8-7 8 7v9h-5v-6H9v6H4z",
  jobs: "M4 8h16v11H4zM9 8V5h6v3M4 13h16",
  board: "M4 5h16v14H4zM9.3 5v14M14.7 5v14",
  add: "M12 5v14M5 12h14",
  company: "M5 20V5h9v15M14 10h5v10M3 20h18M8 9h3M8 13h3",
  city: "M12 21s7-6 7-11a7 7 0 10-14 0c0 5 7 11 7 11zM12 12.5a2.5 2.5 0 100-5 2.5 2.5 0 000 5z",
  settings: "M4 7h10M18 7h2M4 17h2M10 17h10M16 9a2 2 0 100-4 2 2 0 000 4zM8 19a2 2 0 100-4 2 2 0 000 4z",
  search: "M11 18a7 7 0 100-14 7 7 0 000 14zM16 16l5 5",
  cv: "M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6",
  letter: "M4 6h16v12H4zM4 7l8 6 8-6",
  up: "M12 19V5M6 11l6-6 6 6",
  next: "M5 12h14M13 6l6 6-6 6",
  down: "M12 5v14M6 13l6 6 6-6",
  check: "M5 13l4 4L19 7",
  clock: "M12 21a9 9 0 100-18 9 9 0 000 18zM12 7v5l3 2",
  language: "M4 5h16v11H11l-5 4v-4H4zM8 9h8M8 12h5",
  calendar: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4",
  saved: "M6 4h12v16l-6-4-6 4z",
  out: "M9 5H5v14h14v-4M13 5h6v6M19 5l-9 9",
  refresh: "M20 11a8 8 0 00-14-4L4 9M4 4v5h5M4 13a8 8 0 0014 4l2-2M20 20v-5h-5",
  bin: "M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5",
  filter: "M4 6h16M7 12h10M10 18h4",
} as const;

export type IconName = keyof typeof paths;

export function Icon({ name, className = "size-5" }: { name: IconName; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <path d={paths[name]} />
    </svg>
  );
}
