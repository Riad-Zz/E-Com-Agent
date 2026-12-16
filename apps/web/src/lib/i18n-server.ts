import { cookies } from "next/headers";
import type { Locale } from "@/types/domain";
import { parseLocale, STORAGE_KEYS } from "@/lib/storage";

export async function getInitialLocale(): Promise<Locale> {
  const cookieStore = await cookies();
  return parseLocale(cookieStore.get(STORAGE_KEYS.locale)?.value);
}
