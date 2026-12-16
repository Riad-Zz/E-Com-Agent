"use client";

import * as React from "react";
import { toast } from "sonner";
import type { PaymentMethodType, SavedCard } from "@/types/domain";
import { useLocaleStore } from "@/stores/use-locale-store";
import { accountRepository } from "@/repositories/account-repository";
import { getDictionary } from "@/dictionaries";
import { formatCardBrand } from "@/lib/formatters";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";

interface PaymentStepProps {
  userId: string;
  savedCards: SavedCard[];
  paymentMethod: PaymentMethodType;
  selectedCardId: string;
  onPaymentMethodChange: (method: PaymentMethodType) => void;
  onSelectedCardIdChange: (id: string) => void;
  onSavedCardsChange: (next: SavedCard[]) => void;
  onContinue: () => void;
}

export function PaymentStep({
  userId,
  savedCards,
  paymentMethod,
  selectedCardId,
  onPaymentMethodChange,
  onSelectedCardIdChange,
  onSavedCardsChange,
  onContinue,
}: PaymentStepProps) {
  const locale = useLocaleStore((s) => s.locale);
  const t = getDictionary(locale);

  const [brand, setBrand] = React.useState<SavedCard["brand"]>("Mada");
  const [cardNumber, setCardNumber] = React.useState("");
  const [holderName, setHolderName] = React.useState("");
  const [expiry, setExpiry] = React.useState("");
  const [cvv, setCvv] = React.useState("");
  const [cardError, setCardError] = React.useState("");
  const [continueError, setContinueError] = React.useState("");

  const handleContinue = () => {
    if (
      paymentMethod === "card" &&
      (savedCards.length === 0 || !selectedCardId)
    ) {
      setContinueError(t.checkout.cardRequiredError);
      return;
    }
    setContinueError("");
    onContinue();
  };

  const handleAddCard = async (e: React.FormEvent) => {
    e.preventDefault();
    const digits = cardNumber.replace(/\D/g, "");
    if (digits.length < 12 || !holderName.trim() || !expiry.trim() || cvv.trim().length < 3) {
      setCardError(t.auth.errors.requiredField);
      return;
    }
    setCardError("");
    setContinueError("");
    const added = await accountRepository.addSavedCard(userId, {
      brand,
      cardNumber: digits,
      holderName,
      expiry,
    });
    const nextCards = await accountRepository.listSavedCards(userId);
    onSavedCardsChange(nextCards);
    onSelectedCardIdChange(added.id);
    setCardNumber("");
    setHolderName("");
    setExpiry("");
    setCvv("");
    toast.success(t.checkout.cardAddedToast);
  };

  return (
    <div className="flex flex-col gap-6">
      <h2 className="text-lg font-bold text-foreground">
        {t.checkout.selectPaymentTitle}
      </h2>

      <RadioGroup
        value={paymentMethod}
        onValueChange={(val) => {
          setContinueError("");
          onPaymentMethodChange(val as PaymentMethodType);
        }}
        className="flex flex-col gap-4"
      >
        <div className="flex flex-col gap-4 rounded-xl border border-border p-4">
          <div className="flex items-center gap-3">
            <RadioGroupItem value="card" id="pay-card" />
            <Label htmlFor="pay-card" className="cursor-pointer font-bold">
              {t.checkout.cardMethodLabel}
            </Label>
          </div>

          {paymentMethod === "card" ? (
            <div className="flex flex-col gap-5 ps-0 sm:ps-6">
              {savedCards.length > 0 ? (
                <RadioGroup
                  value={selectedCardId}
                  onValueChange={onSelectedCardIdChange}
                  className="flex flex-col gap-2"
                >
                  {savedCards.map((card) => (
                    <label
                      key={card.id}
                      className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-border bg-surface-tile px-3 py-2.5 text-sm"
                    >
                      <div className="flex items-center gap-2.5">
                        <RadioGroupItem value={card.id} />
                        <span className="font-semibold text-foreground">
                          {formatCardBrand(card.brand, locale)} •••• {card.last4}
                        </span>
                      </div>
                      <span className="text-xs text-muted-foreground">
                        {card.expiry}
                      </span>
                    </label>
                  ))}
                </RadioGroup>
              ) : null}

              <form onSubmit={(e) => void handleAddCard(e)} noValidate>
                <FieldGroup className="gap-3">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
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
                      <FieldLabel htmlFor="pay-card-num">
                        {t.checkout.cardNumberLabel}
                      </FieldLabel>
                      <Input
                        id="pay-card-num"
                        value={cardNumber}
                        onChange={(e) => setCardNumber(e.target.value)}
                        placeholder="4821 9012 3456 7890"
                      />
                    </Field>
                  </div>

                  <Field>
                    <FieldLabel htmlFor="pay-card-holder">
                      {t.checkout.cardHolderLabel}
                    </FieldLabel>
                    <Input
                      id="pay-card-holder"
                      value={holderName}
                      onChange={(e) => setHolderName(e.target.value)}
                      placeholder={
                        locale === "ar" ? "سارة العتيبي" : "SARA ALOTAIBI"
                      }
                    />
                  </Field>

                  <div className="grid grid-cols-2 gap-3">
                    <Field>
                      <FieldLabel htmlFor="pay-card-exp">
                        {t.checkout.expiryLabel}
                      </FieldLabel>
                      <Input
                        id="pay-card-exp"
                        value={expiry}
                        onChange={(e) => setExpiry(e.target.value)}
                        placeholder="09/28"
                      />
                    </Field>
                    <Field>
                      <FieldLabel htmlFor="pay-card-cvv">
                        {t.checkout.cvvLabel}
                      </FieldLabel>
                      <Input
                        id="pay-card-cvv"
                        type="password"
                        maxLength={4}
                        value={cvv}
                        onChange={(e) => setCvv(e.target.value)}
                        placeholder="•••"
                      />
                    </Field>
                  </div>

                  {cardError ? <FieldError>{cardError}</FieldError> : null}

                  <div>
                    <Button type="submit" variant="secondary" size="sm">
                      {t.checkout.addCardCta}
                    </Button>
                  </div>
                </FieldGroup>
              </form>
            </div>
          ) : null}
        </div>

        <Separator />

        <label className="flex cursor-pointer items-center gap-3 py-1">
          <RadioGroupItem value="apple_pay" id="pay-apple" />
          <span className="text-sm font-bold text-foreground">
            {t.checkout.applePayLabel}
          </span>
        </label>

        <Separator />

        <label className="flex cursor-pointer items-center gap-3 py-1">
          <RadioGroupItem value="google_pay" id="pay-google" />
          <span className="text-sm font-bold text-foreground">
            {t.checkout.googlePayLabel}
          </span>
        </label>

        <Separator />

        <label className="flex cursor-pointer items-center gap-3 py-1">
          <RadioGroupItem value="cod" id="pay-cod" />
          <span className="text-sm font-bold text-foreground">
            {t.checkout.codLabel}
          </span>
        </label>
      </RadioGroup>

      {continueError ? <FieldError>{continueError}</FieldError> : null}

      <div className="pt-2">
        <Button
          type="button"
          size="lg"
          onClick={handleContinue}
          className="h-12 w-full sm:w-64"
        >
          {t.checkout.continueCta}
        </Button>
      </div>
    </div>
  );
}
