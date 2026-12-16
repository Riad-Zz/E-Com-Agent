"use client";

import * as React from "react";
import Link from "next/link";
import type { Dictionary } from "@/dictionaries";

interface ShopMegaMenuProps {
  t: Dictionary;
  onNavigate?: () => void;
}

export function ShopMegaMenu({ t, onNavigate }: ShopMegaMenuProps) {
  const m = t.nav.megaMenu;

  const columns = [
    {
      sections: [
        {
          heading: m.men,
          items: [
            { label: m.links.tShirts, href: "/shop?category=men&sub=t-shirts" },
            { label: m.links.casualShirts, href: "/shop?category=men&sub=casual-shirts" },
            { label: m.links.formalShirts, href: "/shop?category=men&sub=formal-shirts" },
            { label: m.links.jackets, href: "/shop?category=winter-wear&sub=leather-jackets" },
            { label: m.links.blazersCoats, href: "/shop?category=winter-wear&sub=blazers" },
          ],
        },
        {
          heading: m.kids,
          items: [
            { label: m.links.tShirts, href: "/shop?category=kids&sub=kids-tshirts" },
            { label: m.links.partyWear, href: "/shop?category=kids&sub=party-wear" },
            { label: m.links.valuePack, href: "/shop?category=kids&sub=value-pack" },
          ],
        },
      ],
    },
    {
      sections: [
        {
          heading: m.women,
          items: [
            { label: m.links.kurtasSuits, href: "/shop?category=women&sub=kurtas-suits" },
            { label: m.links.sarees, href: "/shop?category=women&sub=sarees" },
            { label: m.links.ethnicWear, href: "/shop?category=women&sub=ethnic-wear" },
            { label: m.links.dresses, href: "/shop?category=women&sub=dresses" },
            { label: m.links.jumpsuits, href: "/shop?category=women&sub=western-wear" },
          ],
        },
        {
          heading: m.footwear,
          items: [
            { label: m.links.casualShoes, href: "/shop?category=accessories&sub=casual-shoes" },
            { label: m.links.heels, href: "/shop?category=women&sub=heels-sandals" },
            { label: m.links.sportsShoes, href: "/shop?category=accessories&sub=sports-shoes" },
          ],
        },
      ],
    },
    {
      sections: [
        {
          heading: m.electronics,
          items: [
            { label: m.links.headphones, href: "/shop?category=electronics-gadgets&sub=audio" },
            { label: m.links.smartWatches, href: "/shop?category=electronics-gadgets&sub=wearables" },
            { label: m.links.computing, href: "/shop?category=electronics-gadgets&sub=computing" },
            { label: m.links.gaming, href: "/shop?category=electronics-gadgets&sub=gaming" },
          ],
        },
        {
          heading: m.winter,
          items: [
            { label: m.links.winterJackets, href: "/shop?category=winter-wear&sub=winter-jackets" },
            { label: m.links.trenchCoats, href: "/shop?category=winter-wear&sub=trench-coats" },
            { label: m.links.jackets, href: "/shop?category=winter-wear&sub=leather-jackets" },
            { label: m.links.blazersCoats, href: "/shop?category=winter-wear&sub=blazers" },
          ],
        },
      ],
    },
    {
      sections: [
        {
          heading: m.appliances,
          items: [
            { label: m.links.coffeeBrewing, href: "/shop?category=home-appliances&sub=coffee-brewing" },
            { label: m.links.airCare, href: "/shop?category=home-appliances&sub=air-care" },
            { label: m.links.kitchenCooking, href: "/shop?category=home-appliances&sub=kitchen-cooking" },
            { label: m.links.floorCare, href: "/shop?category=home-appliances&sub=floor-care" },
          ],
        },
      ],
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-6 p-6 md:grid-cols-4 md:gap-8 md:p-8">
      {columns.map((col, colIdx) => (
        <div
          key={colIdx}
          className="flex flex-col gap-6 border-border md:border-e md:pe-6 last:border-e-0 last:pe-0"
        >
          {col.sections.map((section) => (
            <div key={section.heading} className="flex flex-col gap-2.5">
              <p className="text-sm font-bold text-foreground">
                {section.heading}
              </p>
              <ul className="flex flex-col gap-2">
                {section.items.map((item) => (
                  <li key={`${section.heading}-${item.label}`}>
                    <Link
                      href={item.href}
                      onClick={onNavigate}
                      className="text-sm text-[#575360] transition-colors duration-150 hover:text-foreground"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
