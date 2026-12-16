"use client";

import * as React from "react";
import { toast } from "sonner";
import { FiCheck, FiPlus, FiTrash2, FiUpload, FiX } from "react-icons/fi";
import type { Category, Product } from "@/types/domain";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { getDictionary } from "@/dictionaries";
import { resolveAssetUrl } from "@/lib/assets";
import { cn } from "@/lib/cn";
import { catalogRepository } from "@/repositories/catalog-repository";
import { useAdminStore } from "@/stores/use-admin-store";
import { useLocaleStore } from "@/stores/use-locale-store";

interface AddProductDialogProps {
  open: boolean;
  categories: Category[];
  onClose: () => void;
  onCreated: (product: Product) => void;
}

interface ColorPreset {
  color: string;
  colorName: { ar: string; en: string };
  colorHex: string;
}

const PRESET_COLORS: ColorPreset[] = [
  { color: "Black", colorName: { ar: "أسود", en: "Black" }, colorHex: "#131118" },
  { color: "Red", colorName: { ar: "أحمر", en: "Red" }, colorHex: "#E15353" },
  { color: "Blue", colorName: { ar: "أزرق", en: "Blue" }, colorHex: "#5553E1" },
  { color: "Orange", colorName: { ar: "برتقالي", en: "Orange" }, colorHex: "#E1A053" },
  { color: "Green", colorName: { ar: "أخضر", en: "Green" }, colorHex: "#A3D139" },
  { color: "Yellow", colorName: { ar: "أصفر", en: "Yellow" }, colorHex: "#E1D353" },
];

const PRESET_SIZES = ["XS", "S", "M", "L", "XL", "Regular"];

const STUDIO_IMAGES = [
  "products/Allen Solly - Women Textured Handheld Bag.png",
  "products/Louis Philippe Sport - Polo Collar T-Shirt.png",
  "products/Adidas - Men adi-dash Running Shoes.png",
  "products/UNeed - Steel Chronograph Watch.png",
  "products/UNeed - Studio ANC Headphones.png",
  "products/UNeed - AMOLED Smart Watch.png",
  "products/UNeed - Digital Espresso Maker.png",
  "products/UNeed - Smart HEPA Air Purifier.png",
  "products/UNeed - Khaki Field Winter Jacket.png",
  "products/UNeed - Navy Lined Trench Coat.png",
];

interface DraftVariantRow {
  key: string;
  color: string;
  colorName: { ar: string; en: string };
  colorHex: string;
  size: string;
  stock: string;
}

function readImageAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        resolve(URL.createObjectURL(file));
      }
    };
    reader.onerror = () => resolve(URL.createObjectURL(file));
    reader.readAsDataURL(file);
  });
}

