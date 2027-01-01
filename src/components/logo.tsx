// A "j" with a magnifying lens as its dot. The browser tab shows the same drawing
// from src/app/icon.svg, so change both.
export function Logo({ className = "size-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={`shrink-0 ${className}`}>
      <rect width="32" height="32" rx="5" className="fill-brand" />
      <g fill="none" stroke="#fff">
        <circle cx="19" cy="8.5" r="3.2" strokeWidth="2.6" />
        <path d="M19 15.5v6.3a4.7 4.7 0 0 1-9.2 1.3" strokeWidth="3.6" strokeLinecap="round" />
      </g>
    </svg>
  );
}
