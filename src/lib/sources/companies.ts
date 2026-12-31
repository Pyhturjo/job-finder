import type { companySystems } from "@/db/schema";
import { loadAshby } from "./ashby";
import { loadGreenhouse } from "./greenhouse";
import type { Http } from "./http";
import { loadLever } from "./lever";
import { loadPersonio } from "./personio";
import type { JobFeed } from "./read-items";
import { loadRecruitee } from "./recruitee";
import { loadSmartRecruiters } from "./smartrecruiters";
import { loadWorkday } from "./workday";

export type CompanySystem = (typeof companySystems)[number];
export type CompanyAddress = { system: CompanySystem; slug: string };

type Loader = (slug: string, company: string, http: Http) => Promise<JobFeed>;

export const loaders: Record<CompanySystem, Loader> = {
  personio: loadPersonio,
  recruitee: loadRecruitee,
  greenhouse: loadGreenhouse,
  lever: loadLever,
  ashby: loadAshby,
  smartrecruiters: loadSmartRecruiters,
  workday: loadWorkday,
};

const careersPages: Record<CompanySystem, (slug: string) => string> = {
  personio: (slug) => `https://${slug}.jobs.personio.de`,
  recruitee: (slug) => `https://${slug}.recruitee.com`,
  greenhouse: (slug) => `https://job-boards.greenhouse.io/${slug}`,
  lever: (slug) => `https://jobs.lever.co/${slug}`,
  ashby: (slug) => `https://jobs.ashbyhq.com/${encodeURIComponent(slug)}`,
  smartrecruiters: (slug) => `https://careers.smartrecruiters.com/${slug}`,
  workday: (slug) => `https://${slug.replace("/", ".myworkdayjobs.com/")}`,
};

export function careersPage({ system, slug }: CompanyAddress): string {
  return careersPages[system](slug);
}

// The slug becomes part of a web address, so only safe characters are allowed.
const subdomain = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/i;
const pathName = /^[\w][\w.-]*$/;

// Works out the system and the company from a careers page link. Only the known
// job systems are accepted, so the app never opens other addresses.
export function readCareersLink(link: string): CompanyAddress | null {
  const text = link.trim();
  const address = /^[a-z]+:/i.test(text) ? text : `https://${text}`;
  if (!URL.canParse(address)) return null;
  const url = new URL(address);
  if (url.protocol !== "https:") return null;

  const host = url.hostname.toLowerCase();
  const inHost = host.match(/^([^.]+)\.(?:jobs\.(personio)\.(?:de|com)|(recruitee)\.com)$/);
  if (inHost) {
    const system = inHost[2] ? "personio" : "recruitee";
    return subdomain.test(inHost[1]) ? { system, slug: inHost[1] } : null;
  }

  // "/en-US/External/job/..." and "/External" are the same careers page.
  const workday = host.match(/^([a-z0-9-]+\.wd\d+)\.myworkdayjobs\.com$/);
  if (workday) {
    const site = url.pathname
      .split("/")
      .find((part) => part && !/^[a-z]{2}-[a-z]{2}$/i.test(part));
    return site && pathName.test(site)
      ? { system: "workday", slug: `${workday[1]}/${site}` }
      : null;
  }

  const [first = "", second, third] = url.pathname.split("/").filter(Boolean);
  let system: CompanySystem;
  let slug = first;
  if (/^(?:job-)?boards(?:\.eu)?\.greenhouse\.io$/.test(host)) {
    system = "greenhouse";
    if (first === "embed") slug = url.searchParams.get("for") ?? "";
  } else if (host === "boards-api.greenhouse.io") {
    system = "greenhouse";
    slug = second === "boards" ? (third ?? "") : "";
  } else if (/^jobs(?:\.eu)?\.lever\.co$/.test(host)) {
    system = "lever";
  } else if (host === "jobs.ashbyhq.com") {
    system = "ashby";
  } else if (/^(?:jobs|careers)\.smartrecruiters\.com$/.test(host)) {
    system = "smartrecruiters";
  } else {
    return null;
  }
  return pathName.test(slug) ? { system, slug } : null;
}

