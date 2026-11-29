import { describe, expect, it } from 'vitest';
import { orderFrames } from './sequence.ts';

describe('orderFrames', () => {
  it.each([
    ['forward', [1, 2, 3], [1, 2, 3]],
    ['reverse', [1, 2, 3], [3, 2, 1]],
    ['pingpong', [1, 2, 3], [1, 2, 3, 2]],
    ['pingpong', [1, 2, 3, 4], [1, 2, 3, 4, 3, 2]],
    ['pingpong', [1, 2], [1, 2]],
    ['pingpong', [1], [1]],
    ['forward', [], []],
    ['pingpong', [], []],
  ] as const)('%s of %j is %j', (order, items, expected) => {
    expect(orderFrames(items, order)).toEqual(expected);
  });

  it('does not mutate its input', () => {
    const items = [1, 2, 3];
    orderFrames(items, 'reverse');
    expect(items).toEqual([1, 2, 3]);
  });
});
