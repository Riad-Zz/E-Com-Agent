"use client";

import * as React from "react";
import { FiHelpCircle, FiMail, FiPhone, FiSearch } from "react-icons/fi";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group";
import { getDictionary } from "@/dictionaries";
import { useLocaleStore } from "@/stores/use-locale-store";

export function AdminHelpView() {
  const locale = useLocaleStore((s) => s.locale);
  const t = getDictionary(locale);
  const [query, setQuery] = React.useState("");

  const filteredGuides = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return t.admin.help.guides;
    return t.admin.help.guides.filter(
      (g) =>
        g.title.toLowerCase().includes(q) ||
        g.summary.toLowerCase().includes(q)
    );
  }, [query, t.admin.help.guides]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          {t.admin.help.title}
        </h1>

        <InputGroup className="h-10 w-full bg-background sm:w-72">
          <InputGroupAddon align="inline-start">
            <FiSearch aria-hidden="true" />
          </InputGroupAddon>
          <InputGroupInput
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.admin.help.searchPlaceholder}
            aria-label={t.admin.help.searchPlaceholder}
          />
        </InputGroup>
      </div>

      <Card className="border border-border bg-card shadow-none">
        <CardHeader className="border-b border-border/70 pb-4">
          <CardTitle className="text-base font-bold">
            {t.admin.help.supportTitle}
          </CardTitle>
          <CardDescription>{t.admin.help.supportDesc}</CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 pt-5 sm:grid-cols-3">
          <div className="flex items-center gap-3 rounded-lg bg-surface-tile p-3.5 text-sm">
            <FiMail className="size-4 shrink-0 text-foreground" aria-hidden="true" />
            <div className="min-w-0">
              <p className="text-xs text-muted-foreground">
                {t.admin.help.emailLabel}
              </p>
              <p className="truncate font-semibold text-foreground">
                {t.footer.email}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-lg bg-surface-tile p-3.5 text-sm">
            <FiPhone className="size-4 shrink-0 text-foreground" aria-hidden="true" />
            <div className="min-w-0">
              <p className="text-xs text-muted-foreground">
                {t.admin.help.phoneLabel}
              </p>
              <p className="truncate font-semibold text-foreground" dir="ltr">
                {t.footer.phone}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-lg bg-surface-tile p-3.5 text-sm">
            <FiHelpCircle
              className="size-4 shrink-0 text-foreground"
              aria-hidden="true"
            />
            <div className="min-w-0">
              <p className="text-xs text-muted-foreground">
                {t.admin.help.hoursLabel}
              </p>
              <p className="truncate font-semibold text-foreground">
                {t.admin.help.hoursValue}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {filteredGuides.map((guide) => (
          <Card key={guide.id} className="border border-border bg-card shadow-none">
            <CardHeader className="pb-2">
              <CardTitle className="text-base font-bold text-foreground">
                {guide.title}
              </CardTitle>
            </CardHeader>
            <CardContent className="text-sm/relaxed text-muted-foreground">
              {guide.summary}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
