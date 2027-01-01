import { z } from "zod";
import { languageLevels, workPermits } from "@/db/schema";
import { readCity } from "./parse/place";

const optionalLine = z
  .string()
  .trim()
  .max(300)
  .transform((text) => text || null);

export const pastedJobSchema = z.object({
  title: z.string().trim().min(1, "Please fill in the job title.").max(300),
  company: z.string().trim().min(1, "Please fill in the company.").max(200),
  location: optionalLine,
  url: z
    .string()
    .trim()
    .max(2000)
    .refine((text) => text === "" || z.url({ protocol: /^https$/ }).safeParse(text).success, {
      message: "The link must start with https://",
    })
    .transform((text) => text || null),
  description: z
    .string()
    .trim()
    .min(1, "Please paste the job text.")
    .max(50_000, "This text is too long. Paste only the job post."),
});

export type PastedJob = z.infer<typeof pastedJobSchema>;

const optionalLevel = z.enum(["", ...languageLevels]).transform((level) => level || null);
const optionalDate = z
  .union([z.literal(""), z.iso.date("Please choose a real date.")])
  .transform((date) => date || null);

export const profileSchema = z.object({
  germanLevel: optionalLevel,
  englishLevel: optionalLevel,
  // "Munich, Berlin" becomes ["München", "Berlin"], the names that jobs use.
  cities: z
    .string()
    .max(1000)
    .transform((text) => [
      ...new Set(text.split(",").flatMap((name) => readCity(name) ?? [])),
    ]),
  // A checkbox sends nothing when it is off.
  acceptRemote: z
    .literal("on")
    .optional()
    .transform((value) => value === "on"),
  maxHours: z.coerce
    .number("Please fill in a number of hours.")
    .int("Please use a whole number of hours.")
    .min(1, "The hours must be between 1 and 48.")
    .max(48, "The hours must be between 1 and 48."),
  degree: optionalLine,
  expectedGraduation: optionalDate,
  enrolledFrom: optionalDate,
});

// The top of your CV.
export const contactSchema = z.object({
  fullName: z.string().trim().min(1, "Please fill in your name.").max(200),
  email: z
    .union([z.literal(""), z.email("This is not an email address.")])
    .transform((text) => text || null),
  phone: optionalLine,
  address: optionalLine,
  links: z
    .string()
    .max(2000)
    .transform((text) => text.split(/\s+/).filter(Boolean))
    .refine(
      (links) => links.every((link) => z.url({ protocol: /^https$/ }).safeParse(link).success),
      "Each link must start with https://",
    ),
  availableFrom: optionalDate,
  workPermit: z
    .enum(["", ...workPermits])
    .default("")
    .transform((value) => value || null),
});
