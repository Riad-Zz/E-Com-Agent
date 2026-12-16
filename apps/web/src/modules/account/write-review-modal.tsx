"use client";

import * as React from "react";
import { toast } from "sonner";
import { ImStarFull } from "react-icons/im";
import type { OrderItem } from "@/types/domain";
import { useLocaleStore } from "@/stores/use-locale-store";
import { useAuthStore } from "@/stores/use-auth-store";
import { catalogRepository } from "@/repositories/catalog-repository";
import { getDictionary } from "@/dictionaries";
import { getUserFullName, getUserFullNameLocalized } from "@/lib/formatters";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/cn";

interface WriteReviewModalProps {
  item: OrderItem | null;
  onClose: () => void;
}

export function WriteReviewModal({ item, onClose }: WriteReviewModalProps) {
  const locale = useLocaleStore((s) => s.locale);
  const t = getDictionary(locale);
  const user = useAuthStore((s) => s.user);

  const [rating, setRating] = React.useState(5);
  const [title, setTitle] = React.useState("");
  const [comment, setComment] = React.useState("");
  const [error, setError] = React.useState("");

  const handleClose = () => {
    setTitle("");
    setComment("");
    setError("");
    setRating(5);
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!item || !user) return;
    if (!title.trim() || !comment.trim()) {
      setError(t.auth.errors.requiredField);
      return;
    }
    await catalogRepository.addReview({
      productId: item.productId,
      userId: user.id,
      authorName: getUserFullName(user, locale),
      authorNameLocalized: getUserFullNameLocalized(user),
      authorEmail: user.email,
      avatar: user.avatar,
      rating,
      title: title.trim(),
      comment: comment.trim(),
    });
    toast.success(t.product.reviewSubmitted);
    handleClose();
  };

  return (
    <Dialog
      open={Boolean(item)}
      onOpenChange={(open) => {
        if (!open) handleClose();
      }}
    >
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t.product.addReviewTitle}</DialogTitle>
        </DialogHeader>

        {item ? (
          <form onSubmit={(e) => void handleSubmit(e)} noValidate>
            <FieldGroup className="gap-4">
              <p className="text-sm font-semibold text-foreground">
                {item.productName[locale]}
              </p>

              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    aria-label={`${star} / 5`}
                    className="cursor-pointer p-1"
                  >
                    <ImStarFull
                      className={cn(
                        "size-5",
                        star <= rating ? "text-[#E1A053]" : "text-muted"
                      )}
                      aria-hidden="true"
                    />
                  </button>
                ))}
              </div>

              <Field>
                <FieldLabel htmlFor="modal-rev-title">
                  {t.product.titleLabel}
                </FieldLabel>
                <Input
                  id="modal-rev-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="modal-rev-comment">
                  {t.product.commentLabel}
                </FieldLabel>
                <Textarea
                  id="modal-rev-comment"
                  rows={3}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                />
              </Field>

              {error ? <FieldError>{error}</FieldError> : null}

              <Button type="submit">{t.common.submit}</Button>
            </FieldGroup>
          </form>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
