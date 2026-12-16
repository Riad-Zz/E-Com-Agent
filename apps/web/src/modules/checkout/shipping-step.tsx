"use client";

import * as React from "react";
import { toast } from "sonner";
import { FiEdit, FiTrash2 } from "react-icons/fi";
import type { Address } from "@/types/domain";
import { useLocaleStore } from "@/stores/use-locale-store";
import { accountRepository } from "@/repositories/account-repository";
import { getDictionary } from "@/dictionaries";
import {
  formatSaudiCity,
  getAddressBuilding,
  getAddressFullName,
  getAddressStreet,
} from "@/lib/formatters";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import {
  AddressForm,
  type AddressFormValues,
} from "@/modules/account/address-form";
import { cn } from "@/lib/cn";

interface ShippingStepProps {
  userId: string;
  addresses: Address[];
  selectedAddressId: string;
  onSelectAddress: (id: string) => void;
  onAddressesChange: (next: Address[]) => void;
  onDeliverHere: () => void;
}

export function ShippingStep({
  userId,
  addresses,
  selectedAddressId,
  onSelectAddress,
  onAddressesChange,
  onDeliverHere,
}: ShippingStepProps) {
  const locale = useLocaleStore((s) => s.locale);
  const t = getDictionary(locale);

  const [editingAddress, setEditingAddress] = React.useState<Address | null>(
    null
  );
  const [formKey, setFormKey] = React.useState(0);

  const handleAdd = async (values: AddressFormValues) => {
    const saved = await accountRepository.saveAddress(userId, values, locale);
    const updated = await accountRepository.listAddresses(userId);
    onAddressesChange(updated);
    onSelectAddress(saved.id);
    setFormKey((k) => k + 1);
    toast.success(t.checkout.addressAddedToast);
  };

  const handleEdit = async (values: AddressFormValues) => {
    if (!editingAddress) return;
    await accountRepository.saveAddress(
      userId,
      {
        ...values,
        id: editingAddress.id,
      },
      locale
    );
    const updated = await accountRepository.listAddresses(userId);
    onAddressesChange(updated);
    setEditingAddress(null);
    toast.success(t.checkout.addressAddedToast);
  };

  const handleDelete = async (addressId: string) => {
    const next = await accountRepository.deleteAddress(userId, addressId);
    onAddressesChange(next);
    if (selectedAddressId === addressId) {
      onSelectAddress(next[0]?.id ?? "");
    }
    toast.info(t.account.addresses.deletedToast);
  };

  const handleDeliverClick = () => {
    if (!selectedAddressId) {
      toast.error(t.checkout.selectAddressError);
      return;
    }
    onDeliverHere();
  };

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <h2 className="text-lg font-bold text-foreground">
          {t.checkout.selectAddressTitle}
        </h2>
        <p className="text-sm text-muted-foreground">
          {t.checkout.selectAddressDesc}
        </p>
      </div>

      {addresses.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {addresses.map((addr) => {
            const selected = addr.id === selectedAddressId;
            const displayName = getAddressFullName(addr, locale);
            return (
              <div
                key={addr.id}
                onClick={() => onSelectAddress(addr.id)}
                className={cn(
                  "flex cursor-pointer flex-col justify-between gap-4 rounded-xl border p-4 transition-colors",
                  selected
                    ? "border-primary bg-surface-tile"
                    : "border-border bg-surface-tile/60 hover:border-border/90"
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-col gap-1">
                    <span className="text-sm font-bold text-foreground">
                      {displayName}
                    </span>
                    <span className="text-xs/relaxed text-muted-foreground">
                      {getAddressBuilding(addr, locale)},{" "}
                      {getAddressStreet(addr, locale)},{" "}
                      {formatSaudiCity(addr.city, locale)} {addr.postalCode}
                    </span>
                    <span className="text-xs text-muted-foreground" dir="ltr">
                      {addr.phone}
                    </span>
                  </div>
                  <Checkbox
                    checked={selected}
                    onCheckedChange={() => onSelectAddress(addr.id)}
                    aria-label={displayName}
                  />
                </div>

                <div
                  className="grid grid-cols-2 gap-2"
                  onClick={(e) => e.stopPropagation()}
                >
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => setEditingAddress(addr)}
                  >
                    <FiEdit data-icon="inline-start" aria-hidden="true" />
                    {t.checkout.editCta}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => void handleDelete(addr.id)}
                    className="bg-destructive/10 text-[#b92b1d] hover:bg-destructive/20 hover:text-[#b92b1d]"
                  >
                    <FiTrash2 data-icon="inline-start" aria-hidden="true" />
                    {t.checkout.deleteCta}
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      ) : null}

      <div>
        <Button
          type="button"
          size="lg"
          disabled={!selectedAddressId}
          onClick={handleDeliverClick}
          className="h-12 w-full sm:w-64"
        >
          {t.checkout.deliverHere}
        </Button>
      </div>

      <Separator />

      <div className="flex flex-col gap-5">
        <h3 className="text-base font-bold text-foreground">
          {t.checkout.addNewAddressTitle}
        </h3>
        <div className="max-w-xl">
          <AddressForm
            key={formKey}
            submitLabel={t.checkout.addNewAddressCta}
            onSubmit={handleAdd}
          />
        </div>
      </div>

      <Dialog
        open={Boolean(editingAddress)}
        onOpenChange={(open) => {
          if (!open) setEditingAddress(null);
        }}
      >
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{t.checkout.editCta}</DialogTitle>
          </DialogHeader>
          {editingAddress ? (
            <AddressForm
              key={`${editingAddress.id}-${locale}`}
              initialValue={editingAddress}
              submitLabel={t.checkout.updateAddressCta}
              onSubmit={handleEdit}
              onCancel={() => setEditingAddress(null)}
            />
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
