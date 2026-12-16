"use client";

import * as React from "react";
import type { Address } from "@/types/domain";
import { useLocaleStore } from "@/stores/use-locale-store";
import { getDictionary } from "@/dictionaries";
import {
  getAddressBuilding,
  getAddressFullName,
  getAddressStreet,
} from "@/lib/formatters";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export const SAUDI_CITIES = [
  { value: "Riyadh", label: { ar: "الرياض", en: "Riyadh" } },
  { value: "Jeddah", label: { ar: "جدة", en: "Jeddah" } },
  { value: "Dammam", label: { ar: "الدمام", en: "Dammam" } },
  { value: "Makkah", label: { ar: "مكة المكرمة", en: "Makkah" } },
  { value: "Madinah", label: { ar: "المدينة المنورة", en: "Madinah" } },
  { value: "Khobar", label: { ar: "الخبر", en: "Khobar" } },
];

export const SAUDI_REGIONS = [
  { value: "Riyadh Region", label: { ar: "منطقة الرياض", en: "Riyadh Region" } },
  { value: "Makkah Region", label: { ar: "منطقة مكة المكرمة", en: "Makkah Region" } },
  { value: "Eastern Province", label: { ar: "المنطقة الشرقية", en: "Eastern Province" } },
  { value: "Madinah Region", label: { ar: "منطقة المدينة المنورة", en: "Madinah Region" } },
];

export type AddressFormValues = Omit<Address, "id" | "userId">;

interface AddressFormProps {
  initialValue?: Partial<AddressFormValues>;
  submitLabel: string;
  onSubmit: (values: AddressFormValues) => Promise<void> | void;
  onCancel?: () => void;
}

export function AddressForm({
  initialValue,
  submitLabel,
  onSubmit,
  onCancel,
}: AddressFormProps) {
  const locale = useLocaleStore((s) => s.locale);
  const t = getDictionary(locale);
  const formId = React.useId();

  const [fullName, setFullName] = React.useState(() =>
    initialValue?.fullName
      ? getAddressFullName(
          {
            fullName: initialValue.fullName,
            fullNameLocalized: initialValue.fullNameLocalized,
          },
          locale
        )
      : ""
  );
  const [phone, setPhone] = React.useState(initialValue?.phone ?? "");
  const [building, setBuilding] = React.useState(() =>
    initialValue?.building
      ? getAddressBuilding(
          {
            building: initialValue.building,
            buildingLocalized: initialValue.buildingLocalized,
          },
          locale
        )
      : ""
  );
  const [street, setStreet] = React.useState(() =>
    initialValue?.street
      ? getAddressStreet(
          {
            street: initialValue.street,
            streetLocalized: initialValue.streetLocalized,
          },
          locale
        )
      : ""
  );
  const [city, setCity] = React.useState(initialValue?.city ?? "Riyadh");
  const [postalCode, setPostalCode] = React.useState(
    initialValue?.postalCode ?? ""
  );
  const [region, setRegion] = React.useState(
    initialValue?.region ?? "Riyadh Region"
  );
  const [isDefault, setIsDefault] = React.useState(
    initialValue?.isDefault ?? false
  );
  const [error, setError] = React.useState("");
  const [pending, setPending] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !fullName.trim() ||
      !phone.trim() ||
      !building.trim() ||
      !street.trim() ||
      !postalCode.trim()
    ) {
      setError(t.auth.errors.requiredField);
      return;
    }
    setError("");
    setPending(true);
    try {
      await onSubmit({
        fullName: fullName.trim(),
        phone: phone.trim(),
        building: building.trim(),
        street: street.trim(),
        city,
        postalCode: postalCode.trim(),
        region,
        isDefault,
      });
    } finally {
      setPending(false);
    }
  };

  return (
    <form onSubmit={(e) => void handleSubmit(e)} noValidate>
      <FieldGroup className="gap-4">
        <Field>
          <FieldLabel htmlFor={`${formId}-name`}>
            {t.checkout.fullNameLabel}
          </FieldLabel>
          <Input
            id={`${formId}-name`}
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder={t.checkout.fullNameLabel}
          />
        </Field>

        <Field>
          <FieldLabel htmlFor={`${formId}-phone`}>
            {t.checkout.mobileLabel}
          </FieldLabel>
          <Input
            id={`${formId}-phone`}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+966 5X XXX XXXX"
          />
        </Field>

        <Field>
          <FieldLabel htmlFor={`${formId}-building`}>
            {t.checkout.buildingLabel}
          </FieldLabel>
          <Input
            id={`${formId}-building`}
            value={building}
            onChange={(e) => setBuilding(e.target.value)}
          />
        </Field>

        <Field>
          <FieldLabel htmlFor={`${formId}-street`}>
            {t.checkout.streetLabel}
          </FieldLabel>
          <Input
            id={`${formId}-street`}
            value={street}
            onChange={(e) => setStreet(e.target.value)}
          />
        </Field>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field>
            <FieldLabel>{t.checkout.cityLabel}</FieldLabel>
            <Select value={city} onValueChange={setCity}>
              <SelectTrigger
                className="h-12 w-full"
                aria-label={t.checkout.cityLabel}
              >
                <SelectValue placeholder={t.checkout.selectCityPlaceholder} />
              </SelectTrigger>
              <SelectContent>
                {SAUDI_CITIES.map((c) => (
                  <SelectItem key={c.value} value={c.value}>
                    {c.label[locale]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>

          <Field>
            <FieldLabel htmlFor={`${formId}-postal`}>
              {t.checkout.postalCodeLabel}
            </FieldLabel>
            <Input
              id={`${formId}-postal`}
              value={postalCode}
              onChange={(e) => setPostalCode(e.target.value)}
              placeholder="12211"
            />
          </Field>
        </div>

        <Field>
          <FieldLabel>{t.checkout.regionLabel}</FieldLabel>
          <Select value={region} onValueChange={setRegion}>
            <SelectTrigger
              className="h-12 w-full"
              aria-label={t.checkout.regionLabel}
            >
              <SelectValue placeholder={t.checkout.selectRegionPlaceholder} />
            </SelectTrigger>
            <SelectContent>
              {SAUDI_REGIONS.map((r) => (
                <SelectItem key={r.value} value={r.value}>
                  {r.label[locale]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>

        <div className="flex items-center gap-2.5 pt-1">
          <Checkbox
            id={`${formId}-default`}
            checked={isDefault}
            onCheckedChange={(checked) => setIsDefault(Boolean(checked))}
          />
          <Label htmlFor={`${formId}-default`} className="cursor-pointer text-sm">
            {t.checkout.defaultAddressLabel}
          </Label>
        </div>

        {error ? <FieldError>{error}</FieldError> : null}

        <div className="flex flex-wrap items-center gap-3 pt-2">
          {onCancel ? (
            <Button
              type="button"
              variant="secondary"
              onClick={onCancel}
              className="flex-1"
            >
              {t.common.cancel}
            </Button>
          ) : null}
          <Button type="submit" disabled={pending} className="flex-1 sm:flex-none sm:min-w-44">
            {submitLabel}
          </Button>
        </div>
      </FieldGroup>
    </form>
  );
}
