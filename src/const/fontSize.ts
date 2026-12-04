export const FONT_SIZES = [
  { value: 'small', label: 'Pequeña' },
  { value: 'medium', label: 'Media' },
  { value: 'large', label: 'Grande' },
] as const;

export type FontSize = (typeof FONT_SIZES)[number]['value'];
