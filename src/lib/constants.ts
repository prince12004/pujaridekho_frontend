export const HOME_TITLE = "Pandit in Noida & Greater Noida | Book Verified Pandit Ji – PujariDekho";
export const HOME_DESCRIPTION =
  "Book verified pandit ji for Griha Pravesh, Satyanarayan Katha, Rudrabhishek & more in Noida, Greater Noida, Ghaziabad, Delhi & Gurugram. Fixed pricing with optional puja samagri.";

export const siteConfig = {
  name: "PujariDekho",
  tagline: "Verified & Trusted",
  taglineHi: "पूजा हो तो,",
  description:
    "PujariDekho is a premium Hindu religious services marketplace — verified pandits, fixed pricing and optional puja samagri kits across Delhi NCR.",
  // Direct "write a review" link of the Google Business Profile (the g.page/r/…/review
  // link from Google). Set NEXT_PUBLIC_GOOGLE_REVIEW_URL when building; nothing about
  // Google is shown on the site until it is set, and no review count or rating is
  // ever typed in — only real approved reviews are counted.
  googleReviewUrl: process.env.NEXT_PUBLIC_GOOGLE_REVIEW_URL ?? "",
  contact: {
    phone: "+91 9211241314",
    whatsapp: "+91 9211241314",
    serviceAreas: ["Noida", "Greater Noida", "Ghaziabad", "Delhi", "Gurugram"],
    email: "support@pujaridekho.com",
    partnerEmail: "partners@pujaridekho.com",
    careersEmail: "careers@pujaridekho.com",
    officeAddress: "7th Floor, Gaur City Center, Greater Noida, Uttar Pradesh – 201318",
    officeHours: "Mon–Sun, 7:00 AM – 10:00 PM IST",
  },
} as const;

export const FREE_DELIVERY_THRESHOLD = 0;
export const DELIVERY_CHARGE = 0;

export const mainNav = [
  { label: "Pujas", href: "/poojas" },
  { label: "Pandit Ji", href: "/pandits" },
  { label: "Festival Pooja", href: "/festivals" },
  { label: "Consultation", href: "/consultation" },
  { label: "Shop", href: "/products" },
  { label: "Blog", href: "/blog" },
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
] as const;
