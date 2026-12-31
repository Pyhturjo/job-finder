import { expect, it } from "vitest";
import { readWeeklyHours } from "@/lib/parse/hours";

it.each<[string, number | null, number | null]>([
  ["Dauer: 12 Monate - 15h/Wochen", 15, 15],
  ["20 Stunden/Woche", 20, 20],
  ["15-20 h per week", 15, 20],
  ["15 – 20 Stunden pro Woche", 15, 20],
  ["15h - 20h pro Woche", 15, 20],
  ["zwischen 15 und 20 Stunden in der Woche", 15, 20],
  ["bis zu 20 Std. pro Woche", null, 20],
  ["bis zu 20 Std./Woche", null, 20],
  ["max. 20 hours a week", null, 20],
  ["up to 20 hours/week", null, 20],
  ["mindestens 15 Stunden pro Woche", 15, null],
  ["at least 16 hours per week", 16, null],
  ["mindestens 15 bis maximal 20 Stunden pro Woche", 15, 20],
  ["20 Wochenstunden", 20, 20],
  ["40 Wochenarbeitsstunden", 40, 40],
  ["35-Stunden-Woche", 35, 35],
  ["20 Stunden (pro Woche)", 20, 20],
  ["maximal 20 Std./Wo.", null, 20],
  ["Wochenarbeitszeit: 20 Stunden", 20, 20],
  ["Wochenarbeitszeit: 40 h bei Vollzeit", null, null],
  ["Wochenarbeitszeit: 40 h bei Vollzeit\n15 bis 20h Zeit pro Woche", 15, 20],
  ["wöchentlich 15-20 Stunden", 15, 20],
  ["Weekly working hours: up to 20 hours", null, 20],
  ["38,5 Stunden pro Woche", 38, 39],
  // More hours in the semester break are not the normal hours.
  ["20 hours per week during the semester and 40 hours per week in the semester break", 20, 20],
  ["Max. 20 h/Woche, in den Semesterferien bis zu 40 h/Woche", null, 20],
  // Two hints that fit together.
  ["Mindestens 16 Stunden pro Woche. Maximal 20 Stunden pro Woche.", 16, 20],
  // Two hints that don't fit together.
  ["20 hours per week. 40 hours per week.", null, null],
  // Not working hours, or no link to a week.
  ["24 Stunden Support", null, null],
  ["30 Tage Urlaub, 20 Kollegen", null, null],
  ["2 hours per week for learning", null, null],
  ["Reply within 48 hours", null, null],
  ["We are available 24/7", null, null],
])("%s", (text, min, max) => {
  expect(readWeeklyHours(text)).toEqual({ min, max });
});
