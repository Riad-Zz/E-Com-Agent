"use client";

import * as React from "react";
import { useStore } from "zustand";
import { DirectionProvider } from "@/components/ui/direction";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/sonner";
import {
  createLocaleStore,
  LocaleStoreContext,
} from "@/stores/use-locale-store";
import { useAuthStore } from "@/stores/use-auth-store";
import type { Locale } from "@/types/domain";

interface AppProvidersProps {
  initialLocale: Locale;
  initialDir: "rtl" | "ltr";
  children: React.ReactNode;
}

export function AppProviders({
  initialLocale,
  initialDir,
  children,
}: AppProvidersProps) {
  const [localeStore] = React.useState(() =>
    createLocaleStore(initialLocale)
  );
  const dir = useStore(localeStore, (s) => s.dir) || initialDir;
  const hydrateSession = useAuthStore((s) => s.hydrateSession);
  const hydratedRef = React.useRef(false);

  React.useEffect(() => {
    if (!hydratedRef.current) {
      hydratedRef.current = true;
      localeStore.getState().hydrateLocale(initialLocale);
      void hydrateSession();
    }
  }, [hydrateSession, initialLocale, localeStore]);

  return (
    <LocaleStoreContext.Provider value={localeStore}>
      <DirectionProvider dir={dir}>
        <TooltipProvider delayDuration={250}>
          {children}
          <Toaster position="bottom-center" />
        </TooltipProvider>
      </DirectionProvider>
    </LocaleStoreContext.Provider>
  );
}
