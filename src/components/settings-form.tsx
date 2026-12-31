"use client";

import { useActionState } from "react";
import { changeSettings } from "@/app/settings/actions";
import type { Profile } from "@/server/profile";
import { buttonStyle, fieldStyle, hintStyle, labelStyle } from "./styles";

const levels = ["A1", "A2", "B1", "B2", "C1", "C2"];

export function SettingsForm({ profile }: { profile: Profile }) {
  const [state, action, isSaving] = useActionState(changeSettings, null);
  const values: Record<string, string> = state?.values ?? {
    germanLevel: profile.germanLevel ?? "",
    englishLevel: profile.englishLevel ?? "",
    cities: profile.cities.join(", "),
    maxHours: String(profile.maxHours),
    acceptRemote: profile.acceptRemote ? "on" : "",
    degree: profile.degree ?? "",
    expectedGraduation: profile.expectedGraduation ?? "",
    enrolledFrom: profile.enrolledFrom ?? "",
  };

  const levelField = (name: string, label: string) => (
    <label className={labelStyle}>
      {label}
      <select name={name} defaultValue={values[name]} className={`${fieldStyle} font-normal`}>
        <option value="">Not set</option>
        {levels.map((level) => (
          <option key={level} value={level}>
            {level}
          </option>
        ))}
      </select>
    </label>
  );
  const inputField = (name: string, label: string, type: string, extra = {}) => (
    <label className={labelStyle}>
      {label}
      <input
        type={type}
        name={name}
        defaultValue={values[name]}
        className={`${fieldStyle} font-normal`}
        {...extra}
      />
    </label>
  );

  return (
    // The key gives the form fresh fields after saving, also for the menus.
    <form action={action} key={JSON.stringify(values)} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        {levelField("germanLevel", "My German level")}
        {levelField("englishLevel", "My English level")}
        {inputField("maxHours", "Most hours a week", "number", { min: 1, max: 48, required: true })}
        {inputField("degree", "My degree", "text")}
        {inputField("enrolledFrom", "Enrolled from", "date")}
        {inputField("expectedGraduation", "I expect to finish on", "date")}
      </div>
      <div>
        {inputField("cities", "Cities, with a comma between them", "text", {
          "aria-describedby": "cities-hint",
        })}
        <p id="cities-hint" className={`mt-1 ${hintStyle}`}>
          Leave this empty for all of Germany.
        </p>
      </div>
      <label className="flex w-fit items-center gap-2">
        <input type="checkbox"
          name="acceptRemote"
          className="size-4 accent-brand"
          defaultChecked={values.acceptRemote === "on"} />
        Remote jobs in other cities are fine
      </label>
      <button type="submit" disabled={isSaving} className={buttonStyle}>
        {isSaving ? "Saving..." : "Save settings"}
      </button>
      <p role="status" className={state?.isError ? "text-red-700" : ""}>
        {!isSaving && state?.message}
      </p>
    </form>
  );
}
