import 'react-native-url-polyfill/auto';
import { createClient } from '@supabase/supabase-js';
import * as SecureStore from 'expo-secure-store';
import type { Database } from './database.types';

// SecureStore has a ~2 KB value limit per key. JWTs easily exceed that, so we
// chunk large values across multiple SecureStore keys and re-assemble on read.
const CHUNK_SIZE = 1800; // bytes, safely under the 2 048 limit

const ChunkedSecureStore = {
  async getItem(key: string): Promise<string | null> {
    // Try reading a chunked value first (look for key_0 header)
    const first = await SecureStore.getItemAsync(`${key}_0`);
    if (first === null) {
      // Fall back to un-chunked key (migration / small values)
      return SecureStore.getItemAsync(key);
    }
    const count = parseInt(first, 10);
    if (Number.isNaN(count)) {
      // first chunk is not a count — treat as the value itself
      return first;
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
    // Remove any previous chunked value
    await this.removeItem(key);

    if (value.length <= CHUNK_SIZE) {
      await SecureStore.setItemAsync(key, value);
      return;
    }

    const chunks: string[] = [];
    for (let i = 0; i < value.length; i += CHUNK_SIZE) {
      chunks.push(value.slice(i, i + CHUNK_SIZE));
    }
    // Store count in _0, chunks in _chunk_0 … _chunk_N
    await SecureStore.setItemAsync(`${key}_0`, String(chunks.length));
    await Promise.all(
      chunks.map((chunk, i) => SecureStore.setItemAsync(`${key}_chunk_${i}`, chunk)),
    );
  },

  async removeItem(key: string): Promise<void> {
    // Clean up both un-chunked and chunked keys
    await SecureStore.deleteItemAsync(key);
    const countStr = await SecureStore.getItemAsync(`${key}_0`);
    await SecureStore.deleteItemAsync(`${key}_0`);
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

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'Missing EXPO_PUBLIC_SUPABASE_URL or EXPO_PUBLIC_SUPABASE_ANON_KEY in environment',
  );
}

export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: ChunkedSecureStore,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});
