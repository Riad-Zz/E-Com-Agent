"use client";

import * as React from "react";
import { resolveAssetUrl } from "@/lib/assets";
import { cn } from "@/lib/cn";

interface ProductGalleryProps {
  images: string[];
  title: string;
}

export function ProductGallery({ images, title }: ProductGalleryProps) {
  const safeImages =
    images.length > 0
      ? images
      : ["products/Allen Solly - Women Textured Handheld Bag.png"];
  const [activeIndex, setActiveIndex] = React.useState(0);
  const currentSrc = resolveAssetUrl(safeImages[activeIndex] ?? safeImages[0]);

  return (
    <div className="flex flex-col gap-3 sm:gap-4">
      <div className="group uneed-hover-card relative aspect-[4/5] w-full overflow-hidden rounded-xl bg-surface-tile">
        <img
          src={currentSrc}
          alt={title}
          className="uneed-hover-zoom size-full object-contain p-4 sm:p-8"
        />
      </div>

      <div className="grid grid-cols-4 gap-2 sm:gap-3">
        {safeImages.map((imgPath, index) => {
          const isActive = index === activeIndex;
          return (
            <button
              key={`${imgPath}-${index}`}
              type="button"
              onClick={() => setActiveIndex(index)}
              aria-label={`${title} ${index + 1}`}
              aria-pressed={isActive}
              className={cn(
                "aspect-square cursor-pointer overflow-hidden rounded-lg border bg-surface-tile p-2 transition-colors",
                isActive
                  ? "border-primary ring-2 ring-primary/20"
                  : "border-transparent hover:border-border"
              )}
            >
              <img
                src={resolveAssetUrl(imgPath)}
                alt=""
                className="size-full object-contain"
              />
            </button>
          );
        })}
      </div>
    </div>
  );
}
