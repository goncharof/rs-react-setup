import type { Product } from '../types';

export const backpack: Product = {
  id: 1,
  title: 'Canvas Backpack',
  category: 'Bags',
  description: 'A 20-litre everyday backpack.',
  priceCents: 4990,
  emoji: '🎒',
};

export const mug: Product = {
  id: 3,
  title: 'Ceramic Coffee Mug',
  category: 'Kitchen',
  description: 'A 350 ml glazed mug.',
  priceCents: 1250,
  emoji: '☕',
};

export const lamp: Product = {
  id: 5,
  title: 'Desk Lamp',
  category: 'Home',
  description: 'A dimmable LED lamp.',
  priceCents: 3499,
  emoji: '💡',
};

export const products: Product[] = [backpack, mug, lamp];
