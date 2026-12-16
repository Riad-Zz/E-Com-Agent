import type { Locale } from "@/types/domain";
import { arDictionary } from "./ar";
import { enDictionary, type Dictionary } from "./en";

export type { Dictionary };

export function getDictionary(locale: Locale): Dictionary {
  return locale === "en" ? enDictionary : arDictionary;
}
