/**
 * Photography used as page-banner backgrounds, card fallbacks and story images.
 * Everything here is our own: the hero photo of a pandit performing a puja and
 * photos of the samagri we sell. (Key names are historical — pooja and category
 * records may still reference them — so they are kept, but all point at our
 * own files.)
 */
const SETUP = "/hero/puja-setup-1080.webp"; // pandit ji performing a puja at a family's home
const KIT = "/products/satyanarayan-katha-samagri-kit.jpg"; // samagri items
const HAWAN = "/products/complete-hawan-samagri-kit.jpg";
const GANESH = "/samagri/ganesh-visarjan-kit-eco-friendly.jpg";
const BRASS = "/samagri/copper-kalash.jpg";
const INCENSE = "/samagri/dhoop.jpg";

export const images = {
  heroTemple: SETUP,
  incenseSmoke: INCENSE,
  marigold: KIT,
  holiColors: KIT,
  citySkyline: SETUP,
  candleBrownHolder: KIT,
  bowlWoodenTable: SETUP,
  threeCandlesBowl: KIT,
  whiteRoundLight: KIT,
  tealightCandle: KIT,
  candleGroupTable: SETUP,
  roundBowlCandle: KIT,
  candleGroup2: HAWAN,
  candleDarkTable: HAWAN,
  candlesCircleFloor: KIT,
  handHoldingCandle: SETUP,
  scentedCandle: INCENSE,
  ganeshIdol: GANESH,
  brassBells: BRASS,
} as const;

export type ImageKey = keyof typeof images;
