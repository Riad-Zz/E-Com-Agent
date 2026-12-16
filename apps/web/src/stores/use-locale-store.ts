"use client";

import * as React from "react";
import { useStore } from "zustand";
import { createStore, type StoreApi } from "zustand/vanilla";
import type { Locale } from "@/types/domain";
import {
  isBrowser,
  parseLocale,
  persistLocalePreference,
  STORAGE_KEYS,
} from "@/lib/storage";

export interface LocaleState {
  locale: Locale;
  dir: "rtl" | "ltr";
  setLocale: (locale: Locale) => void;
  toggleLocale: () => void;
  hydrateLocale: (serverLocale?: Locale) => void;
}

export function createLocaleStore(
  initialLocale: Locale = "ar"
): StoreApi<LocaleState> {
  return createStore<LocaleState>((set, get) => ({
    locale: initialLocale,
    dir: initialLocale === "ar" ? "rtl" : "ltr",
    setLocale: (locale) => {
      persistLocalePreference(locale);
      const nextDir = locale === "ar" ? "rtl" : "ltr";
      set({ locale, dir: nextDir });
      if (isBrowser() && defaultLocaleStore.getState().locale !== locale) {
        defaultLocaleStore.setState({ locale, dir: nextDir });
      }
    },
    toggleLocale: () => {
      const next: Locale = get().locale === "ar" ? "en" : "ar";
      persistLocalePreference(next);
      const nextDir = next === "ar" ? "rtl" : "ltr";
      set({ locale: next, dir: nextDir });
      if (isBrowser() && defaultLocaleStore.getState().locale !== next) {
        defaultLocaleStore.setState({ locale: next, dir: nextDir });
      }
    },
    hydrateLocale: (serverLocale) => {
      if (!isBrowser()) return;
      const stored = window.localStorage.getItem(STORAGE_KEYS.locale);
      const resolved = serverLocale ?? (stored ? parseLocale(stored) : "ar");
      persistLocalePreference(resolved);
      const resolvedDir = resolved === "ar" ? "rtl" : "ltr";
      set({ locale: resolved, dir: resolvedDir });
      defaultLocaleStore.setState({ locale: resolved, dir: resolvedDir });
    },
  }));
}

export const defaultLocaleStore = createLocaleStore("ar");

export const LocaleStoreContext =
  React.createContext<StoreApi<LocaleState> | null>(null);

function useLocaleStoreHook<T>(selector: (state: LocaleState) => T): T {
  const store = React.useContext(LocaleStoreContext) ?? defaultLocaleStore;
  return useStore(store, selector);
}

export const useLocaleStore = Object.assign(useLocaleStoreHook, {
  getState: defaultLocaleStore.getState,
  setState: defaultLocaleStore.setState,
  subscribe: defaultLocaleStore.subscribe,
  getInitialState: defaultLocaleStore.getInitialState,
});
