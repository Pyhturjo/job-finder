import type { ReactNode } from "react";

// Simple line drawings for the cards on the start page. They take the color of
// the text around them. "fill-card" is the color of the card itself.
function Drawing({ children }: { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 120 96"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="w-28 shrink-0 sm:w-36"
    >
      {children}
    </svg>
  );
}

export const SearchDrawing = () => (
  <Drawing>
    <rect x="8" y="10" width="78" height="20" rx="4" />
    <rect x="8" y="38" width="78" height="20" rx="4" />
    <rect x="8" y="66" width="78" height="20" rx="4" />
    <path d="M16 20h34M16 48h26M16 76h30" />
    <circle cx="82" cy="50" r="20" className="fill-white" />
    <path d="M97 65l15 17" strokeWidth="6" />
    <path d="M73 50l6 6 12-13" strokeWidth="3" className="stroke-brand" />
  </Drawing>
);

export const LanguageDrawing = () => (
  <Drawing>
    <path d="M10 12h58a5 5 0 015 5v28a5 5 0 01-5 5H32L18 62V50h-8a5 5 0 01-5-5V17a5 5 0 015-5z" />
    <path d="M18 25h40M18 36h26" />
    <path d="M58 40h50a5 5 0 015 5v26a5 5 0 01-5 5h-6v12L88 76H58a5 5 0 01-5-5V45a5 5 0 015-5z" className="fill-ink" />
    <path d="M70 58l9 9 17-17" strokeWidth="4" />
  </Drawing>
);

export const CvDrawing = () => (
  <Drawing>
    <path d="M44 6h46l16 16v66H44z" />
    <path d="M90 6v16h16" />
    <circle cx="60" cy="30" r="7" />
    <path d="M74 28h12M74 36h20M54 50h42M54 60h42M54 70h28" />
    <path d="M8 74l6 12 24-46-10-5z" className="fill-brand" />
    <path d="M8 74l-1 15 7-3" />
  </Drawing>
);

export const BoardDrawing = () => (
  <Drawing>
    <rect x="6" y="10" width="108" height="76" rx="5" />
    <path d="M42 10v76M78 10v76" />
    <rect x="13" y="20" width="22" height="16" rx="3" />
    <rect x="13" y="42" width="22" height="16" rx="3" />
    <rect x="49" y="20" width="22" height="16" rx="3" />
    <rect x="80" y="34" width="26" height="18" rx="3" transform="rotate(8 93 43)" className="fill-brand" />
    <path d="M52 66c8 8 20 6 28-6M81 69l0-9-9 1" />
  </Drawing>
);
