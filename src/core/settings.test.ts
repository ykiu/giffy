import { describe, expect, it } from 'vitest';
import { parseSettings } from './settings.ts';

const valid = { fps: '12', maxEdge: '320', colors: '64', order: 'reverse' };

describe('parseSettings', () => {
  it('parses valid input', () => {
    expect(parseSettings(valid)).toEqual({ fps: 12, maxEdge: 320, colors: 64, order: 'reverse' });
  });

  it.each([
    ['fps', '0', 1],
    ['fps', '999', 30],
    ['maxEdge', '1', 64],
    ['maxEdge', '99999', 1280],
    ['colors', '1', 2],
    ['colors', '1000', 256],
  ] as const)('clamps %s=%s to %i', (field, input, expected) => {
    expect(parseSettings({ ...valid, [field]: input })[field]).toBe(expected);
  });

  it('rounds fractional input', () => {
    expect(parseSettings({ ...valid, fps: '7.6' }).fps).toBe(8);
  });

  it.each(['', '  ', 'abc', 'NaN', 'Infinity'])('falls back to the default for %j', (input) => {
    expect(parseSettings({ ...valid, fps: input }).fps).toBe(10);
  });

  it('falls back to forward order for unknown values', () => {
    expect(parseSettings({ ...valid, order: 'sideways' }).order).toBe('forward');
  });
});
