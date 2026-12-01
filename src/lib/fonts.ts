import { Inter, Noto_Sans_Devanagari, Poppins } from "next/font/google";

/**
 * Font role assignment for the PujariDekho design system:
 * - Poppins  -> headings and UI-bold accents: nav, buttons, stat numbers, eyebrows
 * - Inter    -> body copy, paragraphs, form fields
 * - Noto Sans Devanagari -> Hindi headings/labels (e.g. "पूजा हो तो")
 *
 * Every extra family or weight is another file competing with the hero image
 * on mobile, so load only what the design uses.
 */

export const fontPoppins = Poppins({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-poppins",
  display: "swap",
});

// Variable font: one file covers every weight.
export const fontInter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

// Used for a few Hindi words only — not preloaded.
export const fontDevanagari = Noto_Sans_Devanagari({
  subsets: ["devanagari"],
  weight: ["700"],
  variable: "--font-devanagari",
  display: "swap",
  preload: false,
});

export const fontVariables = [fontPoppins.variable, fontInter.variable, fontDevanagari.variable].join(" ");
