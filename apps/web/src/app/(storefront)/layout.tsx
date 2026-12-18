import * as React from "react";
import { SiteHeader } from "@/components/layout/site-header";
import { ServiceGuarantees } from "@/components/layout/service-guarantees";
import { SiteFooter } from "@/components/layout/site-footer";
import { ShoppingAssistantWidget } from "@/modules/assistant/shopping-assistant-widget";

export default function StorefrontLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="flex min-h-dvh flex-col overflow-x-clip bg-background">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:start-2 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground"
      >
        Skip to content
      </a>
      <SiteHeader />
      <main id="main-content" className="min-w-0 flex-1">
        {children}
      </main>
      <ServiceGuarantees />
      <SiteFooter />
      <ShoppingAssistantWidget />
    </div>
  );
}
