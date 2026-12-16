"use client";

import { create } from "zustand";
import type { User, UserRole } from "@/types/domain";
import {
  authRepository,
  type LoginResult,
  type RegisterInput,
} from "@/repositories/auth-repository";
import { cartWishlistRepository } from "@/repositories/cart-wishlist-repository";
import { useCartStore } from "./use-cart-store";
import { useWishlistStore } from "./use-wishlist-store";

interface AuthState {
  user: User | null;
  hydrated: boolean;
  lastMergeAdjustedItems: string[];
  hydrateSession: () => Promise<void>;
  login: (email: string, password: string) => Promise<LoginResult>;
  completeTwoFactor: (userId: string, code: string) => Promise<User | null>;
  register: (input: RegisterInput) => Promise<User>;
  quickSwitchRole: (role: UserRole) => Promise<User>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  clearMergeNotice: () => void;
}

async function syncUserStores(user: User | null): Promise<string[]> {
  let adjustedItems: string[] = [];
  if (user) {
    const merge = await cartWishlistRepository.mergeGuestIntoUser(user.id);
    adjustedItems = merge.adjustedItems;
  }
  await useCartStore.getState().hydrateForUser(user?.id ?? null);
  await useWishlistStore.getState().hydrateForUser(user?.id ?? null);
  return adjustedItems;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  hydrated: false,
  lastMergeAdjustedItems: [],

  hydrateSession: async () => {
    const user = await authRepository.getSessionUser();
    await useCartStore.getState().hydrateForUser(user?.id ?? null);
    await useWishlistStore.getState().hydrateForUser(user?.id ?? null);
    set({ user, hydrated: true });
  },

  login: async (email, password) => {
    const result = await authRepository.login(email, password);
    if (result.status === "ok") {
      const adjusted = await syncUserStores(result.user);
      set({ user: result.user, hydrated: true, lastMergeAdjustedItems: adjusted });
    }
    return result;
  },

  completeTwoFactor: async (userId, code) => {
    const user = await authRepository.completeTwoFactorLogin(userId, code);
    if (user) {
      const adjusted = await syncUserStores(user);
      set({ user, hydrated: true, lastMergeAdjustedItems: adjusted });
    }
    return user;
  },

  register: async (input) => {
    const user = await authRepository.register(input);
    const adjusted = await syncUserStores(user);
    set({ user, hydrated: true, lastMergeAdjustedItems: adjusted });
    return user;
  },

  quickSwitchRole: async (role) => {
    const user = await authRepository.quickSwitchRole(role);
    const adjusted = await syncUserStores(user);
    set({ user, hydrated: true, lastMergeAdjustedItems: adjusted });
    return user;
  },

  logout: async () => {
    await authRepository.logout();
    await syncUserStores(null);
    set({ user: null, hydrated: true, lastMergeAdjustedItems: [] });
  },

  refreshUser: async () => {
    const user = await authRepository.getSessionUser();
    set({ user });
  },

  clearMergeNotice: () => {
    set({ lastMergeAdjustedItems: [] });
  },
}));
