"use client";

import { type ReactNode, useState } from "react";
import { Icon } from "./icons";
import { quietButtonStyle } from "./styles";

// On a computer the filters are always open next to the list. On a phone they
// would push the jobs away, so a button opens them.
export function FilterPanel({ active, children }: { active: number; children: ReactNode }) {
  const [isOpen, setOpen] = useState(false);

  return (
    <aside aria-label="Filters">
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls="filter-panel"
        onClick={() => setOpen(!isOpen)}
        className={`w-full lg:hidden ${quietButtonStyle}`}
      >
        <Icon name="filter" className="size-4" />
        {isOpen ? "Close filters" : "Filters"}
        {active > 0 && ` (${active} on)`}
      </button>
      <div id="filter-panel" className={`max-lg:mt-3 ${isOpen ? "" : "max-lg:hidden"}`}>
        {children}
      </div>
    </aside>
  );
}
