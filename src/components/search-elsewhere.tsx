"use client";

import { useState } from "react";
import { searchLinks } from "@/lib/search-links";
import { fieldStyle, labelStyle, quietButtonStyle } from "./styles";

export function SearchElsewhere({ cities }: { cities: string[] }) {
  const [words, setWords] = useState("Werkstudent Software");
  const [city, setCity] = useState(cities[0] ?? "");

  return (
    <section aria-labelledby="search-elsewhere" className="mb-10 max-w-2xl">
      <h2 id="search-elsewhere" className="text-xl font-semibold">
        1. Find a job on LinkedIn or Indeed
      </h2>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <label className={labelStyle}>
          Words, for example with a skill
          <input
            type="text"
            value={words}
            onChange={(event) => setWords(event.target.value)}
            className={`${fieldStyle} font-normal`}
          />
        </label>
        <label className={labelStyle}>
          City (empty means all of Germany)
          <input
            type="text"
            list="my-cities"
            value={city}
            onChange={(event) => setCity(event.target.value)}
            className={`${fieldStyle} font-normal`}
          />
          <datalist id="my-cities">
            {cities.map((name) => (
              <option key={name} value={name} />
            ))}
          </datalist>
        </label>
      </div>
      <p className="mt-3 flex flex-wrap gap-3">
        {searchLinks(words.trim(), city.trim()).map(({ name, url }) => (
          <a
            key={name}
            href={url}
            target="_blank"
            rel="noreferrer"
            className={`inline-block ${quietButtonStyle}`}
          >
            Search on {name}
          </a>
        ))}
      </p>
    </section>
  );
}
