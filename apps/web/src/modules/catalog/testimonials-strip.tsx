"use client";

import * as React from "react";
import { ImStarFull } from "react-icons/im";
import { resolveAssetUrl } from "@/lib/assets";
import { useLocaleStore } from "@/stores/use-locale-store";
import { getDictionary } from "@/dictionaries";
import { Marquee } from "@/components/ui/marquee";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

const TESTIMONIALS = [
  {
    id: "t1",
    name: { en: "Faisal Al-Harbi", ar: "فيصل الحربي" },
    role: { en: "Riyadh · Verified Buyer", ar: "الرياض · مشتري موثق" },
    rating: 5,
    quote: {
      en: "Next-day delivery to Riyadh worked seamlessly. The tailored jacket fit true to size and the wool texture feels built for crisp desert evenings.",
      ar: "التوصيل في اليوم التالي إلى الرياض كان سلساً للغاية. المقاس مضبوط وخامة القماش ممتازة وراقية.",
    },
    avatar: "models/Signup Model - Man in Camel Coat.jpg",
    initials: "FA",
  },
  {
    id: "t2",
    name: { en: "Sara Al-Otaibi", ar: "سارة العتيبي" },
    role: { en: "Jeddah · Repeat Customer", ar: "جدة · عميلة دائمة" },
    rating: 5,
    quote: {
      en: "Checkout with Mada was effortless, the tracking stayed accurate all the way to Al-Andalus, and returns were painless when I swapped size.",
      ar: "الدفع عبر مدى كان سهلاً جداً، وتتبع الشحنة كان دقيقاً حتى حي الأندلس، وتبديل المقاس كان سريعاً.",
    },
    avatar: "models/Enter OTP Model - Woman in Grid Outfit.jpg",
    initials: "SO",
  },
  {
    id: "t3",
    name: { en: "Noura Al-Qahtani", ar: "نورة القحطاني" },
    role: { en: "Khobar · Style Club Member", ar: "الخبر · عضوة نادي الأناقة" },
    rating: 5,
    quote: {
      en: "Every electronics and home appliance item arrived factory sealed with warranty support. UNeed has become my first stop for daily essentials.",
      ar: "وصلت جميع الأجهزة والإلكترونيات مغلفة من المصنع مع الضمان. أصبح متجر UNeed وجهتي الأولى للتسوق.",
    },
    avatar: "models/Forgot Password Model - Woman in Yellow Dress.jpg",
    initials: "NQ",
  },
  {
    id: "t4",
    name: { en: "Lama Al-Ghamdi", ar: "لمى الغامدي" },
    role: { en: "Dammam · Verified Buyer", ar: "الدمام · مشترية موثقة" },
    rating: 5,
    quote: {
      en: "The studio packaging for both fashion pieces and accessories feels thoughtfully curated. Even the espresso maker arrived ahead of schedule.",
      ar: "التغليف الفاخر للأزياء والإكسسوارات يعكس اهتماماً حقيقياً بالتفاصيل، حتى آلة الإسبريسو وصلت قبل الموعد.",
    },
    avatar: "models/Login Model - Woman in Blue Beanie.jpg",
    initials: "LG",
  },
];

export function TestimonialsStrip() {
  const locale = useLocaleStore((s) => s.locale);
  const t = getDictionary(locale);

  return (
    <section className="w-full bg-background py-14 sm:py-16">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6">
        <h2 className="mb-8 text-xl font-bold tracking-tight text-foreground sm:text-2xl">
          {t.home.testimonialsTitle}
        </h2>
      </div>

      <div
        className="uneed-marquee-mask relative mx-auto max-w-[1920px] overflow-hidden"
        dir="ltr"
      >
        <Marquee
          pauseOnHover
          reverse={locale === "ar"}
          className="[--duration:42s] [--gap:1.25rem]"
        >
          {TESTIMONIALS.map((item) => (
            <article
              key={item.id}
              tabIndex={0}
              dir={locale === "ar" ? "rtl" : "ltr"}
              className="uneed-hover-card flex w-[280px] shrink-0 flex-col justify-between gap-5 rounded-2xl border border-black/[0.06] bg-[#FAFAFA] p-6 outline-none focus-visible:border-black/20 sm:w-[340px]"
            >
              <div className="flex flex-col gap-3">
                <div className="flex items-center gap-1 text-[#d4a024]">
                  {Array.from({ length: item.rating }).map((_, idx) => (
                    <ImStarFull
                      key={idx}
                      className="size-3.5"
                      aria-hidden="true"
                    />
                  ))}
                </div>
                <p className="text-sm leading-relaxed text-foreground/90">
                  &ldquo;{item.quote[locale]}&rdquo;
                </p>
              </div>

              <div className="flex items-center gap-3 pt-1">
                <Avatar className="size-10 border border-black/10">
                  <AvatarImage
                    src={resolveAssetUrl(item.avatar)}
                    alt={item.name[locale]}
                  />
                  <AvatarFallback>{item.initials}</AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <div className="truncate text-sm font-bold text-foreground">
                    {item.name[locale]}
                  </div>
                  <div className="truncate text-xs text-muted-foreground">
                    {item.role[locale]}
                  </div>
                </div>
              </div>
            </article>
          ))}
        </Marquee>
      </div>
    </section>
  );
}
