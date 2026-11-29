import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach, vi } from 'vitest';
import { fakeObjectUrls, installBrowserFakes } from './fakes.ts';

beforeEach(() => {
  installBrowserFakes((name, value) => vi.stubGlobal(name, value));
  const urls = fakeObjectUrls();
  vi.spyOn(URL, 'createObjectURL').mockImplementation((object) => urls.create(object instanceof Blob ? object : new Blob()));
  vi.spyOn(URL, 'revokeObjectURL').mockImplementation(urls.revoke);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});
