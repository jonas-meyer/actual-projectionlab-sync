import { fakeBrowser } from '@webext-core/fake-browser';
import { beforeEach, describe, expect, it } from 'vitest';
import { store } from './storage';

describe('storage', () => {
  beforeEach(() => {
    fakeBrowser.reset();
  });

  it('reads settings as empty before anything is saved', async () => {
    expect(await store.settings.getValue()).toEqual({});
  });

  it('reads the mapping as empty before anything is saved', async () => {
    expect(await store.mapping.getValue()).toEqual({});
  });
});
