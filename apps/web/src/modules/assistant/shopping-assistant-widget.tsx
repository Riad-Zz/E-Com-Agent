"use client";

import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  FiArrowRight,
  FiCheck,
  FiMessageSquare,
  FiSend,
  FiShoppingBag,
  FiX,
} from "react-icons/fi";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { getDictionary } from "@/dictionaries";
import { resolveAssetUrl } from "@/lib/assets";
import {
  AssistantApiError,
  type ChatProductItem,
  sendAssistantMessage,
} from "@/lib/assistant-api";
import { cn } from "@/lib/cn";
import { formatPrice } from "@/lib/formatters";
import { useAuthStore } from "@/stores/use-auth-store";
import { useCartStore } from "@/stores/use-cart-store";
import { useLocaleStore } from "@/stores/use-locale-store";
import type { Locale, ProductVariant } from "@/types/domain";

const ASSISTANT_SESSION_STORAGE_KEY = "uneed_assistant_session_id";

function getOrCreateAssistantSessionId(): string {
  const fallbackId = `sess-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  if (typeof window === "undefined") {
    return fallbackId;
  }
  try {
    const existing = window.sessionStorage.getItem(ASSISTANT_SESSION_STORAGE_KEY);
    if (existing && existing.trim()) {
      return existing.trim();
    }
    const created =
      typeof window.crypto?.randomUUID === "function"
        ? window.crypto.randomUUID()
        : fallbackId;
    window.sessionStorage.setItem(ASSISTANT_SESSION_STORAGE_KEY, created);
    return created;
  } catch {
    return fallbackId;
  }
}

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  products?: ChatProductItem[];
  isError?: boolean;
}

const COPY = {
  en: {
    openLabel: "Open shopping assistant",
    closeLabel: "Close shopping assistant",
    title: "AI Shopping Assistant",
    subtitle: "Ask about products, prices & stock",
    welcome:
      "Hi! I'm your UNeed shopping assistant. Ask me for product recommendations, prices, or availability.",
    inputLabel: "Message the shopping assistant",
    placeholder: "e.g. Men running shoes or wireless keyboard...",
    sendLabel: "Send message",
    thinking: "Finding the best match…",
    networkError:
      "Couldn't connect to the AI assistant. Make sure the backend API is running and CORS is enabled.",
    genericError:
      "Something went wrong while fetching a response. Please try again.",
    youLabel: "You",
    assistantLabel: "Assistant",
    inStockLabel: "In stock",
    outOfStockLabel: "Out of stock",
    viewProduct: "View Product",
    addToCart: "Add to Cart",
    addingToCart: "Adding…",
    addedToCart: "Added to cart",
    selectVariantLabel: "Select option",
    selectVariantRequired: "Please select an option before adding to cart.",
    addError: "Couldn't add item to cart. Please try again.",
  },
  ar: {
    openLabel: "فتح مساعد التسوق الذكي",
    closeLabel: "إغلاق مساعد التسوق",
    title: "مساعد التسوق الذكي",
    subtitle: "اسأل عن المنتجات والأسعار والتوفر",
    welcome:
      "مرحباً! أنا مساعد التسوق من UNeed. اسألني عن توصيات المنتجات أو الأسعار أو التوفر.",
    inputLabel: "اكتب رسالتك لمساعد التسوق",
    placeholder: "اكتب سؤالك هنا…",
    sendLabel: "إرسال الرسالة",
    thinking: "جاري البحث عن أفضل الخيارات…",
    networkError:
      "تعذر الاتصال بمساعد التسوق. تأكد من تشغيل خادم API وإعدادات CORS.",
    genericError:
      "حدث خطأ أثناء جلب الرد. يرجى المحاولة مرة أخرى.",
    youLabel: "أنت",
    assistantLabel: "المساعد",
    inStockLabel: "متوفر",
    outOfStockLabel: "نفد المخزون",
    viewProduct: "عرض المنتج",
    addToCart: "أضف إلى السلة",
    addingToCart: "جاري الإضافة…",
    addedToCart: "تمت الإضافة إلى السلة",
    selectVariantLabel: "اختر اللون والمقاس",
    selectVariantRequired: "يرجى اختيار الخيار المطلوب قبل الإضافة للسلة.",
    addError: "تعذر إضافة المنتج إلى السلة. يرجى المحاولة مرة أخرى.",
  },
} as const;

function AssistantProductCard({
  product,
  locale,
}: {
  product: ChatProductItem;
  locale: Locale;
}) {
  const copy = COPY[locale];
  const t = getDictionary(locale);
  const addItem = useCartStore((s) => s.addItem);

  const variants = React.useMemo(
    () => (Array.isArray(product.variants) ? product.variants : []),
    [product.variants]
  );
  const hasMultipleVariants = variants.length > 1;
  const singleVariant = variants.length === 1 ? variants[0] : null;

  const [selectedVariantId, setSelectedVariantId] = React.useState<string | null>(
    () => (singleVariant ? singleVariant.id : null)
  );
  const [imageError, setImageError] = React.useState(false);
  const [isAdding, setIsAdding] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{
    type: "success" | "info" | "error";
    text: string;
  } | null>(null);
  const addingLockRef = React.useRef(false);

  const selectedVariant: ProductVariant | null = React.useMemo(() => {
    if (!selectedVariantId) return singleVariant;
    return variants.find((v) => v.id === selectedVariantId) ?? null;
  }, [selectedVariantId, singleVariant, variants]);

  const displayName = product.nameLocalized?.[locale] ?? product.name;
  const formattedPrice =
    product.currency === "SAR"
      ? formatPrice(product.price, locale)
      : `${product.price} ${product.currency}`;

  const displayedStock = selectedVariant
    ? Math.max(0, selectedVariant.stock)
    : Math.max(0, product.stock);
  const inStock = displayedStock > 0;
  const imageUrl = product.image ? resolveAssetUrl(product.image) : "";

  const handleSelectVariant = (variantId: string) => {
    setSelectedVariantId((prev) => (prev === variantId ? null : variantId));
    setFeedback(null);
  };

  const handleAddToCart = async () => {
    if (addingLockRef.current || isAdding) return;

    if (product.stock <= 0) {
      setFeedback({ type: "error", text: copy.outOfStockLabel });
      toast.error(t.common.outOfStock);
      return;
    }

    if (!selectedVariant) {
      setFeedback({ type: "error", text: copy.selectVariantRequired });
      return;
    }

    if (selectedVariant.stock <= 0) {
      setFeedback({ type: "error", text: copy.outOfStockLabel });
      toast.error(t.product.variantOutOfStock);
      return;
    }

    addingLockRef.current = true;
    setIsAdding(true);
    setFeedback(null);

    try {
      const res = await addItem(
        product.id,
        selectedVariant.id,
        selectedVariant.color,
        selectedVariant.size,
        1
      );

      if (res.ok) {
        if (res.reason === "capped") {
          const cappedMsg = t.product.variantStockCapped.replace(
            "{count}",
            String(selectedVariant.stock)
          );
          setFeedback({ type: "info", text: cappedMsg });
          toast.info(cappedMsg);
        } else {
          setFeedback({ type: "success", text: copy.addedToCart });
          toast.success(t.home.addedToCart);
        }
      } else {
        setFeedback({ type: "error", text: copy.outOfStockLabel });
        toast.error(t.common.outOfStock);
      }
    } catch {
      setFeedback({ type: "error", text: copy.addError });
      toast.error(copy.addError);
    } finally {
      addingLockRef.current = false;
      setIsAdding(false);
    }
  };

  return (
    <article
      data-slot="chat-product-card"
      className="flex flex-col gap-2 rounded-xl border border-border bg-card p-2.5 shadow-2xs transition-colors hover:border-foreground/25"
    >
      <div className="flex items-start gap-3">
        <div className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border/60 bg-[#FBFBFA] p-1">
          {imageUrl && !imageError ? (
            <img
              src={imageUrl}
              alt={displayName}
              onError={() => setImageError(true)}
              className="size-full object-contain"
            />
          ) : (
            <FiShoppingBag
              className="size-5 text-muted-foreground"
              aria-hidden="true"
            />
          )}
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h3 className="line-clamp-2 text-xs leading-snug font-semibold text-foreground">
            {displayName}
          </h3>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-bold text-foreground tabular-nums">
              {formattedPrice}
            </span>
            <Badge
              variant="secondary"
              className={cn(
                "h-4 px-1.5 text-[10px] font-medium",
                inStock
                  ? "bg-status-success-bg text-status-success-fg"
                  : "bg-[#ff7262]/15 text-[#b92b1d]"
              )}
            >
              {inStock
                ? `${copy.inStockLabel} (${displayedStock})`
                : copy.outOfStockLabel}
            </Badge>
          </div>
        </div>
      </div>

      {hasMultipleVariants && (
        <div
          role="group"
          aria-label={copy.selectVariantLabel}
          className="flex flex-wrap items-center gap-1.5"
        >
          {variants.map((variant) => {
            const active = selectedVariantId === variant.id;
            const available = variant.stock > 0;
            const colorLabel = variant.colorName?.[locale] ?? variant.color;
            return (
              <button
                key={variant.id}
                type="button"
                disabled={!available || isAdding}
                aria-pressed={active}
                onClick={() => handleSelectVariant(variant.id)}
                className={cn(
                  "inline-flex h-6 cursor-pointer items-center gap-1 rounded-full border px-2 text-[10px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40",
                  active
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-surface-tile text-foreground hover:border-foreground/40"
                )}
              >
                <span
                  aria-hidden="true"
                  className="size-2 shrink-0 rounded-full border border-black/15"
                  style={{ backgroundColor: variant.colorHex }}
                />
                <span>
                  {colorLabel} / {variant.size}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {feedback && (
        <p
          role={feedback.type === "error" ? "alert" : "status"}
          className={cn(
            "text-[11px] font-medium",
            feedback.type === "error"
              ? "text-[#b92b1d]"
              : feedback.type === "success"
                ? "text-status-success-fg"
                : "text-muted-foreground"
          )}
        >
          {feedback.text}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
        <Button
          type="button"
          size="xs"
          variant="default"
          disabled={product.stock <= 0 || isAdding}
          onClick={() => void handleAddToCart()}
          className="h-7 rounded-md px-2.5 text-[11px] font-medium"
        >
          {isAdding ? (
            <>
              <Spinner className="size-3" aria-hidden="true" />
              <span>{copy.addingToCart}</span>
            </>
          ) : feedback?.type === "success" ? (
            <>
              <FiCheck className="size-3" aria-hidden="true" />
              <span>{copy.addToCart}</span>
            </>
          ) : product.stock <= 0 ? (
            <span>{copy.outOfStockLabel}</span>
          ) : (
            <>
              <FiShoppingBag className="size-3" aria-hidden="true" />
              <span>{copy.addToCart}</span>
            </>
          )}
        </Button>

        <Button
          asChild
          size="xs"
          variant="outline"
          className="h-7 rounded-md border-border px-2.5 text-[11px] font-medium"
        >
          <Link href={`/products/${encodeURIComponent(product.slug)}`}>
            <span>{copy.viewProduct}</span>
            <FiArrowRight
              className="size-3 rtl:rotate-180"
              aria-hidden="true"
            />
          </Link>
        </Button>
      </div>
    </article>
  );
}

export function ShoppingAssistantWidget() {
  const locale = useLocaleStore((s) => s.locale);
  const activeUserId = useAuthStore((s) => s.user?.id ?? null);
  const copy = COPY[locale];
  const t = getDictionary(locale);

  const [isOpen, setIsOpen] = React.useState(false);
  const [input, setInput] = React.useState("");
  const sessionIdRef = React.useRef<string>("");
  const [isLoading, setIsLoading] = React.useState(false);
  const [messages, setMessages] = React.useState<ChatMessage[]>([]);

  const panelId = React.useId();
  const titleId = React.useId();
  const inputId = React.useId();

  const triggerRef = React.useRef<HTMLButtonElement | null>(null);
  const inputRef = React.useRef<HTMLInputElement | null>(null);
  const messagesEndRef = React.useRef<HTMLDivElement | null>(null);
  const abortControllerRef = React.useRef<AbortController | null>(null);

  React.useEffect(() => {
    if (!isOpen) return;
    const raf = window.requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
    return () => window.cancelAnimationFrame(raf);
  }, [isOpen]);

  React.useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  React.useEffect(() => {
    if (!isOpen) return;
    if (typeof messagesEndRef.current?.scrollIntoView === "function") {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [isOpen, messages, isLoading]);

  React.useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  const submitMessage = React.useCallback(async () => {
    const trimmed = input.trim();
    if (!trimmed || isLoading) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      role: "user",
      content: trimmed,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setIsLoading(true);

    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      if (!sessionIdRef.current) {
        sessionIdRef.current = getOrCreateAssistantSessionId();
      }
      const reply = await sendAssistantMessage(trimmed, {
        signal: controller.signal,
        sessionId: sessionIdRef.current,
        userId: activeUserId,
      });

      if (
        reply.action?.action === "add_to_cart" &&
        reply.action.success &&
        reply.action.quantity > 0
      ) {
        try {
          if (activeUserId) {
            await useCartStore.getState().hydrateForUser(activeUserId);
          } else if (reply.action.product_id && reply.action.variant_id) {
            await useCartStore.getState().addItem(
              reply.action.product_id,
              reply.action.variant_id,
              reply.action.color ?? "",
              reply.action.size ?? "",
              reply.action.quantity
            );
          }
          toast.success(
            reply.action.reason === "capped"
              ? reply.action.message
              : t.home.addedToCart
          );
        } catch {
          toast.error(copy.addError);
        }
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `assistant-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          role: "assistant",
          content: reply.response,
          products: reply.products,
        },
      ]);
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        return;
      }
      const errorText =
        error instanceof AssistantApiError
          ? error.isNetworkError
            ? copy.networkError
            : error.message
          : copy.genericError;

      setMessages((prev) => [
        ...prev,
        {
          id: `error-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          role: "assistant",
          content: errorText,
          isError: true,
        },
      ]);
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
      setIsLoading(false);
    }
  }, [
    activeUserId,
    copy.addError,
    copy.genericError,
    copy.networkError,
    input,
    isLoading,
    t.home.addedToCart,
  ]);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void submitMessage();
  };

  const handleInputKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      if (event.nativeEvent.isComposing || event.keyCode === 229) {
        return;
      }
      void submitMessage();
    }
  };

  const handleClose = () => {
    setIsOpen(false);
    triggerRef.current?.focus();
  };

  return (
    <div className="pointer-events-none fixed right-4 bottom-4 z-[45] flex flex-col items-end gap-3 sm:right-6 sm:bottom-6">
      {isOpen && (
        <section
          id={panelId}
          role="dialog"
          aria-modal="false"
          aria-labelledby={titleId}
          className="pointer-events-auto flex max-h-[min(74dvh,560px)] w-[min(calc(100vw-2rem),390px)] flex-col overflow-hidden rounded-2xl border border-border bg-card text-card-foreground shadow-2xl ring-1 ring-foreground/10"
        >
          <header className="flex items-center justify-between gap-3 border-b border-border bg-primary px-4 py-3 text-primary-foreground">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-white/15">
                <FiMessageSquare className="size-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h2
                  id={titleId}
                  className="truncate font-heading text-sm font-semibold"
                >
                  {copy.title}
                </h2>
                <p className="flex items-center gap-1.5 truncate text-[11px] text-primary-foreground/75">
                  <span
                    className="size-1.5 shrink-0 rounded-full bg-status-success-dot"
                    aria-hidden="true"
                  />
                  <span className="truncate">{copy.subtitle}</span>
                </p>
              </div>
            </div>

            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              onClick={handleClose}
              aria-label={copy.closeLabel}
              className="shrink-0 text-primary-foreground hover:bg-white/15 hover:text-primary-foreground"
            >
              <FiX className="size-4" aria-hidden="true" />
            </Button>
          </header>

          <div
            role="log"
            aria-live="polite"
            className="flex min-h-[240px] flex-1 flex-col gap-3 overflow-y-auto bg-surface-subtle p-4"
          >
            <div className="flex flex-col items-start gap-1">
              <span className="px-1 text-[11px] font-medium text-muted-foreground">
                {copy.assistantLabel}
              </span>
              <div className="max-w-[85%] rounded-2xl rounded-es-xs border border-border bg-card px-3.5 py-2.5 text-sm leading-relaxed text-foreground shadow-2xs">
                {copy.welcome}
              </div>
            </div>

            {messages.map((msg) => {
              const isUser = msg.role === "user";
              const hasProducts =
                !isUser &&
                Array.isArray(msg.products) &&
                msg.products.length > 0;

              return (
                <div
                  key={msg.id}
                  data-role={msg.role}
                  className={cn(
                    "flex flex-col gap-1.5",
                    isUser ? "items-end" : "items-start"
                  )}
                >
                  <span className="px-1 text-[11px] font-medium text-muted-foreground">
                    {isUser ? copy.youLabel : copy.assistantLabel}
                  </span>
                  <div
                    role={msg.isError ? "alert" : undefined}
                    className={cn(
                      "max-w-[88%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap",
                      isUser
                        ? "rounded-ee-xs bg-primary text-primary-foreground"
                        : msg.isError
                          ? "rounded-es-xs border border-[#ff7262]/30 bg-[#ff7262]/10 text-[#b92b1d]"
                          : "rounded-es-xs border border-border bg-card text-foreground shadow-2xs"
                    )}
                  >
                    {msg.content}
                  </div>

                  {hasProducts && (
                    <div
                      data-slot="chat-product-list"
                      className="flex w-full max-w-[95%] flex-col gap-2"
                    >
                      {msg.products!.map((product) => (
                        <AssistantProductCard
                          key={`${msg.id}-${product.id}`}
                          product={product}
                          locale={locale}
                        />
                      ))}
                    </div>
                  )}
                </div>
              );
            })}

            {isLoading && (
              <div
                role="status"
                aria-live="polite"
                className="flex flex-col items-start gap-1"
              >
                <span className="px-1 text-[11px] font-medium text-muted-foreground">
                  {copy.assistantLabel}
                </span>
                <div className="inline-flex items-center gap-2 rounded-2xl rounded-es-xs border border-border bg-card px-3.5 py-2.5 text-sm text-muted-foreground shadow-2xs">
                  <Spinner className="size-4 text-foreground" aria-hidden="true" />
                  <span>{copy.thinking}</span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 border-t border-border bg-background p-3"
          >
            <label htmlFor={inputId} className="sr-only">
              {copy.inputLabel}
            </label>
            <Input
              id={inputId}
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleInputKeyDown}
              placeholder={copy.placeholder}
              disabled={isLoading}
              enterKeyHint="send"
              className="h-10 flex-1 rounded-lg px-3 py-2 text-sm"
            />
            <Button
              type="submit"
              size="icon"
              disabled={isLoading || !input.trim()}
              aria-label={copy.sendLabel}
              className="size-10 shrink-0 rounded-lg"
            >
              <FiSend
                className="size-4 rtl:rotate-180"
                aria-hidden="true"
              />
            </Button>
          </form>
        </section>
      )}

      <Button
        ref={triggerRef}
        type="button"
        size="icon-lg"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-controls={panelId}
        aria-label={copy.openLabel}
        className="pointer-events-auto size-13 rounded-full shadow-lg ring-1 ring-black/10 transition-transform duration-150 hover:scale-[1.03]"
      >
        {isOpen ? (
          <FiX className="size-5" aria-hidden="true" />
        ) : (
          <FiMessageSquare className="size-5" aria-hidden="true" />
        )}
      </Button>
    </div>
  );
}
