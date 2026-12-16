"use client";

import * as React from "react";
import Link from "next/link";
import gsap from "gsap";
import { FiArrowLeft, FiArrowRight, FiArrowUpRight } from "react-icons/fi";
import { useLocaleStore } from "@/stores/use-locale-store";
import { getDictionary } from "@/dictionaries";
import { resolveAssetUrl } from "@/lib/assets";
import { formatPrice } from "@/lib/formatters";
import { ShimmerButton } from "@/components/ui/shimmer-button";
import { cn } from "@/lib/cn";

interface FloatingHeroTag {
  label: { en: string; ar: string };
  price: number;
  href: string;
  positionClass: string;
}

function splitHeadline(title: string): [string, string] {
  const parts = title.trim().split(/\s+/);
  if (parts.length <= 1) return [title, ""];
  const last = parts.pop() ?? "";
  return [parts.join(" "), last];
}

export function HeroSection() {
  const locale = useLocaleStore((s) => s.locale);
  const t = getDictionary(locale);
  const containerRef = React.useRef<HTMLElement | null>(null);
  const [activeSlide, setActiveSlide] = React.useState(0);
  const [paused, setPaused] = React.useState(false);

  const slides = React.useMemo(
    () => [
      {
        id: "fashion",
        title: t.home.heroTitle,
        discount: t.home.heroDiscount,
        ctaLabel: t.home.heroCta,
        ctaHref: "/shop",
        watermark: t.home.heroWatermark,
        image: "editorial/hero-model.png",
        tags: [
          {
            label: { en: "Textured Handbag", ar: "حقيبة يد بنقشة" },
            price: 80,
            href: "/products/allen-solly-textured-handheld-bag",
            positionClass: "top-10 start-6",
          },
          {
            label: { en: "Floral Maxi Dress", ar: "فستان ماكسي مطرز" },
            price: 210,
            href: "/products/trendyol-floral-maxi-dress",
            positionClass: "bottom-14 end-6",
          },
        ] satisfies FloatingHeroTag[],
      },
      {
        id: "electronics",
        title: t.home.heroElectronicsTitle,
        discount: t.home.heroElectronicsDiscount,
        ctaLabel: t.home.heroElectronicsCta,
        ctaHref: "/shop?category=electronics-gadgets",
        watermark: "TECH EDIT",
        image: "editorial/hero-electronics.png",
        tags: [
          {
            label: { en: "MacBook Pro Studio", ar: "ماك بوك برو ستوديو" },
            price: 2299,
            href: "/products/apple-macbook-pro-studio",
            positionClass: "top-10 start-4",
          },
          {
            label: { en: "Studio ANC Headphones", ar: "سماعات عزل الضوضاء" },
            price: 389,
            href: "/products/uneed-studio-anc-headphones",
            positionClass: "bottom-14 end-4",
          },
        ] satisfies FloatingHeroTag[],
      },
      {
        id: "appliances",
        title: t.home.heroAppliancesTitle,
        discount: t.home.heroAppliancesDiscount,
        ctaLabel: t.home.heroAppliancesCta,
        ctaHref: "/shop?category=home-appliances",
        watermark: "HOME STUDIO",
        image: "editorial/hero-appliances.png",
        tags: [
          {
            label: { en: "Digital Espresso Maker", ar: "آلة إسبريسو رقمية" },
            price: 620,
            href: "/products/uneed-digital-espresso-maker",
            positionClass: "top-12 start-4",
          },
          {
            label: { en: "HEPA Air Purifier", ar: "منقي هواء ذكي" },
            price: 499,
            href: "/products/uneed-smart-hepa-air-purifier",
            positionClass: "bottom-14 end-4",
          },
        ] satisfies FloatingHeroTag[],
      },
      {
        id: "winter-sale",
        title: t.home.heroWinterTitle,
        discount: t.home.heroWinterDiscount,
        ctaLabel: t.home.heroWinterCta,
        ctaHref: "/shop?category=winter-wear",
        watermark: "WINTER SALE",
        image: "editorial/hero-winter-sale.png",
        tags: [
          {
            label: { en: "Khaki Field Jacket", ar: "جاكيت كاكي شتوي" },
            price: 295,
            href: "/products/uneed-khaki-field-winter-jacket",
            positionClass: "top-10 start-4",
          },
          {
            label: { en: "Navy Lined Trench", ar: "معطف ترنش كحلي" },
            price: 320,
            href: "/products/uneed-navy-lined-trench-coat",
            positionClass: "bottom-14 end-4",
          },
        ] satisfies FloatingHeroTag[],
      },
    ],
    [t]
  );

  React.useEffect(() => {
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    const ctx = gsap.context(() => {
      gsap.from("[data-hero-stagger]", {
        y: 12,
        opacity: 0,
        duration: 0.45,
        stagger: 0.06,
        ease: "power3.out",
        clearProps: "transform,opacity",
      });
    }, containerRef);

    return () => ctx.revert();
  }, [activeSlide]);

  React.useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % slides.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [paused, slides.length]);

  const current = slides[activeSlide] ?? slides[0];
  const [leadWord, accentWord] = splitHeadline(current.title);

  const handlePrev = () => {
    setActiveSlide((prev) => (prev - 1 + slides.length) % slides.length);
  };

  const handleNext = () => {
    setActiveSlide((prev) => (prev + 1) % slides.length);
  };

  return (
    <section
      ref={containerRef}
      aria-label={current.title}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="mx-auto w-full max-w-[1240px] px-4 pt-5 pb-4 sm:px-6 sm:pt-7 sm:pb-6"
    >
      <div className="relative overflow-hidden rounded-2xl border border-black/5 bg-[#F5F4F0] sm:rounded-3xl">
        <div className="grid grid-cols-1 items-center gap-4 lg:min-h-[500px] lg:grid-cols-12 lg:gap-0">
          {/* Editorial Copy Column */}
          <div className="relative z-10 flex min-h-[220px] flex-col justify-between gap-8 px-6 pt-8 pb-4 sm:px-10 sm:pt-12 lg:col-span-6 lg:min-h-[500px] lg:py-12 lg:ps-14 lg:pe-8">
            <div className="flex flex-col items-start gap-4">
              <h1
                data-hero-stagger
                className="text-4xl font-semibold tracking-tight text-[#131118] sm:text-5xl lg:text-[56px] lg:leading-[1.06]"
              >
                {leadWord}
                {accentWord ? (
                  <>
                    {" "}
                    <span
                      className={cn(
                        "font-normal text-[#131118]/75",
                        locale === "en" ? "italic" : ""
                      )}
                    >
                      {accentWord}
                    </span>
                  </>
                ) : null}
              </h1>

              <p
                data-hero-stagger
                className="text-xs font-medium tracking-[0.18em] text-[#575360] uppercase sm:text-sm"
              >
                {current.discount}
              </p>

              <div data-hero-stagger className="pt-2">
                <ShimmerButton
                  asChild
                  className="group/cta h-12 rounded-full px-7 text-sm font-medium active:scale-[0.98]"
                >
                  <Link href={current.ctaHref}>
                    <span>{current.ctaLabel}</span>
                    <FiArrowRight
                      className="size-4 transition-transform duration-300 [transition-timing-function:var(--ease-out)] group-hover/cta:translate-x-1 rtl:rotate-180 rtl:group-hover/cta:-translate-x-1"
                      aria-hidden="true"
                    />
                  </Link>
                </ShimmerButton>
              </div>
            </div>

            {/* Minimalist Slide Index & Pagination */}
            <div className="flex items-center justify-between gap-4 border-t border-black/[0.06] pt-5">
              <div className="flex items-center gap-3">
                <span className="text-xs font-semibold tracking-wider text-[#131118] tabular-nums">
                  {String(activeSlide + 1).padStart(2, "0")}
                  <span className="mx-1 text-[#77757c]">/</span>
                  <span className="text-[#77757c]">
                    {String(slides.length).padStart(2, "0")}
                  </span>
                </span>

                <div className="flex items-center gap-1.5">
                  {slides.map((slide, idx) => (
                    <button
                      key={slide.id}
                      type="button"
                      onClick={() => setActiveSlide(idx)}
                      aria-label={slide.title}
                      aria-current={idx === activeSlide ? "true" : undefined}
                      className={cn(
                        "h-1.5 cursor-pointer rounded-full transition-[width,background-color] duration-300 [transition-timing-function:var(--ease-out)]",
                        idx === activeSlide
                          ? "w-7 bg-[#131118]"
                          : "w-1.5 bg-[#131118]/20 hover:bg-[#131118]/45"
                      )}
                    />
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handlePrev}
                  aria-label={t.shop.previous}
                  className="flex size-8 cursor-pointer items-center justify-center rounded-full border border-black/10 bg-white/80 text-[#131118] backdrop-blur-sm transition-[background-color,transform] duration-200 hover:bg-white active:scale-95"
                >
                  <FiArrowLeft
                    className="size-3.5 rtl:rotate-180"
                    aria-hidden="true"
                  />
                </button>
                <button
                  type="button"
                  onClick={handleNext}
                  aria-label={t.shop.next}
                  className="flex size-8 cursor-pointer items-center justify-center rounded-full border border-black/10 bg-white/80 text-[#131118] backdrop-blur-sm transition-[background-color,transform] duration-200 hover:bg-white active:scale-95"
                >
                  <FiArrowRight
                    className="size-3.5 rtl:rotate-180"
                    aria-hidden="true"
                  />
                </button>
              </div>
            </div>
          </div>

          {/* Seamless Split-Bleed Studio Image Column */}
          <div className="relative h-[280px] w-full sm:h-[400px] lg:col-span-6 lg:h-[500px]">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_55%_45%,rgba(255,255,255,0.75),transparent_72%)]"
            />
            {slides.map((slide, idx) => {
              const isActive = idx === activeSlide;
              return (
                <img
                  key={slide.id}
                  src={resolveAssetUrl(slide.image)}
                  alt={isActive ? slide.title : ""}
                  aria-hidden={!isActive}
                  fetchPriority={idx === 0 ? "high" : "auto"}
                  className={cn(
                    "absolute inset-0 size-full object-contain px-6 pt-6 pb-2 drop-shadow-[0_18px_36px_rgba(19,17,24,0.12)] transition-[opacity,transform] duration-500 [transition-timing-function:var(--ease-out)] sm:px-10 sm:pt-8",
                    isActive
                      ? "z-10 scale-100 opacity-100"
                      : "pointer-events-none z-0 scale-[0.98] opacity-0"
                  )}
                />
              );
            })}

            {/* Seamless split-bleed gradient fade blending image edge to ground */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-14 bg-gradient-to-t from-[#F5F4F0] via-[#F5F4F0]/55 to-transparent"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 start-0 z-10 hidden w-12 bg-gradient-to-r from-[#F5F4F0] to-transparent lg:block rtl:bg-gradient-to-l"
            />

            {/* Clickable Frosted-Glass Product Tags (Desktop only) */}
            {current.tags.map((tag) => (
              <Link
                key={tag.href}
                href={tag.href}
                className={cn(
                  "absolute z-20 hidden items-center gap-2 rounded-full border border-black/5 bg-white/80 px-3.5 py-1.5 text-xs shadow-[0_8px_24px_rgba(0,0,0,0.06)] backdrop-blur-md transition-[transform,background-color] duration-200 hover:-translate-y-0.5 hover:bg-white md:inline-flex",
                  tag.positionClass
                )}
              >
                <span className="font-medium text-[#131118]">
                  {tag.label[locale]}
                </span>
                <span className="font-semibold text-[#575360] tabular-nums">
                  {formatPrice(tag.price, locale)}
                </span>
                <FiArrowUpRight
                  className="size-3.5 text-[#131118]/70 rtl:-rotate-90"
                  aria-hidden="true"
                />
              </Link>
            ))}
          </div>
        </div>

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 select-none overflow-hidden text-center text-5xl leading-[0.8] font-extrabold tracking-widest text-white/55 sm:text-7xl lg:text-[112px]"
        >
          {current.watermark}
        </div>
      </div>
    </section>
  );
}
