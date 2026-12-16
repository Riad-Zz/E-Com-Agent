"use client";

import * as React from "react";
import { DottedMap, type Marker } from "@/components/ui/dotted-map";
import { formatPrice, formatSaudiCity } from "@/lib/formatters";
import { cn } from "@/lib/cn";
import { useLocaleStore } from "@/stores/use-locale-store";

export interface SaudiCityDatum {
  city: string;
  orders: number;
  revenue: number;
  detailLine?: string;
}

interface CityGeoSpec {
  lat: number;
  lng: number;
  labelDx: number;
  labelDy: number;
  hitDx?: number;
  anchor: "start" | "middle" | "end";
}

export const SAUDI_CITY_COORDS: Record<string, CityGeoSpec> = {
  Riyadh: {
    lat: 24.7136,
    lng: 46.6753,
    labelDx: 0,
    labelDy: -4.2,
    anchor: "middle",
  },
  Jeddah: {
    lat: 21.4858,
    lng: 39.1925,
    labelDx: -2.8,
    labelDy: 4.5,
    hitDx: -2.0,
    anchor: "end",
  },
  Makkah: {
    lat: 21.3891,
    lng: 39.8579,
    labelDx: 3.0,
    labelDy: -3.2,
    hitDx: 2.0,
    anchor: "start",
  },
  Dammam: {
    lat: 26.4207,
    lng: 50.0888,
    labelDx: -1.6,
    labelDy: -4.0,
    anchor: "end",
  },
  Khobar: {
    lat: 26.2172,
    lng: 50.1971,
    labelDx: 2.4,
    labelDy: 4.2,
    anchor: "start",
  },
  Madinah: {
    lat: 24.5247,
    lng: 39.5692,
    labelDx: -2.4,
    labelDy: -3.5,
    anchor: "end",
  },
};

const SAUDI_MAP_REGION = {
  lat: { min: 15.8, max: 32.4 },
  lng: { min: 34.2, max: 56.0 },
};

const SAUDI_COUNTRIES = ["SAU"];

interface SaudiCityMarker extends Marker {
  city: string;
  label: string;
  orders: number;
  revenue: number;
  detailLine?: string;
  labelDx: number;
  labelDy: number;
  hitDx: number;
  anchor: "start" | "middle" | "end";
  isActive: boolean;
}

interface SaudiDottedMapProps {
  cities: SaudiCityDatum[];
  ordersSuffix: string;
  singularOrderLabel?: string;
  fillHeight?: boolean;
}

export function SaudiDottedMap({
  cities,
  ordersSuffix,
  singularOrderLabel,
  fillHeight = false,
}: SaudiDottedMapProps) {
  const locale = useLocaleStore((s) => s.locale);

  const cityRows = React.useMemo(() => {
    return [...cities].sort((a, b) =>
      b.revenue !== a.revenue ? b.revenue - a.revenue : b.orders - a.orders
    );
  }, [cities]);

  const [selectedCity, setSelectedCity] = React.useState<string>(
    () => cityRows[0]?.city ?? "Riyadh"
  );

  const activeCityDatum = React.useMemo(
    () =>
      cityRows.find((c) => c.city === selectedCity) ??
      cityRows[0] ?? {
        city: "Riyadh",
        orders: 0,
        revenue: 0,
      },
    [cityRows, selectedCity]
  );

  const maxMetric = Math.max(
    1,
    ...cityRows.map((c) => (c.revenue > 0 ? c.revenue : c.orders))
  );

  const markers: SaudiCityMarker[] = React.useMemo(() => {
    return cityRows
      .filter((c) => Boolean(SAUDI_CITY_COORDS[c.city]))
      .map((item) => {
        const geo = SAUDI_CITY_COORDS[item.city];
        const ratio =
          item.revenue > 0
            ? item.revenue / maxMetric
            : item.orders > 0
              ? item.orders / maxMetric
              : 0;
        const isActive = item.city === activeCityDatum.city;
        return {
          lat: geo.lat,
          lng: geo.lng,
          size: isActive ? 2.15 : Math.max(1.25, 1.2 + ratio * 0.75),
          pulse: isActive || item.orders > 0,
          city: item.city,
          label: formatSaudiCity(item.city, locale),
          orders: item.orders,
          revenue: item.revenue,
          detailLine: item.detailLine,
          labelDx: geo.labelDx,
          labelDy: geo.labelDy,
          hitDx: geo.hitDx ?? 0,
          anchor: geo.anchor,
          isActive,
        };
      });
  }, [activeCityDatum.city, cityRows, locale, maxMetric]);

  const activeOrderUnit =
    locale === "en" && activeCityDatum.orders === 1 && singularOrderLabel
      ? singularOrderLabel
      : ordersSuffix;

  return (
    <div
      className={cn(
        "relative flex flex-col overflow-hidden rounded-xl border border-border bg-surface-tile p-3 sm:p-3.5",
        fillHeight ? "h-full min-h-[240px] flex-1 sm:min-h-[280px]" : "min-h-[220px] sm:min-h-[250px]"
      )}
    >
      <div
        dir={locale === "ar" ? "rtl" : "ltr"}
        className="mb-2 flex items-center justify-between gap-2"
      >
        <div className="inline-flex flex-wrap items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 py-1 text-xs font-semibold text-foreground">
          <span className="size-2 shrink-0 rounded-full bg-[#A3D139]" />
          <span>{formatSaudiCity(activeCityDatum.city, locale)}</span>
          <span className="font-normal text-muted-foreground tabular-nums">
            (
            {activeCityDatum.detailLine
              ? activeCityDatum.detailLine
              : `${activeCityDatum.orders} ${activeOrderUnit} · ${formatPrice(activeCityDatum.revenue, locale)}`}
            )
          </span>
        </div>
      </div>

      <div
        dir="ltr"
        className="flex min-h-[190px] w-full flex-1 items-center justify-center select-none sm:min-h-[220px]"
      >
        <DottedMap<SaudiCityMarker>
          width={120}
          height={78}
          countries={SAUDI_COUNTRIES}
          region={SAUDI_MAP_REGION}
          mapSamples={4500}
          dotRadius={0.4}
          dotColor="#D0CFD1"
          markerColor="#131118"
          markers={markers}
          className="h-full max-h-[245px] w-full"
          renderMarkerOverlay={({ marker, x, y, r }) => (
            <g
              className="cursor-pointer"
              onMouseEnter={() => setSelectedCity(marker.city)}
              onClick={() => setSelectedCity(marker.city)}
            >
              <circle
                cx={x + marker.hitDx}
                cy={y}
                r={Math.max(4.2, r * 2.3)}
                fill="transparent"
              />
              {marker.isActive ? (
                <circle
                  cx={x}
                  cy={y}
                  r={r + 0.6}
                  fill="#A3D139"
                  stroke="#131118"
                  strokeWidth={0.5}
                />
              ) : null}
              <text
                x={x + marker.labelDx}
                y={y + marker.labelDy}
                textAnchor={marker.anchor}
                paintOrder="stroke"
                stroke="#FAFAFB"
                strokeWidth={1.1}
                strokeLinejoin="round"
                className={cn(
                  "font-sans text-[3.4px]",
                  marker.isActive
                    ? "fill-[#131118] font-bold"
                    : "fill-[#575360] font-semibold"
                )}
              >
                {marker.label}
              </text>
            </g>
          )}
        />
      </div>
    </div>
  );
}