export function AddProductDialog({
  open,
  categories,
  onClose,
  onCreated,
}: AddProductDialogProps) {
  const locale = useLocaleStore((s) => s.locale);
  const t = getDictionary(locale);
  const bumpRevision = useAdminStore((s) => s.bumpRevision);
  const baseId = React.useId();
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const [brand, setBrand] = React.useState("");
  const [nameAr, setNameAr] = React.useState("");
  const [nameEn, setNameEn] = React.useState("");
  const [descAr, setDescAr] = React.useState("");
  const [descEn, setDescEn] = React.useState("");
  const [categoryId, setCategoryId] = React.useState(
    categories[0]?.slug ?? "women"
  );
  const [subcategorySlug, setSubcategorySlug] = React.useState<string>("");
  const [price, setPrice] = React.useState("75");
  const [originalPrice, setOriginalPrice] = React.useState("");
  const [tagsRaw, setTagsRaw] = React.useState("new, uneed");
  const [isFeatured, setIsFeatured] = React.useState(true);
  const [isDeal, setIsDeal] = React.useState(false);

  const [selectedImages, setSelectedImages] = React.useState<string[]>([
    STUDIO_IMAGES[0],
  ]);

  const [selectedColors, setSelectedColors] = React.useState<string[]>([
    "Black",
  ]);
  const [selectedSizes, setSelectedSizes] = React.useState<string[]>([
    "M",
    "L",
  ]);
  const [variantRows, setVariantRows] = React.useState<DraftVariantRow[]>([
    {
      key: "Black::M",
      color: "Black",
      colorName: { ar: "أسود", en: "Black" },
      colorHex: "#131118",
      size: "M",
      stock: "10",
    },
    {
      key: "Black::L",
      color: "Black",
      colorName: { ar: "أسود", en: "Black" },
      colorHex: "#131118",
      size: "L",
      stock: "8",
    },
  ]);

  const [customColorName, setCustomColorName] = React.useState("");
  const [customColorHex, setCustomColorHex] = React.useState("#131118");
  const [extraColors, setExtraColors] = React.useState<ColorPreset[]>([]);
  const [formError, setFormError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  const allColorOptions = React.useMemo(
    () => [...PRESET_COLORS, ...extraColors],
    [extraColors]
  );

  const effectiveCategoryId = React.useMemo(
    () =>
      categories.some((c) => c.slug === categoryId)
        ? categoryId
        : (categories[0]?.slug ?? "women"),
    [categories, categoryId]
  );

  const activeCategory = React.useMemo(
    () => categories.find((c) => c.slug === effectiveCategoryId),
    [categories, effectiveCategoryId]
  );

  const effectiveSubcategorySlug = React.useMemo(() => {
    if (!activeCategory?.subcategories.length) return "";
    return activeCategory.subcategories.some((s) => s.slug === subcategorySlug)
      ? subcategorySlug
      : activeCategory.subcategories[0].slug;
  }, [activeCategory, subcategorySlug]);

  const rebuildMatrix = React.useCallback(
    (colors: string[], sizes: string[], catalogColors: ColorPreset[]) => {
      setVariantRows((prev) => {
        const stockByKey = new Map(prev.map((r) => [r.key, r.stock]));
        const next: DraftVariantRow[] = [];
        for (const cName of colors) {
          const preset =
            catalogColors.find((c) => c.color === cName) ?? PRESET_COLORS[0];
          for (const sz of sizes) {
            const key = `${preset.color}::${sz}`;
            next.push({
              key,
              color: preset.color,
              colorName: preset.colorName,
              colorHex: preset.colorHex,
              size: sz,
              stock: stockByKey.get(key) ?? "5",
            });
          }
        }
        return next;
      });
    },
    []
  );

  const toggleColor = (color: string) => {
    const exists = selectedColors.includes(color);
    const next = exists
      ? selectedColors.filter((c) => c !== color)
      : [...selectedColors, color];
    setSelectedColors(next);
    rebuildMatrix(next, selectedSizes, allColorOptions);
  };

  const toggleSize = (size: string) => {
    const exists = selectedSizes.includes(size);
    const next = exists
      ? selectedSizes.filter((s) => s !== size)
      : [...selectedSizes, size];
    setSelectedSizes(next);
    rebuildMatrix(selectedColors, next, allColorOptions);
  };

  const handleAddCustomColor = () => {
    const clean = customColorName.trim();
    if (!clean) return;
    if (allColorOptions.some((c) => c.color.toLowerCase() === clean.toLowerCase())) {
      return;
    }
    const preset: ColorPreset = {
      color: clean,
      colorName: { ar: clean, en: clean },
      colorHex: customColorHex,
    };
    const nextExtras = [...extraColors, preset];
    const nextColors = [...selectedColors, clean];
    setExtraColors(nextExtras);
    setSelectedColors(nextColors);
    setCustomColorName("");
    rebuildMatrix(nextColors, selectedSizes, [...PRESET_COLORS, ...nextExtras]);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const urls = await Promise.all(
      Array.from(files).map((file) => readImageAsDataUrl(file))
    );
    setSelectedImages((prev) => [...urls, ...prev]);
    e.target.value = "";
  };

  const togglePresetImage = (path: string) => {
    setSelectedImages((prev) =>
      prev.includes(path) ? prev.filter((item) => item !== path) : [...prev, path]
    );
  };

  const resetForm = () => {
    setBrand("");
    setNameAr("");
    setNameEn("");
    setDescAr("");
    setDescEn("");
    setPrice("75");
    setOriginalPrice("");
    setTagsRaw("new, uneed");
    setIsFeatured(true);
    setIsDeal(false);
    setSelectedImages([STUDIO_IMAGES[0]]);
    setSelectedColors(["Black"]);
    setSelectedSizes(["M", "L"]);
    setExtraColors([]);
    setVariantRows([
      {
        key: "Black::M",
        color: "Black",
        colorName: { ar: "أسود", en: "Black" },
        colorHex: "#131118",
        size: "M",
        stock: "10",
      },
      {
        key: "Black::L",
        color: "Black",
        colorName: { ar: "أسود", en: "Black" },
        colorHex: "#131118",
        size: "L",
        stock: "8",
      },
    ]);
    setFormError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (
      !brand.trim() ||
      !nameAr.trim() ||
      !nameEn.trim() ||
      !descAr.trim() ||
      !descEn.trim()
    ) {
      setFormError(t.admin.addProduct.validationError);
      return;
    }

    const parsedPrice = Number(price);
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      setFormError(t.admin.addProduct.priceInvalidError);
      return;
    }

    const parsedOriginal =
      originalPrice.trim() !== "" ? Number(originalPrice) : undefined;

    if (variantRows.length === 0) {
      setFormError(t.admin.addProduct.variantRequiredError);
      return;
    }

    for (const row of variantRows) {
      const qty = Number(row.stock);
      if (!Number.isFinite(qty) || !Number.isInteger(qty) || qty < 0) {
        setFormError(t.admin.addProduct.negativeStockError);
        return;
      }
    }

    setSubmitting(true);
    try {
      const tags = tagsRaw
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean);

      const created = await catalogRepository.createProduct({
        brand: brand.trim(),
        name: { ar: nameAr.trim(), en: nameEn.trim() },
        description: { ar: descAr.trim(), en: descEn.trim() },
        categoryId: effectiveCategoryId,
        subcategorySlug: effectiveSubcategorySlug || undefined,
        price: Math.round(parsedPrice * 100) / 100,
        originalPrice:
          parsedOriginal && parsedOriginal > parsedPrice
            ? Math.round(parsedOriginal * 100) / 100
            : undefined,
        images:
          selectedImages.length > 0 ? selectedImages : [STUDIO_IMAGES[0]],
        tags: tags.length > 0 ? tags : ["new"],
        isFeatured,
        isDeal,
        variants: variantRows.map((r) => ({
          color: r.color,
          colorName: r.colorName,
          colorHex: r.colorHex,
          size: r.size,
          stock: Math.floor(Number(r.stock)),
        })),
      });

      toast.success(t.admin.addProduct.createdToast);
      bumpRevision();
      resetForm();
      onCreated(created);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onClose();
      }}
    >
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold">
            {t.admin.addProduct.dialogTitle}
          </DialogTitle>
          <DialogDescription>
            {t.admin.addProduct.dialogDesc}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
          {formError ? (
            <Alert variant="destructive" role="alert">
              <AlertDescription>{formError}</AlertDescription>
            </Alert>
          ) : null}

          {/* Image Upload & Studio Picker */}
          <div className="flex flex-col gap-3 rounded-xl border border-border bg-surface-tile p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-sm font-semibold text-foreground">
                  {t.admin.addProduct.imagesLabel}
                </p>
                <p className="text-xs text-muted-foreground">
                  {t.admin.addProduct.uploadHint}
                </p>
              </div>
              <div>
                <input
                  ref={fileInputRef}
                  id={`${baseId}-files`}
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={(e) => void handleFileChange(e)}
                  className="sr-only"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="xs"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <FiUpload data-icon="inline-start" aria-hidden="true" />
                  <span>{t.admin.addProduct.uploadImagesCta}</span>
                </Button>
              </div>
            </div>

            {selectedImages.length > 0 ? (
              <div className="flex flex-wrap gap-2.5">
                {selectedImages.map((img, idx) => (
                  <div
                    key={`${img.slice(0, 32)}-${idx}`}
                    className="relative flex size-16 items-center justify-center overflow-hidden rounded-lg border border-border bg-background p-1"
                  >
                    <img
                      src={resolveAssetUrl(img)}
                      alt={`Product preview ${idx + 1}`}
                      width={56}
                      height={56}
                      className="size-full object-contain"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedImages((prev) =>
                          prev.filter((_, i) => i !== idx)
                        )
                      }
                      aria-label={t.admin.addProduct.removeRow}
                      className="absolute top-0.5 end-0.5 flex size-5 cursor-pointer items-center justify-center rounded-full bg-primary text-primary-foreground"
                    >
                      <FiX className="size-3" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            ) : null}

            <div className="flex flex-col gap-1.5">
              <p className="text-xs font-medium text-muted-foreground">
                {t.admin.addProduct.presetImagesLabel}
              </p>
              <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
                {STUDIO_IMAGES.map((path) => {
                  const active = selectedImages.includes(path);
                  return (
                    <button
                      key={path}
                      type="button"
                      onClick={() => togglePresetImage(path)}
                      aria-pressed={active}
                      className={cn(
                        "relative flex aspect-square cursor-pointer items-center justify-center overflow-hidden rounded-lg border bg-background p-1 transition-colors",
                        active ? "border-primary ring-2 ring-primary" : "border-border"
                      )}
                    >
                      <img
                        src={resolveAssetUrl(path)}
                        alt={path}
                        width={48}
                        height={48}
                        className="size-full object-contain"
                      />
                      {active ? (
                        <span className="absolute top-0.5 end-0.5 flex size-4 items-center justify-center rounded-full bg-primary text-primary-foreground">
                          <FiCheck className="size-2.5" aria-hidden="true" />
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <FieldGroup>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Field>
                <FieldLabel htmlFor={`${baseId}-brand`}>
                  {t.admin.addProduct.brandLabel}
                </FieldLabel>
                <Input
                  id={`${baseId}-brand`}
                  name="brand"
                  autoComplete="off"
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  placeholder="UNeed Studio"
                />
              </Field>

              <Field>
                <FieldLabel htmlFor={`${baseId}-category`}>
                  {t.admin.addProduct.categoryLabel}
                </FieldLabel>
                <Select value={effectiveCategoryId} onValueChange={setCategoryId}>
                  <SelectTrigger id={`${baseId}-category`} className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {categories.map((cat) => (
                        <SelectItem key={cat.id} value={cat.slug}>
                          {cat.name[locale]}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </Field>

              <Field>
                <FieldLabel htmlFor={`${baseId}-subcategory`}>
                  {t.admin.addProduct.subcategoryLabel}
                </FieldLabel>
                <Select
                  value={effectiveSubcategorySlug}
                  onValueChange={setSubcategorySlug}
                  disabled={!activeCategory?.subcategories.length}
                >
                  <SelectTrigger id={`${baseId}-subcategory`} className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {(activeCategory?.subcategories ?? []).map((sub) => (
                        <SelectItem key={sub.slug} value={sub.slug}>
                          {sub.name[locale]}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </Field>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor={`${baseId}-name-ar`}>
                  {t.admin.addProduct.nameArLabel}
                </FieldLabel>
                <Input
                  id={`${baseId}-name-ar`}
                  name="nameAr"
                  dir="rtl"
                  autoComplete="off"
                  value={nameAr}
                  onChange={(e) => setNameAr(e.target.value)}
                  placeholder="معطف صوف كلاسيكي…"
                />
              </Field>

              <Field>
                <FieldLabel htmlFor={`${baseId}-name-en`}>
                  {t.admin.addProduct.nameEnLabel}
                </FieldLabel>
                <Input
                  id={`${baseId}-name-en`}
                  name="nameEn"
                  dir="ltr"
                  autoComplete="off"
                  value={nameEn}
                  onChange={(e) => setNameEn(e.target.value)}
                  placeholder="Classic Wool Coat…"
                />
              </Field>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor={`${baseId}-desc-ar`}>
                  {t.admin.addProduct.descArLabel}
                </FieldLabel>
                <Textarea
                  id={`${baseId}-desc-ar`}
                  name="descAr"
                  dir="rtl"
                  value={descAr}
                  onChange={(e) => setDescAr(e.target.value)}
                  placeholder="وصف تفصيلي للمنتج والخامة…"
                />
              </Field>

              <Field>
                <FieldLabel htmlFor={`${baseId}-desc-en`}>
                  {t.admin.addProduct.descEnLabel}
                </FieldLabel>
                <Textarea
                  id={`${baseId}-desc-en`}
                  name="descEn"
                  dir="ltr"
                  value={descEn}
                  onChange={(e) => setDescEn(e.target.value)}
                  placeholder="Detailed product description and fabric notes…"
                />
              </Field>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Field>
                <FieldLabel htmlFor={`${baseId}-price`}>
                  {t.admin.addProduct.priceLabel}
                </FieldLabel>
                <Input
                  id={`${baseId}-price`}
                  name="price"
                  type="number"
                  min={1}
                  step="0.01"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                />
              </Field>

              <Field>
                <FieldLabel htmlFor={`${baseId}-orig-price`}>
                  {t.admin.addProduct.originalPriceLabel}
                </FieldLabel>
                <Input
                  id={`${baseId}-orig-price`}
                  name="originalPrice"
                  type="number"
                  min={0}
                  step="0.01"
                  value={originalPrice}
                  onChange={(e) => setOriginalPrice(e.target.value)}
                  placeholder="120"
                />
              </Field>

              <Field>
                <FieldLabel htmlFor={`${baseId}-tags`}>
                  {t.admin.addProduct.tagsLabel}
                </FieldLabel>
                <Input
                  id={`${baseId}-tags`}
                  name="tags"
                  autoComplete="off"
                  value={tagsRaw}
                  onChange={(e) => setTagsRaw(e.target.value)}
                  placeholder={t.admin.addProduct.tagsHint}
                />
                <FieldDescription>{t.admin.addProduct.tagsHint}</FieldDescription>
              </Field>
            </div>
          </FieldGroup>

          {/* Featured / Deal flags */}
          <div className="flex flex-wrap gap-6">
            <label className="flex cursor-pointer items-center gap-2.5 text-sm">
              <Checkbox
                checked={isFeatured}
                onCheckedChange={(v) => setIsFeatured(Boolean(v))}
              />
              <span>{t.admin.addProduct.featuredLabel}</span>
            </label>
            <label className="flex cursor-pointer items-center gap-2.5 text-sm">
              <Checkbox
                checked={isDeal}
                onCheckedChange={(v) => setIsDeal(Boolean(v))}
              />
              <span>{t.admin.addProduct.dealLabel}</span>
            </label>
          </div>

          {/* Dynamic Color x Size Variant Stock Matrix */}
          <div className="flex flex-col gap-3 rounded-xl border border-border p-4">
            <p className="text-sm font-bold text-foreground">
              {t.admin.addProduct.variantMatrixLabel}
            </p>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <span className="text-xs font-semibold text-muted-foreground">
                  {t.admin.addProduct.colorsLabel}
                </span>
                <div className="flex flex-wrap gap-2">
                  {allColorOptions.map((c) => {
                    const active = selectedColors.includes(c.color);
                    return (
                      <button
                        key={c.color}
                        type="button"
                        onClick={() => toggleColor(c.color)}
                        aria-pressed={active}
                        className={cn(
                          "inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors",
                          active
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border bg-background text-foreground hover:bg-surface-tile"
                        )}
                      >
                        <span
                          className="size-3 rounded-full border border-white/40"
                          style={{ backgroundColor: c.colorHex }}
                          aria-hidden="true"
                        />
                        <span>{c.colorName[locale]}</span>
                      </button>
                    );
                  })}
                </div>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <Input
                    value={customColorName}
                    onChange={(e) => setCustomColorName(e.target.value)}
                    placeholder={t.admin.addProduct.customColorLabel}
                    aria-label={t.admin.addProduct.customColorLabel}
                    className="h-10 min-w-[140px] flex-1 text-base sm:h-9 sm:text-xs"
                  />
                  <input
                    type="color"
                    value={customColorHex}
                    onChange={(e) => setCustomColorHex(e.target.value)}
                    aria-label={t.admin.addProduct.customColorLabel}
                    className="size-10 shrink-0 cursor-pointer rounded-md border border-border bg-background p-1 sm:size-9"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    onClick={handleAddCustomColor}
                    className="h-10 sm:h-[34px]"
                  >
                    <FiPlus data-icon="inline-start" aria-hidden="true" />
                    <span>{t.admin.addProduct.addCustomColor}</span>
                  </Button>
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <span className="text-xs font-semibold text-muted-foreground">
                  {t.admin.addProduct.sizesLabel}
                </span>
                <div className="flex flex-wrap gap-2">
                  {PRESET_SIZES.map((size) => {
                    const active = selectedSizes.includes(size);
                    return (
                      <button
                        key={size}
                        type="button"
                        onClick={() => toggleSize(size)}
                        aria-pressed={active}
                        className={cn(
                          "inline-flex h-8 min-w-10 cursor-pointer items-center justify-center rounded-lg border px-2.5 text-xs font-semibold transition-colors",
                          active
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border bg-background text-foreground hover:bg-surface-tile"
                        )}
                      >
                        {size}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {variantRows.length === 0 ? (
              <FieldError>{t.admin.addProduct.variantRequiredError}</FieldError>
            ) : (
              <div className="flex max-h-56 flex-col divide-y divide-border overflow-y-auto rounded-lg border border-border">
                {variantRows.map((row) => (
                  <div
                    key={row.key}
                    className="flex flex-wrap items-center justify-between gap-3 px-3 py-2 text-xs"
                  >
                    <div className="flex items-center gap-2.5 font-medium text-foreground">
                      <span
                        className="size-3.5 rounded-full border border-black/15"
                        style={{ backgroundColor: row.colorHex }}
                        aria-hidden="true"
                      />
                      <span>
                        {row.colorName[locale]} · {row.size}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <label
                        htmlFor={`${baseId}-var-${row.key}`}
                        className="text-muted-foreground"
                      >
                        {t.admin.addProduct.stockCol}
                      </label>
                      <Input
                        id={`${baseId}-var-${row.key}`}
                        type="number"
                        min={0}
                        step={1}
                        value={row.stock}
                        onChange={(e) => {
                          const val = e.target.value;
                          setVariantRows((prev) =>
                            prev.map((item) =>
                              item.key === row.key
                                ? { ...item, stock: val }
                                : item
                            )
                          );
                        }}
                        className="h-10 w-20 text-center text-base tabular-nums sm:h-8 sm:text-xs"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        aria-label={t.admin.addProduct.removeRow}
                        onClick={() =>
                          setVariantRows((prev) =>
                            prev.filter((item) => item.key !== row.key)
                          )
                        }
                      >
                        <FiTrash2 aria-hidden="true" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <DialogFooter className="flex-wrap gap-2">
            <Button type="button" variant="outline" size="sm" onClick={onClose}>
              {t.common.cancel}
            </Button>
            <Button type="submit" size="sm" disabled={submitting}>
              {submitting ? <Spinner data-icon="inline-start" /> : null}
              <span>{t.admin.addProduct.saveProductCta}</span>
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
