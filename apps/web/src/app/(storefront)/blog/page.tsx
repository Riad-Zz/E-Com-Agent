import { EditorialPageShell } from "@/modules/layout/editorial-page-shell";

export default function BlogPage() {
  return (
    <EditorialPageShell
      eyebrow={{ ar: "مجلة UNeed", en: "UNEED JOURNAL" }}
      title={{ ar: "المدونة", en: "Blog" }}
      lead={{
        ar: "إلهام موسمي وإرشادات لتنسيق الإطلالات اليومية والمناسبات.",
        en: "Seasonal lookbooks, fabric care notes, and styling guides from our Riyadh editorial team.",
      }}
      sections={[
        {
          heading: {
            ar: "دليل تنسيق الألوان الكلاسيكية",
            en: "Building a 5-Piece Neutral Capsule",
          },
          body: {
            ar: "كيف تنسق القطع الأساسية مثل المعاطف البيج والحقائب الجلدية لإطلالة يومية أنيقة ومتكاملة.",
            en: "Pair tailored outerwear, textured leather bags, and crisp cotton polos for effortless daily versatility.",
          },
        },
        {
          heading: {
            ar: "العناية بالأقمشة الطبيعية",
            en: "Caring for Cotton & Leather Essentials",
          },
          body: {
            ar: "خطوات بسيطة للحفاظ على ثبات الألوان ونعومة الأقمشة والجلود لأطول فترة ممكنة.",
            en: "Low-heat washing, breathable dust storage, and balanced humidity keep natural fibers looking sharp.",
          },
        },
      ]}
    />
  );
}
