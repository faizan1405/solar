/* Every business detail and number the site uses lives here. */

/** Replace with the real company number (country code first, digits only). */
export const PHONE = "910000000000";
export const TEL = `tel:+${PHONE}`;
export const whatsapp = (text = "Hi, I'd like a solar quote") =>
  `https://wa.me/${PHONE}?text=${encodeURIComponent(text)}`;

export type PropertyType = "Home" | "Commercial" | "Industrial";
export const PANEL_KW = 0.54;
const COST_PER_KW: Record<PropertyType, number> = {
  Home: 50000,
  Commercial: 45000,
  Industrial: 40000,
};

/** Approximate model: about ₹1,300 of monthly bill per kW, about 78% of that offset. */
export function estimate(bill: number, type: PropertyType, roof?: number) {
  let kw = Math.max(1, Math.round(bill / 1300));
  if (roof && roof > 0) kw = Math.max(1, Math.min(kw, Math.floor(roof / 100)));
  const annualCost = bill * 12;
  const cost = kw * COST_PER_KW[type];
  const annualSavings = Math.min(annualCost, kw * 1300 * 12 * 0.78);
  const payback = annualSavings > 0 ? cost / annualSavings : 0;
  const lifetime = annualSavings * 25 * 0.8;
  return {
    kw,
    panels: Math.ceil(kw / PANEL_KW),
    annualCost,
    cost,
    annualSavings,
    payback,
    lifetime,
  };
}

/** Illustrative clear day for a 5 kW home system. Hour in, kW out. */
export const solarAt = (h: number) =>
  h <= 6 || h >= 18.5 ? 0 : 4.3 * Math.pow(Math.sin((Math.PI * (h - 6)) / 12.5), 1.25);
const bump = (h: number, c: number, w: number, a: number) =>
  a * Math.exp(-((h - c) ** 2) / (2 * w * w));
export const homeAt = (h: number) =>
  0.45 +
  bump(h, 8, 1.1, 1.0) +
  bump(h, 14, 2, 0.75) +
  bump(h, 20.5, 1.7, 1.9) +
  bump(h, 0, 1.5, 0.5);

export const inr = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");
export const inrShort = (n: number) =>
  n >= 1e7 ? `₹${(n / 1e7).toFixed(1)} Cr` : n >= 1e5 ? `₹${(n / 1e5).toFixed(1)} L` : inr(n);
