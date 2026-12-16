import usersSeed from "@/data/users.json";
import type { User, UserRole } from "@/types/domain";
import {
  getDeltas,
  readJsonStorage,
  saveDeltas,
  STORAGE_KEYS,
  writeJsonStorage,
} from "@/lib/storage";

export interface RegisterInput {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
}

export type LoginResult =
  | { status: "ok"; user: User }
  | { status: "otp_required"; userId: string }
  | { status: "error"; code: "invalid_credentials" | "restricted" };

export const DEMO_OTP_CODE = "31245";

function applyUserOverrides(user: User): User {
  const deltas = getDeltas();
  const patch = deltas.userOverrides[user.id];
  if (!patch) return user;
  return {
    ...user,
    ...(patch.firstName ? { firstName: patch.firstName } : {}),
    ...(patch.firstNameLocalized
      ? {
          firstNameLocalized: {
            ...(user.firstNameLocalized ?? {
              ar: patch.firstName ?? user.firstName,
              en: patch.firstName ?? user.firstName,
            }),
            ...patch.firstNameLocalized,
          },
        }
      : {}),
    ...(patch.lastName ? { lastName: patch.lastName } : {}),
    ...(patch.lastNameLocalized
      ? {
          lastNameLocalized: {
            ...(user.lastNameLocalized ?? {
              ar: patch.lastName ?? user.lastName,
              en: patch.lastName ?? user.lastName,
            }),
            ...patch.lastNameLocalized,
          },
        }
      : {}),
    ...(typeof patch.phone === "string" ? { phone: patch.phone } : {}),
    ...(typeof patch.addressSummary === "string"
      ? { addressSummary: patch.addressSummary }
      : {}),
    ...(patch.addressSummaryLocalized
      ? {
          addressSummaryLocalized: {
            ...(user.addressSummaryLocalized ?? {
              ar: patch.addressSummary ?? user.addressSummary ?? "",
              en: patch.addressSummary ?? user.addressSummary ?? "",
            }),
            ...patch.addressSummaryLocalized,
          },
        }
      : {}),
    ...(patch.role ? { role: patch.role } : {}),
    ...(typeof patch.restricted === "boolean"
      ? { restricted: patch.restricted }
      : {}),
    ...(patch.password ? { password: patch.password } : {}),
    settings: {
      ...user.settings,
      ...(patch.settings ?? {}),
    },
  };
}

export function getAllHydratedUsers(): User[] {
  const deltas = getDeltas();
  return [...(usersSeed as User[]), ...deltas.registeredUsers].map(
    applyUserOverrides
  );
}

export const authRepository = {
  async getSessionUser(): Promise<User | null> {
    const session = readJsonStorage<{ userId: string } | null>(
      STORAGE_KEYS.session,
      null
    );
    if (!session?.userId) return null;
    const found =
      getAllHydratedUsers().find((u) => u.id === session.userId) ?? null;
    if (!found || found.restricted) {
      writeJsonStorage(STORAGE_KEYS.session, null);
      return null;
    }
    return found;
  },

  async login(email: string, password: string): Promise<LoginResult> {
    const normalized = email.trim().toLowerCase();
    const user = getAllHydratedUsers().find(
      (u) => u.email.toLowerCase() === normalized
    );
    if (!user || user.password !== password) {
      return { status: "error", code: "invalid_credentials" };
    }
    if (user.restricted) {
      return { status: "error", code: "restricted" };
    }
    if (user.settings.twoFactorEnabled) {
      return { status: "otp_required", userId: user.id };
    }
    writeJsonStorage(STORAGE_KEYS.session, { userId: user.id });
    return { status: "ok", user };
  },

  async completeTwoFactorLogin(userId: string, code: string): Promise<User | null> {
    if (code.trim() !== DEMO_OTP_CODE) return null;
    const user = getAllHydratedUsers().find((u) => u.id === userId) ?? null;
    if (!user || user.restricted) return null;
    writeJsonStorage(STORAGE_KEYS.session, { userId: user.id });
    return user;
  },

  async quickSwitchRole(role: UserRole): Promise<User> {
    const users = getAllHydratedUsers();
    const target =
      users.find((u) => u.role === role && !u.restricted) ??
      users.find((u) => !u.restricted)!;
    writeJsonStorage(STORAGE_KEYS.session, { userId: target.id });
    return target;
  },

  async register(input: RegisterInput): Promise<User> {
    const normalizedEmail = input.email.trim().toLowerCase();
    const exists = getAllHydratedUsers().some(
      (u) => u.email.toLowerCase() === normalizedEmail
    );
    if (exists) {
      throw new Error("EMAIL_EXISTS");
    }

    const newUser: User = {
      id: `user-${Date.now()}`,
      firstName: input.firstName.trim(),
      lastName: input.lastName.trim(),
      email: normalizedEmail,
      phone: "+966 50 000 0000",
      avatar: "models/Login Model - Woman in Blue Beanie.jpg",
      addressSummary: "",
      role: "User",
      restricted: false,
      password: input.password,
      settings: {
        language: "ar",
        appearance: "light",
        twoFactorEnabled: false,
        pushNotifications: true,
        desktopNotifications: true,
        emailNotifications: true,
      },
      createdAt: new Date().toISOString(),
    };

    const deltas = getDeltas();
    deltas.registeredUsers = [...deltas.registeredUsers, newUser];
    saveDeltas(deltas);
    writeJsonStorage(STORAGE_KEYS.session, { userId: newUser.id });
    return newUser;
  },

  async verifyOtp(email: string, code: string): Promise<boolean> {
    const userExists = getAllHydratedUsers().some(
      (u) => u.email.toLowerCase() === email.trim().toLowerCase()
    );
    return userExists && code.trim() === DEMO_OTP_CODE;
  },

  async resetPassword(email: string, newPassword: string): Promise<void> {
    const normalized = email.trim().toLowerCase();
    const user = getAllHydratedUsers().find(
      (u) => u.email.toLowerCase() === normalized
    );
    if (!user) return;
    const deltas = getDeltas();
    deltas.userOverrides[user.id] = {
      ...deltas.userOverrides[user.id],
      password: newPassword,
    };
    saveDeltas(deltas);
  },

  async logout(): Promise<void> {
    writeJsonStorage(STORAGE_KEYS.session, null);
  },
};
