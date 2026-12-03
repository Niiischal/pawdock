// Jest hoists jest.mock() calls, so the mock factory cannot reference variables
// defined in the test module. We use the `mock` prefix convention to allow it.
const mockStore = new Map<string, string>();

jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn((key: string) => Promise.resolve(mockStore.get(key) ?? null)),
  setItemAsync: jest.fn((key: string, value: string) => {
    mockStore.set(key, value);
    return Promise.resolve();
  }),
  deleteItemAsync: jest.fn((key: string) => {
    mockStore.delete(key);
    return Promise.resolve();
  }),
}));

import { ChunkedSecureStore, CHUNK_SIZE } from '../lib/chunkedSecureStore';

beforeEach(() => mockStore.clear());

// ─── helpers ──────────────────────────────────────────────────────────────────

function makeValue(length: number, char = 'x') {
  return char.repeat(length);
}

function storeKeys() {
  return [...mockStore.keys()].sort();
}

// ─── small values (≤ CHUNK_SIZE) ──────────────────────────────────────────────

describe('small value (≤ CHUNK_SIZE)', () => {
  it('stores under the plain key, no header', async () => {
    await ChunkedSecureStore.setItem('k', 'hello');
    expect(mockStore.get('k')).toBe('hello');
    expect(mockStore.has('k_0')).toBe(false);
  });

  it('round-trips correctly', async () => {
    await ChunkedSecureStore.setItem('k', 'hello');
    expect(await ChunkedSecureStore.getItem('k')).toBe('hello');
  });

  it('returns null for missing key', async () => {
    expect(await ChunkedSecureStore.getItem('missing')).toBeNull();
  });
});

// ─── large values (> CHUNK_SIZE) ──────────────────────────────────────────────

describe('large value (> CHUNK_SIZE)', () => {
  const big = makeValue(CHUNK_SIZE * 3 + 100); // 3 full chunks + 1 partial = 4 chunks

  it('writes a header key and chunk keys, not the plain key', async () => {
    await ChunkedSecureStore.setItem('k', big);
    expect(mockStore.has('k')).toBe(false);
    expect(mockStore.get('k_0')).toBe('4');
    expect(mockStore.has('k_chunk_0')).toBe(true);
    expect(mockStore.has('k_chunk_1')).toBe(true);
    expect(mockStore.has('k_chunk_2')).toBe(true);
    expect(mockStore.has('k_chunk_3')).toBe(true);
    expect(mockStore.has('k_chunk_4')).toBe(false);
  });

  it('round-trips the full value', async () => {
    await ChunkedSecureStore.setItem('k', big);
    expect(await ChunkedSecureStore.getItem('k')).toBe(big);
  });
});

// ─── removeItem ───────────────────────────────────────────────────────────────

describe('removeItem', () => {
  it('removes a plain small value', async () => {
    await ChunkedSecureStore.setItem('k', 'small');
    await ChunkedSecureStore.removeItem('k');
    expect(mockStore.has('k')).toBe(false);
  });

  it('removes header + all chunks for a large value', async () => {
    await ChunkedSecureStore.setItem('k', makeValue(CHUNK_SIZE * 2 + 1));
    await ChunkedSecureStore.removeItem('k');
    expect(storeKeys().filter((k) => k.startsWith('k'))).toHaveLength(0);
  });

  it('is a no-op on a missing key', async () => {
    await expect(ChunkedSecureStore.removeItem('nope')).resolves.toBeUndefined();
  });
});

// ─── shrink: large → small ────────────────────────────────────────────────────

describe('overwrite large value with small value (shrink)', () => {
  it('leaves no leftover chunk keys', async () => {
    await ChunkedSecureStore.setItem('k', makeValue(CHUNK_SIZE * 3));
    expect(mockStore.has('k_chunk_2')).toBe(true); // pre-condition

    await ChunkedSecureStore.setItem('k', 'tiny');

    const leftovers = storeKeys().filter((k) => k.startsWith('k_'));
    expect(leftovers).toHaveLength(0);
    expect(mockStore.get('k')).toBe('tiny');
    expect(await ChunkedSecureStore.getItem('k')).toBe('tiny');
  });
});

// ─── shrink: large → fewer chunks ─────────────────────────────────────────────

describe('overwrite large value with fewer chunks', () => {
  it('deletes the extra chunk keys from the previous write', async () => {
    await ChunkedSecureStore.setItem('k', makeValue(CHUNK_SIZE * 3)); // 3 chunks
    expect(mockStore.get('k_0')).toBe('3');

    await ChunkedSecureStore.setItem('k', makeValue(CHUNK_SIZE * 2)); // 2 chunks
    expect(mockStore.get('k_0')).toBe('2');
    expect(mockStore.has('k_chunk_0')).toBe(true);
    expect(mockStore.has('k_chunk_1')).toBe(true);
    expect(mockStore.has('k_chunk_2')).toBe(false); // old third chunk gone
  });
});

// ─── grow: small → large ──────────────────────────────────────────────────────

describe('overwrite small value with large value (grow)', () => {
  it('removes the plain key and writes chunks', async () => {
    await ChunkedSecureStore.setItem('k', 'small');
    await ChunkedSecureStore.setItem('k', makeValue(CHUNK_SIZE * 2 + 1));

    expect(mockStore.has('k')).toBe(false);
    expect(mockStore.get('k_0')).toBe('3');
    expect(await ChunkedSecureStore.getItem('k')).toBe(makeValue(CHUNK_SIZE * 2 + 1));
  });
});
