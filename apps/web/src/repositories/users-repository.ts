import type { Locale, User, UserRole, UserSettings } from "@/types/domain";
import { getDeltas, saveDeltas } from "@/lib/storage";
import { getAllHydratedUsers } from "@/repositories/auth-repository";
import { accountRepository } from "@/repositories/account-repository";

export const usersRepository = {
  async listUsers(): Promise<User[]> {
    return getAllHydratedUsers();
  },

  async getUserById(userId: string): Promise<User | null> {
    return getAllHydratedUsers().find((u) => u.id === userId) ?? null;
  },

  async updateProfile(
    userId: string,
    patch: {
      firstName: string;
      lastName: string;
      phone: string;
      addressSummary: string;
    },
    locale?: Locale
  ): Promise<User | null> {
    const target = getAllHydratedUsers().find((u) => u.id === userId);
    if (!target) return null;

    const first = patch.firstName.trim();
    const last = patch.lastName.trim();
    const addr = patch.addressSummary.trim();

    const deltas = getDeltas();
    const existing = deltas.userOverrides[userId] ?? {};
    deltas.userOverrides[userId] = {
      ...existing,
      firstName: first,
      lastName: last,
      phone: patch.phone.trim(),
      addressSummary: addr,
      firstNameLocalized: locale
        ? {
            ar: target.firstNameLocalized?.ar ?? target.firstName,
            en: target.firstNameLocalized?.en ?? target.firstName,
            [locale]: first,
          }
        : { ar: first, en: first },
      lastNameLocalized: locale
        ? {
            ar: target.lastNameLocalized?.ar ?? target.lastName,
            en: target.lastNameLocalized?.en ?? target.lastName,
            [locale]: last,
          }
        : { ar: last, en: last },
      addressSummaryLocalized: locale
        ? {
            ar:
              target.addressSummaryLocalized?.ar ?? target.addressSummary ?? "",
            en:
              target.addressSummaryLocalized?.en ?? target.addressSummary ?? "",
            [locale]: addr,
          }
        : { ar: addr, en: addr },
    };
    saveDeltas(deltas);

    await accountRepository.addNotification(userId, {
      type: "profile",
      title: { ar: "تم تحديث الملف الشخصي", en: "Profile Updated" },
      message: {
        ar: "تم حفظ بياناتك الشخصية بنجاح.",
        en: "Your personal details have been saved.",
      },
    });

    return (await this.getUserById(userId))!;
  },

  async updateSettings(
    userId: string,
    patch: Partial<UserSettings>
  ): Promise<User | null> {
    const target = getAllHydratedUsers().find((u) => u.id === userId);
    if (!target) return null;

    const deltas = getDeltas();
    const existing = deltas.userOverrides[userId] ?? {};
    deltas.userOverrides[userId] = {
      ...existing,
      settings: {
        ...(existing.settings ?? {}),
        ...patch,
      },
    };
    saveDeltas(deltas);

    if (typeof patch.twoFactorEnabled === "boolean") {
      await accountRepository.addNotification(userId, {
        type: "security",
        title: {
          ar: "تحديث إعدادات الأمان",
          en: "Security Settings Updated",
        },
        message: patch.twoFactorEnabled
          ? {
              ar: "تم تفعيل المصادقة الثنائية لحسابك.",
              en: "Two-factor authentication has been enabled.",
            }
          : {
              ar: "تم إيقاف المصادقة الثنائية لحسابك.",
              en: "Two-factor authentication has been disabled.",
            },
      });
    }

    return (await this.getUserById(userId))!;
  },

  async updateUserRole(
    actorAdminId: string,
    targetUserId: string,
    nextRole: UserRole
  ): Promise<{ ok: true; user: User } | { ok: false; error: "cannot_modify_self" | "not_found" }> {
    if (actorAdminId === targetUserId && nextRole !== "Admin") {
      return { ok: false, error: "cannot_modify_self" };
    }
    const target = getAllHydratedUsers().find((u) => u.id === targetUserId);
    if (!target) return { ok: false, error: "not_found" };

    const deltas = getDeltas();
    deltas.userOverrides[targetUserId] = {
      ...(deltas.userOverrides[targetUserId] ?? {}),
      role: nextRole,
    };
    saveDeltas(deltas);

    return { ok: true, user: (await this.getUserById(targetUserId))! };
  },

  async toggleUserRestricted(
    actorAdminId: string,
    targetUserId: string
  ): Promise<{ ok: true; user: User } | { ok: false; error: "cannot_modify_self" | "not_found" }> {
    if (actorAdminId === targetUserId) {
      return { ok: false, error: "cannot_modify_self" };
    }
    const target = getAllHydratedUsers().find((u) => u.id === targetUserId);
    if (!target) return { ok: false, error: "not_found" };

    const deltas = getDeltas();
    deltas.userOverrides[targetUserId] = {
      ...(deltas.userOverrides[targetUserId] ?? {}),
      restricted: !target.restricted,
    };
    saveDeltas(deltas);

    return { ok: true, user: (await this.getUserById(targetUserId))! };
  },
};
