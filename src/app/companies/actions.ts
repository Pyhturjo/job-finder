"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getDb } from "@/db/client";
import { nameFromSlug, readCareersLink } from "@/lib/sources/companies";
import {
  addCompany, addStarterCompanies, removeCompany, setCompanyActive,
} from "@/server/companies";
import { requireLogin } from "@/server/auth";

const id = z.coerce.number().int().positive();
const activeForm = z.object({ companyId: id, active: z.enum(["yes", "no"]) });
const removeForm = z.object({ companyId: id });

export type FollowState = {
  link: string;
  name: string;
  message: string;
  isError: boolean;
} | null;

export async function followCompany(_state: FollowState, form: FormData): Promise<FollowState> {
  await requireLogin();
  const link = String(form.get("link") ?? "").slice(0, 2000);
  const name = String(form.get("name") ?? "").trim().slice(0, 200);
  const problem = (message: string) => ({ link, name, message, isError: true });

  const address = readCareersLink(link);
  if (!address) {
    return problem(
      "This link does not work here. It must be a careers page on Personio, Recruitee, Greenhouse, Lever, Ashby or SmartRecruiters.",
    );
  }
  const companyName = name || nameFromSlug(address.slug);
  try {
    const isNew = await addCompany(await getDb(), { ...address, name: companyName });
    if (!isNew) return problem("You already follow this company.");
  } catch (error) {
    console.error("Following a company failed:", error);
    return problem("The company could not be saved. Try again.");
  }
  revalidatePath("/", "layout");
  return {
    link: "",
    name: "",
    message: `You now follow ${companyName}. Its jobs come with the next "Fetch jobs".`,
    isError: false,
  };
}

export async function followStarterCompanies(): Promise<void> {
  await requireLogin();
  await addStarterCompanies(await getDb());
  revalidatePath("/", "layout");
}

export async function changeActive(form: FormData): Promise<void> {
  await requireLogin();
  const { companyId, active } = activeForm.parse(Object.fromEntries(form));
  await setCompanyActive(await getDb(), companyId, active === "yes");
  revalidatePath("/", "layout");
}

export async function unfollowCompany(form: FormData): Promise<void> {
  await requireLogin();
  const { companyId } = removeForm.parse(Object.fromEntries(form));
  await removeCompany(await getDb(), companyId);
  revalidatePath("/", "layout");
}
