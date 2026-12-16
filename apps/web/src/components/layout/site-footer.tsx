"use client";

import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  FiArrowRight,
  FiMail,
  FiMapPin,
  FiPhoneCall,
} from "react-icons/fi";
import { ImFacebook, ImInstagram, ImTwitter } from "react-icons/im";
import { UNeedLogo } from "@/components/icons/uneed-logo";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";
import { useLocaleStore } from "@/stores/use-locale-store";
import { getDictionary } from "@/dictionaries";

export function SiteFooter() {
  const locale = useLocaleStore((s) => s.locale);
  const t = getDictionary(locale);
  const [email, setEmail] = React.useState("");

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    toast.success(t.footer.subscribeSuccess);
    setEmail("");
  };

  return (
    <footer className="bg-[#131118] text-white">
      <div className="mx-auto max-w-[1240px] px-4 pt-14 pb-8 sm:px-6">
        <div className="grid grid-cols-1 gap-10 pb-12 md:grid-cols-2 lg:grid-cols-12">
          <div className="flex flex-col gap-5 lg:col-span-4">
            <Link href="/" className="w-fit">
              <UNeedLogo variant="light" />
            </Link>
            <ul className="flex flex-col gap-3 text-sm text-white/80">
              <li className="flex items-center gap-3">
                <FiPhoneCall className="size-4 shrink-0" aria-hidden="true" />
                <span dir="ltr">{t.footer.phone}</span>
              </li>
              <li className="flex items-center gap-3">
                <FiMail className="size-4 shrink-0" aria-hidden="true" />
                <span>{t.footer.email}</span>
              </li>
              <li className="flex items-start gap-3">
                <FiMapPin className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <span>{t.footer.address}</span>
              </li>
            </ul>
          </div>

          <div className="flex flex-col gap-3.5 lg:col-span-2">
            <h3 className="text-sm font-semibold text-white">
              {t.footer.informationHeading}
            </h3>
            <ul className="flex flex-col gap-2.5 text-sm text-white/75">
              <li>
                <Link href="/account" className="hover:text-white">
                  {t.footer.links.myAccount}
                </Link>
              </li>
              <li>
                <Link href="/login" className="hover:text-white">
                  {t.footer.links.login}
                </Link>
              </li>
              <li>
                <Link href="/cart" className="hover:text-white">
                  {t.footer.links.myCart}
                </Link>
              </li>
              <li>
                <Link href="/wishlist" className="hover:text-white">
                  {t.footer.links.myWishlist}
                </Link>
              </li>
              <li>
                <Link href="/checkout" className="hover:text-white">
                  {t.footer.links.checkout}
                </Link>
              </li>
            </ul>
          </div>

          <div className="flex flex-col gap-3.5 lg:col-span-2">
            <h3 className="text-sm font-semibold text-white">
              {t.footer.serviceHeading}
            </h3>
            <ul className="flex flex-col gap-2.5 text-sm text-white/75">
              <li>
                <Link href="/about" className="hover:text-white">
                  {t.footer.links.aboutUs}
                </Link>
              </li>
              <li>
                <Link href="/our-story" className="hover:text-white">
                  {t.nav.ourStory}
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-white">
                  {t.nav.contactUs}
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="hover:text-white">
                  {t.footer.links.privacyPolicy}
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-white">
                  {t.footer.links.termsConditions}
                </Link>
              </li>
            </ul>
          </div>

          <div className="flex flex-col gap-3.5 lg:col-span-4">
            <h3 className="text-sm font-semibold text-white">
              {t.footer.subscribeHeading}
            </h3>
            <p className="text-sm leading-relaxed text-white/75">
              {t.footer.subscribeDesc}
            </p>
            <form onSubmit={handleSubscribe}>
              <InputGroup className="h-12 border-white/30 bg-transparent text-white">
                <InputGroupInput
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t.footer.subscribePlaceholder}
                  aria-label={t.footer.subscribeHeading}
                  data-lpignore="true"
                  autoComplete="email"
                  className="text-white placeholder:text-white/50"
                  required
                />
                <InputGroupAddon align="inline-end">
                  <InputGroupButton
                    type="submit"
                    size="icon-sm"
                    aria-label={t.common.submit}
                    className="text-white hover:bg-white/10 hover:text-white"
                  >
                    <FiArrowRight className="rtl:rotate-180" aria-hidden="true" />
                  </InputGroupButton>
                </InputGroupAddon>
              </InputGroup>
            </form>
          </div>
        </div>

        <div className="flex flex-col items-center justify-between gap-4 border-t border-white/15 pt-6 text-xs text-white/70 sm:flex-row">
          <div className="flex items-center gap-2">
            {["Mada", "VISA", "Mastercard", "Apple Pay", "COD"].map((badge) => (
              <span
                key={badge}
                className="rounded border border-white/25 bg-white px-2 py-0.5 text-[10px] font-bold text-[#131118]"
              >
                {badge}
              </span>
            ))}
          </div>

          <p>{t.footer.copyright}</p>

          <div className="flex items-center gap-4 text-white/80">
            <a href="#facebook" aria-label="Facebook" className="hover:text-white">
              <ImFacebook className="size-4" aria-hidden="true" />
            </a>
            <a href="#instagram" aria-label="Instagram" className="hover:text-white">
              <ImInstagram className="size-4" aria-hidden="true" />
            </a>
            <a href="#twitter" aria-label="Twitter" className="hover:text-white">
              <ImTwitter className="size-4" aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