// "isar-aerospace" becomes "Isar Aerospace", and "zeissgroup.wd3/External"
// becomes "Zeissgroup".
export function nameFromSlug(slug: string): string {
  return slug
    .replace(/\.wd\d+\/.*$/, "")
    .split(/[-_.]+/)
    .filter(Boolean)
    .map((word) => word[0].toUpperCase() + word.slice(1))
    .join(" ");
}

// Companies in Germany whose job lists were online on 31 December 2026.
export const starterCompanies: (CompanyAddress & { name: string })[] = [
  { name: "DocuWare", system: "personio", slug: "docuware" },
  { name: "qwitto", system: "personio", slug: "qwitto-gmbh" },
  { name: "neXenio", system: "recruitee", slug: "nexenio" },
  { name: "insideM2M", system: "recruitee", slug: "insidem2m" },
  { name: "Celonis", system: "greenhouse", slug: "celonis" },
  { name: "IONOS", system: "greenhouse", slug: "ionos" },
  { name: "Isar Aerospace", system: "greenhouse", slug: "isaraerospace" },
  { name: "N26", system: "greenhouse", slug: "n26" },
  { name: "NavVis", system: "greenhouse", slug: "navvis" },
  { name: "Raisin", system: "greenhouse", slug: "raisin" },
  { name: "Trade Republic", system: "greenhouse", slug: "traderepublicbank" },
  { name: "FINN", system: "lever", slug: "finn" },
  { name: "Netlight", system: "lever", slug: "netlight" },
  { name: "Enpal", system: "ashby", slug: "enpal" },
  { name: "1KOMMA5°", system: "personio", slug: "1komma5grad" },
  { name: "Croz", system: "personio", slug: "crozdach" },
  { name: "dida", system: "personio", slug: "dida" },
  { name: "dotbase", system: "personio", slug: "dotbase" },
  { name: "empit", system: "personio", slug: "empit" },
  { name: "engomo", system: "personio", slug: "engomo" },
  { name: "FarmAct", system: "personio", slug: "farmact" },
  { name: "FELD M", system: "personio", slug: "feld-m" },
  { name: "HABRIC", system: "personio", slug: "habric" },
  { name: "Highberg", system: "personio", slug: "schickler" },
  { name: "Mandarin Medien", system: "personio", slug: "mandarin-medien" },
  { name: "Meierhofer", system: "personio", slug: "meierhofer" },
  { name: "Mensch und Maschine", system: "personio", slug: "mum" },
  { name: "multamedio", system: "personio", slug: "multamedio" },
  { name: "PCS Systemtechnik", system: "personio", slug: "pcs-systemtechnik-gmbh" },
  { name: "Pickware", system: "personio", slug: "pickware" },
  { name: "SMF", system: "personio", slug: "smf-gmbh" },
  { name: "Waldemar Link", system: "personio", slug: "waldemar-link-gmbh-co-kg" },
  { name: "Welectron", system: "personio", slug: "welectron" },
  { name: "ALL IN GROUP", system: "recruitee", slug: "allingroup" },
  { name: "Lippe Personal", system: "recruitee", slug: "lippepersonal" },
  { name: "adjoe", system: "ashby", slug: "adjoe" },
  { name: "Codesphere", system: "ashby", slug: "codesphere" },
  { name: "Focused", system: "ashby", slug: "focused" },
  { name: "Uncountable", system: "ashby", slug: "uncountable" },
  { name: "Bosch", system: "smartrecruiters", slug: "BoschGroup" },
  { name: "Airbus", system: "workday", slug: "ag.wd3/Airbus" },
  { name: "ZEISS", system: "workday", slug: "zeissgroup.wd3/External" },
];
