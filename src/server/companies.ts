import { and, asc, count, eq, isNull } from "drizzle-orm";
import type { Database } from "@/db/client";
import { companies, jobs } from "@/db/schema";
import { careersPage, type CompanyAddress, starterCompanies } from "@/lib/sources/companies";

export async function listCompanies(db: Database) {
  return db
    .select({ company: companies, openJobs: count(jobs.id) })
    .from(companies)
    .leftJoin(jobs, and(eq(jobs.companyId, companies.id), isNull(jobs.closedAt)))
    .groupBy(companies.id)
    .orderBy(asc(companies.name));
}

// Returns false when you already follow this company.
export async function addCompany(
  db: Database,
  { name, ...address }: CompanyAddress & { name: string },
): Promise<boolean> {
  const added = await db
    .insert(companies)
    .values({ name, ...address, website: careersPage(address) })
    .onConflictDoNothing()
    .returning({ id: companies.id });
  return added.length > 0;
}

export async function addStarterCompanies(db: Database): Promise<number> {
  let added = 0;
  for (const company of starterCompanies) {
    if (await addCompany(db, company)) added += 1;
  }
  return added;
}

export async function setCompanyActive(db: Database, id: number, active: boolean) {
  await db.update(companies).set({ active }).where(eq(companies.id, id));
}

// The company's jobs stay, with your notes. They only lose the link to it.
export async function removeCompany(db: Database, id: number) {
  await db.delete(companies).where(eq(companies.id, id));
}
