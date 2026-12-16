import { EditorialPageShell } from "@/modules/layout/editorial-page-shell";

export default function ContactPage() {
  return (
    <EditorialPageShell
      eyebrow={{ ar: "خدمة العملاء", en: "CUSTOMER CARE" }}
      title={{ ar: "تواصل معنا", en: "Contact Us" }}
      lead={{
        ar: "فريق دعم UNeed متاح على مدار الساعة للرد على استفسارات الطلبات والمقاسات والتوصيل.",
        en: "Reach our Riyadh concierge team anytime for sizing questions, order support, or styling guidance.",
      }}
      sections={[
        {
          heading: { ar: "المقر الرئيسي", en: "Riyadh Studio" },
          body: {
            ar: "حي العليا، طريق الملك فهد، الرياض 12211، المملكة العربية السعودية — +966 11 555 0127",
            en: "Olaya District, King Fahd Road, Riyadh 12211, Saudi Arabia — +966 11 555 0127 / support@uneed.sa",
          },
        },
        {
          heading: { ar: "ساعات العمل", en: "Support Hours" },
          body: {
            ar: "دعم مباشر عبر الموقع والهاتف طوال أيام الأسبوع، مع شحن مجاني للطلبات فوق 150 ر.س.",
            en: "24/7 digital customer care with complimentary delivery across Saudi Arabia on orders above SAR 150.",
          },
        },
      ]}
      showContactForm
    />
  );
}
