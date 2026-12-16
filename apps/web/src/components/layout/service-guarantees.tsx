"use client";

import * as React from "react";
import {
  FiBox,
  FiCreditCard,
  FiDollarSign,
  FiHeadphones,
} from "react-icons/fi";
import { useLocaleStore } from "@/stores/use-locale-store";
import { getDictionary } from "@/dictionaries";

export function ServiceGuarantees() {
  const locale = useLocaleStore((s) => s.locale);
  const t = getDictionary(locale);

  const items = [
    {
      icon: FiBox,
      title: t.home.guarantees.shippingTitle,
      desc: t.home.guarantees.shippingDesc,
    },
    {
      icon: FiDollarSign,
      title: t.home.guarantees.guaranteeTitle,
      desc: t.home.guarantees.guaranteeDesc,
    },
    {
      icon: FiHeadphones,
      title: t.home.guarantees.supportTitle,
      desc: t.home.guarantees.supportDesc,
    },
    {
      icon: FiCreditCard,
      title: t.home.guarantees.paymentTitle,
      desc: t.home.guarantees.paymentDesc,
    },
  ];

  return (
    <section
      aria-label="Service Guarantees"
      className="border-t border-black/5 bg-[#FAFAFA] py-14 sm:py-16"
    >
      <div className="mx-auto grid max-w-[1240px] grid-cols-1 gap-8 px-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.title} className="flex flex-col items-start gap-2.5">
              <Icon className="size-7 text-foreground" aria-hidden="true" />
              <h3 className="text-base font-semibold text-foreground">
                {item.title}
              </h3>
              <p className="text-sm text-muted-foreground">{item.desc}</p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
