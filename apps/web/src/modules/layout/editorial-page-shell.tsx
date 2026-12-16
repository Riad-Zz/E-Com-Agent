"use client";

import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";
import type { LocalizedText } from "@/types/domain";
import { useLocaleStore } from "@/stores/use-locale-store";
import { getDictionary } from "@/dictionaries";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export interface EditorialSectionBlock {
  heading: LocalizedText;
  body: LocalizedText;
}

interface EditorialPageShellProps {
  eyebrow: LocalizedText;
  title: LocalizedText;
  lead: LocalizedText;
  sections: EditorialSectionBlock[];
  showContactForm?: boolean;
}

export function EditorialPageShell({
  eyebrow,
  title,
  lead,
  sections,
  showContactForm = false,
}: EditorialPageShellProps) {
  const locale = useLocaleStore((s) => s.locale);
  const t = getDictionary(locale);

  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [message, setMessage] = React.useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) {
      toast.error(t.auth.errors.requiredField);
      return;
    }
    toast.success(
      locale === "ar"
        ? "تم استلام رسالتك. سيتواصل معك فريق UNeed قريباً."
        : "Your inquiry has been received. UNeed support will reply shortly."
    );
    setMessage("");
  };

  return (
    <article className="mx-auto max-w-[1040px] px-4 py-8 sm:px-6 lg:py-14">
      <Breadcrumb className="mb-6 sm:mb-8">
        <BreadcrumbList className="flex-wrap">
          <BreadcrumbItem>
            <BreadcrumbLink asChild>
              <Link href="/">{t.shop.breadcrumbHome}</Link>
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>{title[locale]}</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <header className="mb-10 flex flex-col gap-3 border-b border-border pb-8">
        <span className="text-xs font-bold tracking-wider text-muted-foreground uppercase">
          {eyebrow[locale]}
        </span>
        <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          {title[locale]}
        </h1>
        <p className="max-w-2xl text-base/relaxed text-muted-foreground">
          {lead[locale]}
        </p>
      </header>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {sections.map((section, idx) => (
          <section
            key={idx}
            className="flex flex-col gap-2.5 rounded-xl border border-border bg-surface-tile/40 p-6"
          >
            <h2 className="text-lg font-bold text-foreground">
              {section.heading[locale]}
            </h2>
            <p className="text-sm/relaxed text-muted-foreground">
              {section.body[locale]}
            </p>
          </section>
        ))}
      </div>

      {showContactForm ? (
        <section className="mt-10 max-w-xl rounded-xl border border-border p-6 sm:p-8">
          <h2 className="mb-4 text-xl font-bold text-foreground">
            {locale === "ar" ? "أرسل رسالة لفريقنا" : "Send us a Message"}
          </h2>
          <form
            onSubmit={handleSubmit}
            className="flex flex-col gap-4"
            noValidate
          >
            <FieldGroup className="gap-4">
              <Field>
                <FieldLabel htmlFor="contact-name">
                  {t.product.nameLabel}
                </FieldLabel>
                <Input
                  id="contact-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t.product.nameLabel}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="contact-email">
                  {t.product.emailLabel}
                </FieldLabel>
                <Input
                  id="contact-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="contact-message">
                  {locale === "ar" ? "الرسالة" : "Message"}
                </FieldLabel>
                <Textarea
                  id="contact-message"
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder={
                    locale === "ar"
                      ? "اكتب استفسارك هنا..."
                      : "Write your inquiry here..."
                  }
                />
              </Field>
              <div>
                <Button type="submit">{t.common.submit}</Button>
              </div>
            </FieldGroup>
          </form>
        </section>
      ) : null}
    </article>
  );
}
