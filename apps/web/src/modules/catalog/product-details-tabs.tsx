"use client";

import * as React from "react";
import { toast } from "sonner";
import { ImStarFull } from "react-icons/im";
import type { Product, Review } from "@/types/domain";
import { catalogRepository } from "@/repositories/catalog-repository";
import { resolveAssetUrl } from "@/lib/assets";
import {
  formatDate,
  getReviewAuthorName,
  getReviewComment,
  getReviewTitle,
  getUserFullName,
  getUserFullNameLocalized,
} from "@/lib/formatters";
import { useLocaleStore } from "@/stores/use-locale-store";
import { useAuthStore } from "@/stores/use-auth-store";
import { getDictionary } from "@/dictionaries";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/cn";

interface ProductDetailsTabsProps {
  product: Product;
  initialReviews: Review[];
  onReviewAdded?: () => void;
}

export function ProductDetailsTabs({
  product,
  initialReviews,
  onReviewAdded,
}: ProductDetailsTabsProps) {
  const locale = useLocaleStore((s) => s.locale);
  const t = getDictionary(locale);
  const user = useAuthStore((s) => s.user);

  const [reviews, setReviews] = React.useState<Review[]>(initialReviews);
  const [activeTab, setActiveTab] = React.useState("descriptions");
  const [rating, setRating] = React.useState(5);
  const [nameInput, setNameInput] = React.useState<string | null>(null);
  const [emailInput, setEmailInput] = React.useState<string | null>(null);
  const [title, setTitle] = React.useState("");
  const [comment, setComment] = React.useState("");
  const [formError, setFormError] = React.useState("");

  React.useEffect(() => {
    void catalogRepository.listReviews(product.id).then((list) => {
      setReviews(list);
    });
  }, [product.id]);

  const reviewerName =
    nameInput ?? (user ? getUserFullName(user, locale) : "");
  const reviewerEmail = emailInput ?? (user?.email ?? "");

  const separator = locale === "ar" ? "، " : ", ";
  const uniqueColors = Array.from(
    new Map(
      product.variants.map((v) => [v.color, v.colorName[locale]])
    ).values()
  ).join(separator);

  const uniqueSizes = Array.from(
    new Set(product.variants.map((v) => v.size))
  ).join(separator);

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewerName.trim() || !title.trim() || !comment.trim()) {
      setFormError(t.auth.errors.requiredField);
      return;
    }
    if (reviewerEmail.trim() && !reviewerEmail.includes("@")) {
      setFormError(t.auth.errors.invalidEmail);
      return;
    }
    setFormError("");
    const useUserLocalized =
      user &&
      !nameInput &&
      reviewerName.trim() === getUserFullName(user, locale);
    const added = await catalogRepository.addReview({
      productId: product.id,
      userId: user?.id,
      authorName: reviewerName.trim(),
      ...(useUserLocalized
        ? { authorNameLocalized: getUserFullNameLocalized(user) }
        : {}),
      authorEmail: reviewerEmail.trim() || "guest@uneed.sa",
      avatar: user?.avatar,
      rating,
      title: title.trim(),
      comment: comment.trim(),
    });
    setReviews((prev) => [added, ...prev]);
    setTitle("");
    setComment("");
    onReviewAdded?.();
    toast.success(t.product.reviewSubmitted);
  };

  return (
    <section className="mt-12 border-t border-border pt-8">
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full min-w-0 gap-6">
        <TabsList
          variant="line"
          className="no-scrollbar flex h-auto w-full max-w-full flex-nowrap justify-start gap-5 overflow-x-auto border-b border-border pb-2 sm:gap-6"
        >
          <TabsTrigger
            value="descriptions"
            onClick={() => setActiveTab("descriptions")}
            className="flex-none shrink-0 px-0 pb-2 text-sm font-semibold whitespace-nowrap sm:text-base"
          >
            {t.product.tabs.descriptions}
          </TabsTrigger>
          <TabsTrigger
            value="additional"
            onClick={() => setActiveTab("additional")}
            className="flex-none shrink-0 px-0 pb-2 text-sm font-semibold whitespace-nowrap sm:text-base"
          >
            {t.product.tabs.additionalInfo}
          </TabsTrigger>
          <TabsTrigger
            value="reviews"
            onClick={() => setActiveTab("reviews")}
            className="flex-none shrink-0 px-0 pb-2 text-sm font-semibold whitespace-nowrap sm:text-base"
          >
            {t.product.tabs.reviews}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="descriptions" className="pt-2">
          <div className="max-w-3xl text-sm/relaxed text-muted-foreground">
            {product.description[locale]}
          </div>
        </TabsContent>

        <TabsContent value="additional" className="pt-2">
          <div className="grid max-w-2xl grid-cols-1 gap-3 rounded-xl border border-border p-5 text-sm sm:grid-cols-2">
            <div>
              <span className="font-semibold text-foreground">
                {t.product.colorLabel}
              </span>
              <p className="mt-1 text-muted-foreground">{uniqueColors}</p>
            </div>
            <div>
              <span className="font-semibold text-foreground">
                {t.product.sizeLabel}
              </span>
              <p className="mt-1 text-muted-foreground">{uniqueSizes}</p>
            </div>
            <div className="sm:col-span-2">
              <span className="font-semibold text-foreground">
                {t.product.tabs.additionalInfo}
              </span>
              <p className="mt-1 text-muted-foreground">
                {product.additionalInfo[locale]}
              </p>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="reviews" className="pt-2">
          <div className="flex flex-col gap-8">
            <div className="flex flex-col gap-4">
              <h3 className="text-lg font-bold text-foreground">
                {t.product.customerReviews}
              </h3>

              {reviews.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  {t.product.noReviews}
                </p>
              ) : (
                <div className="flex flex-col gap-4">
                  {reviews.map((review) => {
                    const authorDisplay = getReviewAuthorName(review, locale);
                    const titleDisplay = getReviewTitle(review, locale);
                    const commentDisplay = getReviewComment(review, locale);
                    return (
                      <article
                        key={review.id}
                        className="rounded-xl border border-border p-5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-3">
                            <div className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-surface-tile text-sm font-bold text-foreground">
                              {review.avatar ? (
                                <img
                                  src={resolveAssetUrl(review.avatar)}
                                  alt={authorDisplay}
                                  className="size-full object-cover object-top"
                                />
                              ) : (
                                authorDisplay.slice(0, 1).toUpperCase()
                              )}
                            </div>
                            <div>
                              <p className="text-sm font-bold text-foreground">
                                {authorDisplay}
                              </p>
                              <div className="flex items-center gap-0.5">
                                {Array.from({ length: 5 }, (_, idx) => (
                                  <ImStarFull
                                    key={idx}
                                    className={cn(
                                      "size-3.5",
                                      idx + 1 <= review.rating
                                        ? "text-[#E1A053]"
                                        : "text-muted"
                                    )}
                                    aria-hidden="true"
                                  />
                                ))}
                              </div>
                            </div>
                          </div>
                          <span className="text-xs text-muted-foreground">
                            {formatDate(review.createdAt, locale)}
                          </span>
                        </div>
                        <h4 className="mt-3 text-sm font-bold text-foreground">
                          {titleDisplay}
                        </h4>
                        <p className="mt-1 text-sm text-muted-foreground">
                          {commentDisplay}
                        </p>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>

            <Separator />

            <form
              onSubmit={(e) => void handleReviewSubmit(e)}
              className="max-w-xl"
              noValidate
            >
              <h3 className="mb-4 text-lg font-bold text-foreground">
                {t.product.addReviewTitle}
              </h3>

              <FieldGroup className="gap-4">
                <div className="flex flex-col gap-1.5">
                  <span className="text-sm font-medium text-foreground">
                    {t.product.ratingLabel}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        aria-label={`${star} / 5`}
                        aria-pressed={star <= rating}
                        className="cursor-pointer p-1"
                      >
                        <ImStarFull
                          className={cn(
                            "size-5 transition-colors",
                            star <= rating ? "text-[#E1A053]" : "text-muted"
                          )}
                          aria-hidden="true"
                        />
                      </button>
                    ))}
                  </div>
                </div>

                <Field>
                  <FieldLabel htmlFor="review-name">
                    {t.product.nameLabel}
                  </FieldLabel>
                  <Input
                    id="review-name"
                    value={reviewerName}
                    onChange={(e) => setNameInput(e.target.value)}
                    placeholder={t.product.nameLabel}
                  />
                </Field>

                <Field>
                  <FieldLabel htmlFor="review-email">
                    {t.product.emailLabel}
                  </FieldLabel>
                  <Input
                    id="review-email"
                    type="email"
                    value={reviewerEmail}
                    onChange={(e) => setEmailInput(e.target.value)}
                    placeholder="name@example.com"
                  />
                </Field>

                <Field>
                  <FieldLabel htmlFor="review-title">
                    {t.product.titleLabel}
                  </FieldLabel>
                  <Input
                    id="review-title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder={t.product.titleLabel}
                  />
                </Field>

                <Field>
                  <FieldLabel htmlFor="review-comment">
                    {t.product.commentLabel}
                  </FieldLabel>
                  <Textarea
                    id="review-comment"
                    rows={4}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder={t.product.commentLabel}
                  />
                </Field>

                {formError ? <FieldError>{formError}</FieldError> : null}

                <div>
                  <Button type="submit">{t.common.submit}</Button>
                </div>
              </FieldGroup>
            </form>
          </div>
        </TabsContent>
      </Tabs>
    </section>
  );
}
