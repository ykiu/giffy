import { describe, expect, it } from 'vitest';
import { fitSize } from './size.ts';

describe('fitSize', () => {
  it.each([
    [{ width: 1000, height: 500 }, 500, { width: 500, height: 250 }],
    [{ width: 500, height: 1000 }, 500, { width: 250, height: 500 }],
    [{ width: 100, height: 100 }, 500, { width: 100, height: 100 }],
    [{ width: 1000, height: 1 }, 100, { width: 100, height: 1 }],
    [{ width: 3, height: 2 }, 64, { width: 3, height: 2 }],
  ])('fits %j within %i', (source, maxEdge, expected) => {
    expect(fitSize(source, maxEdge)).toEqual(expected);
  });
});
