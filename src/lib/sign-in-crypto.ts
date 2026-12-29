// src/lib/sign-in-crypto.ts
// Gives the Supabase library the phone's own secure random numbers and SHA-256. Import it before the library is used.
// React Native has neither. Without them the library only warns, and then protects the sign-in with guessable numbers and no hash.
import { CryptoDigestAlgorithm, digest, getRandomValues } from 'expo-crypto';

const known = globalThis.crypto as Crypto | undefined;

if (!known?.subtle) {
  const crypto = {
    getRandomValues,
    subtle: {
      digest(algorithm: string, data: BufferSource) {
        if (algorithm !== CryptoDigestAlgorithm.SHA256) throw new Error(`${algorithm} is not provided on the phone.`);
        return digest(CryptoDigestAlgorithm.SHA256, data);
      },
    },
  };
  Object.defineProperty(globalThis, 'crypto', { value: crypto, configurable: true });
}
