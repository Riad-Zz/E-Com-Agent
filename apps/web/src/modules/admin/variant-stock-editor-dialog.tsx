"use client";

import * as React from "react";
import { toast } from "sonner";
import type { Product } from "@/types/domain";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { getDictionary } from "@/dictionaries";
import { resolveAssetUrl } from "@/lib/assets";
import { getStockStatusBadge } from "@/modules/admin/admin-helpers";
import { catalogRepository } from "@/repositories/catalog-repository";
import { useAdminStore } from "@/stores/use-admin-store";
import { useLocaleStore } from "@/stores/use-locale-store";

interface VariantStockEditorDialogProps {
  product: Product | null;
  onClose: () => void;
  onSaved: (updated: Product) => void;
}

interface VariantStockFormProps {
  product: Product;
  onClose: () => void;
  onSaved: (updated: Product) => void;
}

function VariantStockForm({
  product,
  onClose,
  onSaved,
}: VariantStockFormProps) {
  const locale = useLocaleStore((s) => s.locale);
  const t = getDictionary(locale);
  const bumpRevision = useAdminStore((s) => s.bumpRevision);
  const baseId = React.useId();

  const [draftStocks, setDraftStocks] = React.useState<Record<string, string>>(
    () => {
      const initial: Record<string, string> = {};
      for (const v of product.variants) {
        initial[v.id] = String(v.stock);
      }
      return initial;
    }
  );
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [saving, setSaving] = React.useState(false);

  const validateValue = React.useCallback(
    (raw: string): string | null => {
      const trimmed = raw.trim();
      if (trimmed === "") return t.admin.inventory.integerStockError;
      const num = Number(trimmed);
      if (!Number.isFinite(num) || !Number.isInteger(num)) {
        return t.admin.inventory.integerStockError;
      }
      if (num < 0) {
        return t.admin.inventory.negativeStockError;
      }
      return null;
    },
    [t.admin.inventory.integerStockError, t.admin.inventory.negativeStockError]
  );

  const handleChange = (variantId: string, nextRaw: string) => {
    setDraftStocks((prev) => ({ ...prev, [variantId]: nextRaw }));
    const err = validateValue(nextRaw);
    setErrors((prev) => {
      const copy = { ...prev };
      if (err) copy[variantId] = err;
      else delete copy[variantId];
      return copy;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const nextErrors: Record<string, string> = {};
    for (const v of product.variants) {
      const raw = draftStocks[v.id] ?? String(v.stock);
      const err = validateValue(raw);
      if (err) nextErrors[v.id] = err;
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setSaving(true);
    try {
      let latest = product;
      for (const v of product.variants) {
        const nextStock = Number(draftStocks[v.id] ?? v.stock);
        if (nextStock !== v.stock) {
          latest = await catalogRepository.updateVariantStock(
            product.id,
            v.id,
            nextStock
          );
        }
      }
      toast.success(t.admin.inventory.stockUpdatedToast);
      bumpRevision();
      onSaved(latest);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      <div className="flex items-center gap-3 rounded-xl border border-border bg-surface-tile p-3">
        <div className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-background p-1">
          <img
            src={resolveAssetUrl(product.images[0] ?? "")}
            alt={product.name[locale]}
            width={44}
            height={44}
            className="size-full object-contain"
          />
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-bold text-foreground">
            {product.name[locale]}
          </p>
          <p className="text-xs text-muted-foreground">
            {product.brand} · #{product.id.toUpperCase()}
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        {product.variants.map((variant) => {
          const rawVal = draftStocks[variant.id] ?? String(variant.stock);
          const parsed = Number(rawVal);
          const livePreviewStock =
            Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
          const badge = getStockStatusBadge(livePreviewStock, t);
          const errorMsg = errors[variant.id];
          const inputId = `${baseId}-${variant.id}`;

          return (
            <Field
              key={variant.id}
              data-invalid={Boolean(errorMsg) || undefined}
              className="rounded-xl border border-border p-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <FieldLabel
                  htmlFor={inputId}
                  className="flex items-center gap-2.5 text-sm font-medium"
                >
                  <span
                    className="size-4 shrink-0 rounded-full border border-black/15"
                    style={{ backgroundColor: variant.colorHex }}
                    aria-hidden="true"
                  />
                  <span>
                    {variant.colorName[locale]} · {variant.size}
                  </span>
                </FieldLabel>

                <div className="flex items-center gap-2.5">
                  <Badge className={badge.className}>{badge.label}</Badge>
                  <Input
                    id={inputId}
                    name={`stock-${variant.id}`}
                    type="number"
                    min={0}
                    step={1}
                    inputMode="numeric"
                    value={rawVal}
                    aria-invalid={Boolean(errorMsg)}
                    onChange={(e) => handleChange(variant.id, e.target.value)}
                    className="h-10 w-24 text-center tabular-nums"
                  />
                </div>
              </div>
              {errorMsg ? <FieldError>{errorMsg}</FieldError> : null}
            </Field>
          );
        })}
      </div>

      <DialogFooter>
        <Button type="button" variant="outline" size="sm" onClick={onClose}>
          {t.common.cancel}
        </Button>
        <Button type="submit" size="sm" disabled={saving}>
          {saving ? <Spinner data-icon="inline-start" /> : null}
          <span>{t.admin.inventory.saveStock}</span>
        </Button>
      </DialogFooter>
    </form>
  );
}

export function VariantStockEditorDialog({
  product,
  onClose,
  onSaved,
}: VariantStockEditorDialogProps) {
  const locale = useLocaleStore((s) => s.locale);
  const t = getDictionary(locale);

  return (
    <Dialog
      open={Boolean(product)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{t.admin.inventory.stockDialogTitle}</DialogTitle>
          <DialogDescription>
            {t.admin.inventory.stockDialogDesc}
          </DialogDescription>
        </DialogHeader>

        {product ? (
          <VariantStockForm
            key={product.id}
            product={product}
            onClose={onClose}
            onSaved={onSaved}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
