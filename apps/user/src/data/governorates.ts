import type { Position } from '../api/types.ts';

/** The 24 governorates, with the position of their main town, which is enough to move the map or to find the nearest one. */
export interface Governorate { name: string; ar: string; center: Position }

export const GOVERNORATES: readonly Governorate[] = [
  { name: 'Tunis', ar: 'تونس', center: { longitude: 10.1815, latitude: 36.8065 } },
  { name: 'Ariana', ar: 'أريانة', center: { longitude: 10.1647, latitude: 36.8625 } },
  { name: 'Ben Arous', ar: 'بن عروس', center: { longitude: 10.2189, latitude: 36.7533 } },
  { name: 'Manouba', ar: 'منوبة', center: { longitude: 10.0972, latitude: 36.8101 } },
  { name: 'Nabeul', ar: 'نابل', center: { longitude: 10.7376, latitude: 36.4561 } },
  { name: 'Zaghouan', ar: 'زغوان', center: { longitude: 10.1429, latitude: 36.4029 } },
  { name: 'Bizerte', ar: 'بنزرت', center: { longitude: 9.8739, latitude: 37.2744 } },
  { name: 'Béja', ar: 'باجة', center: { longitude: 9.1817, latitude: 36.7256 } },
  { name: 'Jendouba', ar: 'جندوبة', center: { longitude: 8.7802, latitude: 36.5011 } },
  { name: 'Le Kef', ar: 'الكاف', center: { longitude: 8.7049, latitude: 36.1742 } },
  { name: 'Siliana', ar: 'سليانة', center: { longitude: 9.3708, latitude: 36.0849 } },
  { name: 'Sousse', ar: 'سوسة', center: { longitude: 10.6369, latitude: 35.8256 } },
  { name: 'Monastir', ar: 'المنستير', center: { longitude: 10.8262, latitude: 35.7643 } },
  { name: 'Mahdia', ar: 'المهدية', center: { longitude: 11.0622, latitude: 35.5047 } },
  { name: 'Sfax', ar: 'صفاقس', center: { longitude: 10.7603, latitude: 34.7406 } },
  { name: 'Kairouan', ar: 'القيروان', center: { longitude: 10.0963, latitude: 35.6781 } },
  { name: 'Kasserine', ar: 'القصرين', center: { longitude: 8.8365, latitude: 35.1676 } },
  { name: 'Sidi Bouzid', ar: 'سيدي بوزيد', center: { longitude: 9.4849, latitude: 35.0382 } },
  { name: 'Gabès', ar: 'قابس', center: { longitude: 10.0982, latitude: 33.8815 } },
  { name: 'Médenine', ar: 'مدنين', center: { longitude: 10.5055, latitude: 33.3549 } },
  { name: 'Tataouine', ar: 'تطاوين', center: { longitude: 10.4518, latitude: 32.9297 } },
  { name: 'Gafsa', ar: 'قفصة', center: { longitude: 8.7842, latitude: 34.425 } },
  { name: 'Tozeur', ar: 'توزر', center: { longitude: 8.1335, latitude: 33.9197 } },
  { name: 'Kébili', ar: 'قبلي', center: { longitude: 8.969, latitude: 33.7044 } },
];

/** Towns of the sample places and their governorate: the nearest main town can be in the neighbouring one. */
const TOWNS: Record<string, string> = {
  'La Marsa': 'Tunis', Gammarth: 'Tunis', 'Sidi Bou Said': 'Tunis', Carthage: 'Tunis', 'Hammam Lif': 'Ben Arous', Ezzahra: 'Ben Arous',
  Radès: 'Ben Arous', Mégrine: 'Ben Arous', Hammamet: 'Nabeul', 'Houmt Souk': 'Médenine', Djerba: 'Médenine', Tabarka: 'Jendouba',
};

export function nearestGovernorate({ longitude, latitude }: Position): string {
  const narrower = Math.cos((latitude * Math.PI) / 180); // A degree of longitude is shorter than one of latitude.
  const far = ({ center }: Governorate) => ((center.longitude - longitude) * narrower) ** 2 + (center.latitude - latitude) ** 2;
  return GOVERNORATES.reduce((best, item) => (far(item) < far(best) ? item : best)).name;
}

export function governorateOf(place: { city: string; position: Position }): string {
  return GOVERNORATES.find((g) => g.name === place.city)?.name ?? TOWNS[place.city] ?? nearestGovernorate(place.position);
}

export function governorateLabel(name: string, language: string): string {
  return language === 'ar' ? GOVERNORATES.find((g) => g.name === name)?.ar ?? name : name;
}
