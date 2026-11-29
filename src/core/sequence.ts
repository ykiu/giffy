import type { Order } from './settings.ts';

/** The items in playback order. The items themselves are not copied. */
export function orderFrames<T>(items: readonly T[], order: Order): T[] {
  switch (order) {
    case 'forward':
      return [...items];
    case 'reverse':
      return [...items].reverse();
    case 'pingpong':
      // The turning points are not repeated, so the loop has no stutter.
      return [...items, ...items.slice(1, -1).reverse()];
  }
}
