import { EditorialPageShell } from "@/modules/layout/editorial-page-shell";

export default function OurStoryPage() {
  return (
    <EditorialPageShell
      eyebrow={{ ar: "علامة UNeed", en: "THE UNEED STORY" }}
      title={{ ar: "قصتنا", en: "Our Story" }}
      lead={{
        ar: "انطلقت UNeed من الرياض لتجمع بين الأزياء العصرية، الجودة الموثوقة، وتجربة التسوق العربية الأصيلة.",
        en: "Born in Riyadh, UNeed curates refined everyday wardrobe staples with transparent sizing, variant availability, and fast nationwide delivery.",
      }}
      sections={[
        {
          heading: { ar: "اختيار مدروس", en: "Curated Craftsmanship" },
          body: {
            ar: "نختار كل قطعة في مجموعتنا بعناية لتناسب الأجواء المتنوعة مع خيارات متعددة من المقاسات والألوان.",
            en: "Every garment, bag, and accessory is vetted for breathability, lasting stitching, and honest material specs.",
          },
        },
        {
          heading: { ar: "تجربة ثنائية اللغة", en: "Built Arabic-First" },
          body: {
            ar: "صممنا المتجر ليعمل بالعربية السعودية بالكامل من اليمين لليسار مع دعم فوري للغة الإنجليزية.",
            en: "Designed natively for Saudi Arabic RTL shoppers with instant bilingual English switching without losing your place.",
          },
        },
      ]}
    />
  );
}
