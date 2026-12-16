"use client";

import * as React from "react";
import { toast } from "sonner";
import { FiEdit } from "react-icons/fi";
import { useLocaleStore } from "@/stores/use-locale-store";
import { useAuthStore } from "@/stores/use-auth-store";
import { usersRepository } from "@/repositories/users-repository";
import { resolveAssetUrl } from "@/lib/assets";
import {
  getUserAddressSummary,
  getUserFirstName,
  getUserFullName,
  getUserLastName,
} from "@/lib/formatters";
import { getDictionary } from "@/dictionaries";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";

export function ProfileForm() {
  const locale = useLocaleStore((s) => s.locale);
  const t = getDictionary(locale);

  const user = useAuthStore((s) => s.user);
  const refreshUser = useAuthStore((s) => s.refreshUser);

  const [editing, setEditing] = React.useState(false);
  const [firstName, setFirstName] = React.useState(user?.firstName ?? "");
  const [lastName, setLastName] = React.useState(user?.lastName ?? "");
  const [phone, setPhone] = React.useState(user?.phone ?? "");
  const [addressSummary, setAddressSummary] = React.useState(
    user?.addressSummary ?? ""
  );
  const [error, setError] = React.useState("");
  const [saving, setSaving] = React.useState(false);

  if (!user) return null;

  const displayFirst = getUserFirstName(user, locale);
  const displayLast = getUserLastName(user, locale);
  const displayFull = getUserFullName(user, locale);
  const displayAddress = getUserAddressSummary(user, locale);
  const initials = `${displayFirst.slice(0, 1)}${displayLast.slice(0, 1)}`;

  const startEditing = () => {
    setFirstName(displayFirst);
    setLastName(displayLast);
    setPhone(user.phone);
    setAddressSummary(displayAddress);
    setError("");
    setEditing(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firstName.trim() || !lastName.trim()) {
      setError(t.auth.errors.requiredField);
      return;
    }
    setError("");
    setSaving(true);
    try {
      await usersRepository.updateProfile(
        user.id,
        {
          firstName,
          lastName,
          phone,
          addressSummary,
        },
        locale
      );
      await refreshUser();
      setEditing(false);
      toast.success(t.account.profile.updatedToast);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="relative">
          <Avatar className="size-16">
            {user.avatar ? (
              <AvatarImage
                src={resolveAssetUrl(user.avatar)}
                alt={displayFull}
              />
            ) : null}
            <AvatarFallback>{initials}</AvatarFallback>
          </Avatar>
        </div>

        {!editing ? (
          <Button type="button" onClick={startEditing}>
            <FiEdit data-icon="inline-start" aria-hidden="true" />
            {t.account.profile.editProfile}
          </Button>
        ) : (
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setEditing(false)}
            >
              {t.common.cancel}
            </Button>
          </div>
        )}
      </div>

      <form onSubmit={(e) => void handleSave(e)} noValidate>
        <FieldGroup className="gap-5">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="prof-first">
                {t.account.profile.firstName}
              </FieldLabel>
              <Input
                id="prof-first"
                value={editing ? firstName : displayFirst}
                onChange={(e) => setFirstName(e.target.value)}
                disabled={!editing}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="prof-last">
                {t.account.profile.lastName}
              </FieldLabel>
              <Input
                id="prof-last"
                value={editing ? lastName : displayLast}
                onChange={(e) => setLastName(e.target.value)}
                disabled={!editing}
              />
            </Field>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="prof-phone">
                {t.account.profile.phone}
              </FieldLabel>
              <Input
                id="prof-phone"
                value={editing ? phone : user.phone}
                onChange={(e) => setPhone(e.target.value)}
                disabled={!editing}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="prof-email">
                {t.account.profile.email}
              </FieldLabel>
              <Input id="prof-email" value={user.email} disabled />
            </Field>
          </div>

          <Field>
            <FieldLabel htmlFor="prof-addr">
              {t.account.profile.address}
            </FieldLabel>
            <Input
              id="prof-addr"
              value={editing ? addressSummary : displayAddress}
              onChange={(e) => setAddressSummary(e.target.value)}
              disabled={!editing}
            />
          </Field>

          {error ? <FieldError>{error}</FieldError> : null}

          {editing ? (
            <div>
              <Button type="submit" disabled={saving}>
                {saving ? t.common.loading : t.account.profile.saveChanges}
              </Button>
            </div>
          ) : null}
        </FieldGroup>
      </form>
    </div>
  );
}
