import { EditorialPageShell } from "@/modules/layout/editorial-page-shell";

export default function AboutPage() {
  return (
    <EditorialPageShell
      eyebrow={{ ar: "من نحن", en: "ABOUT UNEED" }}
      title={{ ar: "من نحن", en: "About Us" }}
      lead={{
        ar: "منصة تسوق سعودية تجمع العلامات العصرية في تجربة بسيطة وسريعة.",
        en: "UNeed is a modern retail platform connecting thoughtful brands with shoppers across the Kingdom.",
      }}
      sections={[
        {
          heading: { ar: "الجودة والثقة", en: "Quality First" },
          body: {
            ar: "ضمان استبدال مرن خلال 30 يوماً وفحص دقيق لمخزون كل لون ومقاس.",
            en: "Backed by a 30-day exchange guarantee and real-time color-and-size inventory transparency.",
          },
        },
        {
          heading: { ar: "الشحن والتوصيل", en: "Fast Dispatch" },
          body: {
            ar: "توصيل سريع إلى الرياض وجدة والدمام وجميع مناطق المملكة.",
            en: "Tracked nationwide fulfillment reaching major cities within 1 to 3 business days.",
          },
        },
      ]}
    />
  );
}
