import addressesSeed from "@/data/addresses.json";
import cardsSeed from "@/data/cards.json";
import notificationsSeed from "@/data/notifications.json";
import type {
  Address,
  Locale,
  LocalizedText,
  NotificationItem,
  SavedCard,
} from "@/types/domain";
import { getDeltas, saveDeltas } from "@/lib/storage";

function getUserAddressesInternal(userId: string): Address[] {
  const deltas = getDeltas();
  if (Object.prototype.hasOwnProperty.call(deltas.addressesByUserId, userId)) {
    const list = deltas.addressesByUserId[userId];
    return Array.isArray(list) ? list : [];
  }
  return (addressesSeed as Address[]).filter((a) => a.userId === userId);
}

function getUserCardsInternal(userId: string): SavedCard[] {
  const deltas = getDeltas();
  if (Object.prototype.hasOwnProperty.call(deltas.cardsByUserId, userId)) {
    const list = deltas.cardsByUserId[userId];
    return Array.isArray(list) ? list : [];
  }
  return (cardsSeed as SavedCard[]).filter((c) => c.userId === userId);
}

function getUserNotificationsInternal(userId: string): NotificationItem[] {
  const deltas = getDeltas();
  if (
    Object.prototype.hasOwnProperty.call(deltas.notificationsByUserId, userId)
  ) {
    const list = deltas.notificationsByUserId[userId];
    return Array.isArray(list) ? list : [];
  }
  return (notificationsSeed as NotificationItem[]).filter(
    (n) => n.userId === userId
  );
}

export const accountRepository = {
  async listAddresses(userId: string): Promise<Address[]> {
    return getUserAddressesInternal(userId);
  },

  async saveAddress(
    userId: string,
    input: Omit<Address, "id" | "userId"> & { id?: string },
    locale?: Locale
  ): Promise<Address> {
    const current = getUserAddressesInternal(userId);
    const id =
      input.id ?? `addr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const prev = current.find((a) => a.id === id);

    const fullNameLocalized: LocalizedText | undefined = locale
      ? {
          ar: prev?.fullNameLocalized?.ar ?? prev?.fullName ?? input.fullName,
          en: prev?.fullNameLocalized?.en ?? prev?.fullName ?? input.fullName,
          [locale]: input.fullName,
        }
      : input.fullNameLocalized ?? { ar: input.fullName, en: input.fullName };

    const buildingLocalized: LocalizedText | undefined = locale
      ? {
          ar: prev?.buildingLocalized?.ar ?? prev?.building ?? input.building,
          en: prev?.buildingLocalized?.en ?? prev?.building ?? input.building,
          [locale]: input.building,
        }
      : input.buildingLocalized ?? { ar: input.building, en: input.building };

    const streetLocalized: LocalizedText | undefined = locale
      ? {
          ar: prev?.streetLocalized?.ar ?? prev?.street ?? input.street,
          en: prev?.streetLocalized?.en ?? prev?.street ?? input.street,
          [locale]: input.street,
        }
      : input.streetLocalized ?? { ar: input.street, en: input.street };

    const address: Address = {
      ...input,
      id,
      userId,
      fullNameLocalized,
      buildingLocalized,
      streetLocalized,
      isDefault: current.length === 0 ? true : input.isDefault,
    };

    const exists = Boolean(prev);
    let nextList = exists
      ? current.map((a) => (a.id === id ? address : a))
      : [address, ...current];

    if (address.isDefault) {
      nextList = nextList.map((a) => ({ ...a, isDefault: a.id === id }));
    }

    const deltas = getDeltas();
    deltas.addressesByUserId[userId] = nextList;
    saveDeltas(deltas);
    return address;
  },

  async deleteAddress(userId: string, addressId: string): Promise<Address[]> {
    const current = getUserAddressesInternal(userId);
    let nextList = current.filter((a) => a.id !== addressId);
    if (nextList.length > 0 && !nextList.some((a) => a.isDefault)) {
      nextList = nextList.map((a, idx) => ({ ...a, isDefault: idx === 0 }));
    }
    const deltas = getDeltas();
    deltas.addressesByUserId[userId] = nextList;
    saveDeltas(deltas);
    return nextList;
  },

  async listSavedCards(userId: string): Promise<SavedCard[]> {
    return getUserCardsInternal(userId);
  },

  async addSavedCard(
    userId: string,
    input: {
      brand: SavedCard["brand"];
      cardNumber: string;
      holderName: string;
      expiry: string;
    }
  ): Promise<SavedCard> {
    const digits = input.cardNumber.replace(/\D/g, "");
    const last4 = digits.slice(-4).padStart(4, "0");
    const card: SavedCard = {
      id: `card-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      userId,
      brand: input.brand,
      last4,
      holderName: input.holderName.trim().toUpperCase(),
      expiry: input.expiry.trim(),
    };
    const current = getUserCardsInternal(userId);
    const deltas = getDeltas();
    deltas.cardsByUserId[userId] = [card, ...current];
    saveDeltas(deltas);
    return card;
  },

  async deleteSavedCard(userId: string, cardId: string): Promise<SavedCard[]> {
    const current = getUserCardsInternal(userId);
    const nextList = current.filter((c) => c.id !== cardId);
    const deltas = getDeltas();
    deltas.cardsByUserId[userId] = nextList;
    saveDeltas(deltas);
    return nextList;
  },

  async listNotifications(userId: string): Promise<NotificationItem[]> {
    const list = getUserNotificationsInternal(userId);
    return [...list].sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  },

  async addNotification(
    userId: string,
    input: {
      type: NotificationItem["type"];
      title: LocalizedText;
      message: LocalizedText;
    }
  ): Promise<NotificationItem> {
    const current = getUserNotificationsInternal(userId);
    const entry: NotificationItem = {
      id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      userId,
      type: input.type,
      title: input.title,
      message: input.message,
      timeLabel: { ar: "الآن", en: "Just now" },
      read: false,
      createdAt: new Date().toISOString(),
    };
    const deltas = getDeltas();
    deltas.notificationsByUserId[userId] = [entry, ...current];
    saveDeltas(deltas);
    return entry;
  },

  async markNotificationRead(
    userId: string,
    notificationId: string
  ): Promise<NotificationItem[]> {
    const current = getUserNotificationsInternal(userId);
    const nextList = current.map((n) =>
      n.id === notificationId ? { ...n, read: true } : n
    );
    const deltas = getDeltas();
    deltas.notificationsByUserId[userId] = nextList;
    saveDeltas(deltas);
    return nextList;
  },

  async markAllNotificationsRead(userId: string): Promise<NotificationItem[]> {
    const current = getUserNotificationsInternal(userId);
    const nextList = current.map((n) => ({ ...n, read: true }));
    const deltas = getDeltas();
    deltas.notificationsByUserId[userId] = nextList;
    saveDeltas(deltas);
    return nextList;
  },
};
