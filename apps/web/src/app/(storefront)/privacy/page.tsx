import { EditorialPageShell } from "@/modules/layout/editorial-page-shell";

export default function PrivacyPage() {
  return (
    <EditorialPageShell
      eyebrow={{ ar: "الخصوصية", en: "LEGAL" }}
      title={{ ar: "سياسة الخصوصية", en: "Privacy Policy" }}
      lead={{
        ar: "نلتزم بحماية بياناتك الشخصية وتفضيلاتك أثناء التصفح وإتمام الطلبات في UNeed.",
        en: "How UNeed collects, stores, and safeguards your shopping preferences and profile information.",
      }}
      sections={[
        {
          heading: { ar: "البيانات المخزنة محلياً", en: "Browser Storage" },
          body: {
            ar: "تُحفظ سلة التسوق والمفضلة وتفضيل اللغة داخل متصفحك لتوفير تجربة سريعة ومخصصة.",
            en: "Shopping cart items, wishlist IDs, and locale preference are stored locally to preserve your session.",
          },
        },
        {
          heading: { ar: "أمان الحساب", en: "Account Protection" },
          body: {
            ar: "نستخدم بيانات العناوين والطلبات فقط لتنفيذ عمليات التوصيل وخدمة ما بعد البيع.",
            en: "Shipping addresses and order records are used solely to fulfill deliveries and support inquiries.",
          },
        },
      ]}
    />
  );
}
