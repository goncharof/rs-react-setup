export interface Product {
  id: number;
  title: string;
  category: string;
  description: string;
  priceCents: number;
  emoji: string;
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
