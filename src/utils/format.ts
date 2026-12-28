const PRICE_FORMAT = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

export function formatPrice(cents: number): string {
  return PRICE_FORMAT.format(cents / 100);
}

export function formatItemCount(count: number): string {
  return count === 1 ? '1 item' : `${count} items`;
}
