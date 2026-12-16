"use client";

import { create } from "zustand";
import { ordersRepository } from "@/repositories/orders-repository";
import { catalogRepository } from "@/repositories/catalog-repository";

export type AdminTimeframe = "daily" | "weekly" | "monthly";

interface AdminState {
  searchQuery: string;
  timeframe: AdminTimeframe;
  revision: number;
  pendingOrdersCount: number;
  lowStockVariantsCount: number;
  setSearchQuery: (query: string) => void;
  setTimeframe: (timeframe: AdminTimeframe) => void;
  bumpRevision: () => void;
  refreshIndicators: () => Promise<void>;
}

export const useAdminStore = create<AdminState>((set) => ({
  searchQuery: "",
  timeframe: "monthly",
  revision: 0,
  pendingOrdersCount: 0,
  lowStockVariantsCount: 0,

  setSearchQuery: (searchQuery) => set({ searchQuery }),
  setTimeframe: (timeframe) => set({ timeframe }),
  bumpRevision: () =>
    set((state) => ({ revision: state.revision + 1 })),

  refreshIndicators: async () => {
    const [orders, products] = await Promise.all([
      ordersRepository.listOrders(),
      catalogRepository.listProducts(),
    ]);
    const pendingOrdersCount = orders.filter(
      (o) => o.status === "Pending"
    ).length;
    const lowStockVariantsCount = products.reduce(
      (count, prod) =>
        count + prod.variants.filter((v) => v.stock <= 5).length,
      0
    );
    set({ pendingOrdersCount, lowStockVariantsCount });
  },
}));
