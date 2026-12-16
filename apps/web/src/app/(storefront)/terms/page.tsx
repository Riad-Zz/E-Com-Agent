import { EditorialPageShell } from "@/modules/layout/editorial-page-shell";

export default function TermsPage() {
  return (
    <EditorialPageShell
      eyebrow={{ ar: "الشروط", en: "LEGAL" }}
      title={{ ar: "الشروط والأحكام", en: "Terms & Conditions" }}
      lead={{
        ar: "الشروط المنظمة للتسوق، الدفع، الإلغاء، والاستبدال على منصة UNeed.",
        en: "Guidelines governing orders, variant reservations, cancellations, and exchanges at UNeed.",
      }}
      sections={[
        {
          heading: { ar: "سياسة الإلغاء", en: "Order Cancellation" },
          body: {
            ar: "يمكن إلغاء الطلب قبل دخوله مرحلة الشحن مع إعادة الكمية للمخزون تلقائياً.",
            en: "Orders may be canceled prior to entering the Shipping stage, automatically restocking variant inventory.",
          },
        },
        {
          heading: { ar: "الاستبدال والاسترجاع", en: "Returns & Exchanges" },
          body: {
            ar: "استبدال مجاني خلال 30 يوماً للمنتجات غير المستخدمة بحالتها الأصلية.",
            en: "Unused items with original tags qualify for complimentary exchange within 30 days of delivery.",
          },
        },
      ]}
    />
  );
}
