export interface SeatDef {
  id: string;
  row: string;
  number: number;
}

/** Ordered cinema row F8 through F16 (9 seats). Selected seat is identified by ID. */
export const SEAT_ROW_F: SeatDef[] = Array.from({ length: 9 }, (_, i) => {
  const num = 8 + i;
  return { id: `F${num}`, row: 'F', number: num };
});

export const DEFAULT_SELECTED_SEAT_ID = 'F12';

export interface SampleMenuItem {
  id: string;
  name: string;
  subtitle: string;
  category: 'Snacks' | 'Drinks';
  price: number;
  emoji: string;
}

export const SAMPLE_MENU_ITEMS: SampleMenuItem[] = [
  { id: 'popcorn', name: 'Butter popcorn', subtitle: 'Regular · ₹150', category: 'Snacks', price: 150, emoji: '🍿' },
  { id: 'fries', name: 'Masala fries', subtitle: 'Medium · ₹120', category: 'Snacks', price: 120, emoji: '🍟' },
  { id: 'drink', name: 'Cold drink', subtitle: '300 ml · ₹80', category: 'Drinks', price: 80, emoji: '🥤' },
];

export const HANDOFF_OPTIONS = [
  { id: 'delivery', label: `Deliver to ${DEFAULT_SELECTED_SEAT_ID}`, hint: 'During the interval' },
  { id: 'pickup', label: 'Pick up at counter', hint: 'Express counter pickup' },
] as const;

export type HandoffId = (typeof HANDOFF_OPTIONS)[number]['id'];

export function computeSampleTotal(quantities: Record<string, number>): number {
  return SAMPLE_MENU_ITEMS.reduce((sum, item) => sum + item.price * (quantities[item.id] ?? 0), 0);
}

export function computeSampleItemCount(quantities: Record<string, number>): number {
  return SAMPLE_MENU_ITEMS.reduce((sum, item) => sum + (quantities[item.id] ?? 0), 0);
}
