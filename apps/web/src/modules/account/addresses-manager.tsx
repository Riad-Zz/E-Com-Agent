"use client";

import * as React from "react";
import { toast } from "sonner";
import { FiEdit, FiMapPin, FiPhoneCall, FiPlus, FiTrash2 } from "react-icons/fi";
import type { Address } from "@/types/domain";
import { useLocaleStore } from "@/stores/use-locale-store";
import { useAuthStore } from "@/stores/use-auth-store";
import { accountRepository } from "@/repositories/account-repository";
import { getDictionary } from "@/dictionaries";
import {
  formatSaudiCity,
  getAddressBuilding,
  getAddressFullName,
  getAddressStreet,
} from "@/lib/formatters";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import {
  AddressForm,
  type AddressFormValues,
} from "@/modules/account/address-form";

export function AddressesManager() {
  const locale = useLocaleStore((s) => s.locale);
  const t = getDictionary(locale);
  const user = useAuthStore((s) => s.user);

  const [addresses, setAddresses] = React.useState<Address[]>([]);
  const [modalOpen, setModalOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<Address | null>(null);

  const loadAddresses = React.useCallback(async () => {
    if (!user) return;
    const list = await accountRepository.listAddresses(user.id);
    setAddresses(list);
  }, [user]);

  React.useEffect(() => {
    if (!user) return;
    let active = true;
    void accountRepository.listAddresses(user.id).then((list) => {
      if (active) setAddresses(list);
    });
    return () => {
      active = false;
    };
  }, [user]);

  const handleSave = async (values: AddressFormValues) => {
    if (!user) return;
    await accountRepository.saveAddress(
      user.id,
      {
        ...values,
        ...(editing ? { id: editing.id } : {}),
      },
      locale
    );
    await loadAddresses();
    setModalOpen(false);
    setEditing(null);
    toast.success(t.checkout.addressAddedToast);
  };

  const handleDelete = async (addressId: string) => {
    if (!user) return;
    const next = await accountRepository.deleteAddress(user.id, addressId);
    setAddresses(next);
    toast.info(t.account.addresses.deletedToast);
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Button
          type="button"
          size="lg"
          onClick={() => {
            setEditing(null);
            setModalOpen(true);
          }}
        >
          <FiPlus data-icon="inline-start" aria-hidden="true" />
          {t.account.addresses.addNew}
        </Button>
      </div>

      {addresses.length === 0 ? (
        <Empty className="min-h-72 border border-dashed border-border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <FiMapPin aria-hidden="true" />
            </EmptyMedia>
            <EmptyTitle>{t.account.addresses.emptyTitle}</EmptyTitle>
            <EmptyDescription>{t.account.addresses.emptyDesc}</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button
              type="button"
              onClick={() => {
                setEditing(null);
                setModalOpen(true);
              }}
            >
              {t.account.addresses.addNew}
            </Button>
          </EmptyContent>
        </Empty>
      ) : (
        <div className="flex flex-col divide-y divide-border">
          {addresses.map((addr) => (
            <article
              key={addr.id}
              className="flex flex-col gap-4 py-5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center gap-2">
                  <span className="text-base font-bold text-foreground">
                    {getAddressFullName(addr, locale)}
                  </span>
                  {addr.isDefault ? (
                    <Badge variant="secondary">
                      {t.account.addresses.defaultBadge}
                    </Badge>
                  ) : null}
                </div>
                <p className="text-sm text-muted-foreground">
                  {getAddressBuilding(addr, locale)},{" "}
                  {getAddressStreet(addr, locale)},{" "}
                  {formatSaudiCity(addr.city, locale)} {addr.postalCode}
                </p>
                <p className="inline-flex items-center gap-2 text-xs font-medium text-foreground">
                  <FiPhoneCall className="size-3.5" aria-hidden="true" />
                  <span>{addr.phone}</span>
                </p>
              </div>

              <div className="flex flex-wrap gap-2 sm:flex-col">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setEditing(addr);
                    setModalOpen(true);
                  }}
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
            </article>
          ))}
        </div>
      )}

      <Dialog
        open={modalOpen}
        onOpenChange={(open) => {
          setModalOpen(open);
          if (!open) setEditing(null);
        }}
      >
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editing ? t.checkout.editCta : t.checkout.addNewAddressTitle}
            </DialogTitle>
          </DialogHeader>
          <AddressForm
            key={`${editing?.id ?? "new"}-${locale}`}
            initialValue={editing ?? undefined}
            submitLabel={
              editing
                ? t.checkout.updateAddressCta
                : t.checkout.addNewAddressCta
            }
            onSubmit={handleSave}
            onCancel={() => {
              setModalOpen(false);
              setEditing(null);
            }}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
