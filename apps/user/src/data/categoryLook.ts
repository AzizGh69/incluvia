import { BedDouble, Building2, Coffee, HeartPulse, Landmark, MapPin, Palette, Pill, ShoppingBag, UtensilsCrossed, type LucideIcon } from 'lucide-react';

/** The icon of a kind of place, and the two colours of its illustration. The colours mean nothing by themselves. */
export interface CategoryLook { icon: LucideIcon; from: string; to: string }

const LOOKS: Record<string, CategoryLook> = {
  cafe: { icon: Coffee, from: '#8a4b2a', to: '#d08a52' },
  restaurant: { icon: UtensilsCrossed, from: '#8c2f3f', to: '#dd7a5f' },
  hotel: { icon: BedDouble, from: '#3b3f8f', to: '#8a86d6' },
  shop: { icon: ShoppingBag, from: '#0b5d68', to: '#4fb3ac' },
  museum: { icon: Landmark, from: '#6a4a12', to: '#cfa64a' },
  pharmacy: { icon: Pill, from: '#1c6b45', to: '#6dbb8a' },
  health: { icon: HeartPulse, from: '#1f6a73', to: '#6cb9c9' },
  culture: { icon: Palette, from: '#6b2f7a', to: '#c07cc9' },
  administration: { icon: Building2, from: '#2f4858', to: '#7f9cae' },
};
/** The kinds of places this version is about, in the order shown. The others are still on the map. */
export const MAIN_CATEGORIES: readonly string[] = ['restaurant', 'cafe', 'shop', 'hotel'];

const OTHER: CategoryLook = { icon: MapPin, from: '#4a3a5e', to: '#9a86b5' };

/** Categories are free text in the API: "Café" and "pharmacie" are the same kinds as their codes. */
const SAME: Record<string, string> = { pharmacie: 'pharmacy', musee: 'museum', boutique: 'shop', supermarche: 'shop', boulangerie: 'shop', clinique: 'health', bibliotheque: 'culture' };

export function categoryLook(category: string): CategoryLook {
  const code = category.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  return LOOKS[SAME[code] ?? code] ?? OTHER;
}
