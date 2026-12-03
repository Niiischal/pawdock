import * as SecureStore from 'expo-secure-store';

// SecureStore has a ~2 KB value limit per key. JWTs easily exceed that, so we
// chunk large values across multiple keys and re-assemble on read.
export const CHUNK_SIZE = 1800; // bytes, safely under the 2 048 limit

export const ChunkedSecureStore = {
  async getItem(key: string): Promise<string | null> {
    // Read count header first. If absent, fall back to plain un-chunked key.
    const header = await SecureStore.getItemAsync(`${key}_0`);
    if (header === null) {
      return SecureStore.getItemAsync(key);
    }
    const count = parseInt(header, 10);
    if (Number.isNaN(count)) {
      // Header is not a number — treat it as the value itself (shouldn't happen,
      // but guards against stale data written by an older version).
      return header;
    }
    const chunks: string[] = [];
    for (let i = 0; i < count; i++) {
      const chunk = await SecureStore.getItemAsync(`${key}_chunk_${i}`);
      if (chunk === null) return null;
      chunks.push(chunk);
    }
    return chunks.join('');
  },

  async setItem(key: string, value: string): Promise<void> {
    // Always remove any previous value first so leftover chunks are cleaned up.
    await this.removeItem(key);

    if (value.length <= CHUNK_SIZE) {
      await SecureStore.setItemAsync(key, value);
      return;
    }

    const chunks: string[] = [];
    for (let i = 0; i < value.length; i += CHUNK_SIZE) {
      chunks.push(value.slice(i, i + CHUNK_SIZE));
    }
    // Write header (chunk count) then all chunks in parallel.
    await SecureStore.setItemAsync(`${key}_0`, String(chunks.length));
    await Promise.all(
      chunks.map((chunk, i) => SecureStore.setItemAsync(`${key}_chunk_${i}`, chunk)),
    );
  },

  async removeItem(key: string): Promise<void> {
    // Read chunk count BEFORE deleting the header so we know which chunk keys to delete.
    const countStr = await SecureStore.getItemAsync(`${key}_0`);
    await Promise.all([
      SecureStore.deleteItemAsync(key),
      SecureStore.deleteItemAsync(`${key}_0`),
    ]);
    if (countStr) {
      const count = parseInt(countStr, 10);
      if (!Number.isNaN(count)) {
        await Promise.all(
          Array.from({ length: count }, (_, i) =>
            SecureStore.deleteItemAsync(`${key}_chunk_${i}`),
          ),
        );
      }
    }
  },
};
