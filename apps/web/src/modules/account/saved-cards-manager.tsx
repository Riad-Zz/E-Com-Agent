"use client";

import * as React from "react";
import { toast } from "sonner";
import { FiCreditCard, FiPlus, FiTrash2 } from "react-icons/fi";
import type { SavedCard } from "@/types/domain";
import { useLocaleStore } from "@/stores/use-locale-store";
import { useAuthStore } from "@/stores/use-auth-store";
import { accountRepository } from "@/repositories/account-repository";
import { getDictionary } from "@/dictionaries";
import { formatCardBrand } from "@/lib/formatters";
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
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function SavedCardsManager() {
  const locale = useLocaleStore((s) => s.locale);
  const t = getDictionary(locale);
  const user = useAuthStore((s) => s.user);

  const [cards, setCards] = React.useState<SavedCard[]>([]);
  const [modalOpen, setModalOpen] = React.useState(false);
  const [brand, setBrand] = React.useState<SavedCard["brand"]>("Mada");
  const [cardNumber, setCardNumber] = React.useState("");
  const [holderName, setHolderName] = React.useState("");
  const [expiry, setExpiry] = React.useState("");
  const [error, setError] = React.useState("");

  const loadCards = React.useCallback(async () => {
    if (!user) return;
    setCards(await accountRepository.listSavedCards(user.id));
  }, [user]);

  React.useEffect(() => {
    if (!user) return;
    let active = true;
    void accountRepository.listSavedCards(user.id).then((list) => {
      if (active) setCards(list);
    });
    return () => {
      active = false;
    };
  }, [user]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const digits = cardNumber.replace(/\D/g, "");
    if (digits.length < 12 || !holderName.trim() || !expiry.trim()) {
      setError(t.auth.errors.requiredField);
      return;
    }
    setError("");
    await accountRepository.addSavedCard(user.id, {
      brand,
      cardNumber: digits,
      holderName,
      expiry,
    });
    await loadCards();
    setModalOpen(false);
    setCardNumber("");
    setHolderName("");
    setExpiry("");
    toast.success(t.checkout.cardAddedToast);
  };

  const handleDelete = async (cardId: string) => {
    if (!user) return;
    const next = await accountRepository.deleteSavedCard(user.id, cardId);
    setCards(next);
    toast.info(t.account.cards.deletedToast);
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Button type="button" size="lg" onClick={() => setModalOpen(true)}>
          <FiPlus data-icon="inline-start" aria-hidden="true" />
          {t.account.cards.addNew}
        </Button>
      </div>

      {cards.length === 0 ? (
        <Empty className="min-h-72 border border-dashed border-border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <FiCreditCard aria-hidden="true" />
            </EmptyMedia>
            <EmptyTitle>{t.account.cards.emptyTitle}</EmptyTitle>
            <EmptyDescription>{t.account.cards.emptyDesc}</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button type="button" onClick={() => setModalOpen(true)}>
              {t.account.cards.addNew}
            </Button>
          </EmptyContent>
        </Empty>
      ) : (
        <div className="flex flex-col divide-y divide-border">
          {cards.map((card) => (
            <article
              key={card.id}
              className="flex flex-wrap items-center justify-between gap-4 py-5"
            >
              <div className="flex items-center gap-4">
                <div className="flex h-11 min-w-14 items-center justify-center rounded-lg bg-surface-tile px-2 text-xs font-bold text-foreground">
                  {formatCardBrand(card.brand, locale)}
                </div>
                <div className="flex flex-col gap-0.5">
                  <span className="text-sm font-bold text-foreground">
                    {t.account.cards.cardLabel.replace(
                      "{brand}",
                      formatCardBrand(card.brand, locale)
                    )}
                  </span>
                  <span className="text-xs text-muted-foreground tabular-nums">
                    •••• •••• •••• {card.last4} · {card.expiry}
                  </span>
                </div>
              </div>

              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => void handleDelete(card.id)}
                className="bg-destructive/10 text-[#b92b1d] hover:bg-destructive/20 hover:text-[#b92b1d]"
              >
                <FiTrash2 data-icon="inline-start" aria-hidden="true" />
                {t.checkout.deleteCta}
              </Button>
            </article>
          ))}
        </div>
      )}

      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t.account.cards.addNew}</DialogTitle>
          </DialogHeader>
          <form onSubmit={(e) => void handleAdd(e)} noValidate>
            <FieldGroup className="gap-4">
              <Field>
                <FieldLabel>{t.account.cards.brandLabel}</FieldLabel>
                <Select
                  value={brand}
                  onValueChange={(v) => setBrand(v as SavedCard["brand"])}
                >
                  <SelectTrigger className="h-12 w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Mada">
                      {formatCardBrand("Mada", locale)}
                    </SelectItem>
                    <SelectItem value="Visa">
                      {formatCardBrand("Visa", locale)}
                    </SelectItem>
                    <SelectItem value="Mastercard">
                      {formatCardBrand("Mastercard", locale)}
                    </SelectItem>
                  </SelectContent>
                </Select>
              </Field>

              <Field>
                <FieldLabel htmlFor="saved-card-num">
                  {t.checkout.cardNumberLabel}
                </FieldLabel>
                <Input
                  id="saved-card-num"
                  value={cardNumber}
                  onChange={(e) => setCardNumber(e.target.value)}
                  placeholder="4821 9012 3456 7890"
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="saved-card-holder">
                  {t.checkout.cardHolderLabel}
                </FieldLabel>
                <Input
                  id="saved-card-holder"
                  value={holderName}
                  onChange={(e) => setHolderName(e.target.value)}
                  placeholder={locale === "ar" ? "سارة العتيبي" : "SARA ALOTAIBI"}
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="saved-card-exp">
                  {t.checkout.expiryLabel}
                </FieldLabel>
                <Input
                  id="saved-card-exp"
                  value={expiry}
                  onChange={(e) => setExpiry(e.target.value)}
                  placeholder="09/28"
                />
              </Field>

              {error ? <FieldError>{error}</FieldError> : null}

              <Button type="submit">{t.checkout.addCardCta}</Button>
            </FieldGroup>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
