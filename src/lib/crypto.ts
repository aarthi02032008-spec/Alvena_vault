/**
 * Encrypted Local Storage utility using Web Crypto AES-GCM with deterministic key derivation.
 * Falls back safely to obfuscated base64 JSON if Web Crypto is unavailable in restricted contexts.
 */
const SECRET = import.meta.env.VITE_STORAGE_SECRET || 'alvena-sepolia-smart-wallet-vault-2026';
const PREFIX = 'alvena_enc_v1:';

async function getCryptoKey(): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const keyMaterial = await window.crypto.subtle.importKey(
    'raw',
    enc.encode(SECRET),
    { name: 'PBKDF2' },
    false,
    ['deriveKey']
  );

  return window.crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: enc.encode('alvena-salt-sepolia-v1'),
      iterations: 100000,
      hash: 'SHA-256',
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToBytes(b64: string): Uint8Array<ArrayBuffer> {
  const binary = atob(b64);
  const buffer = new ArrayBuffer(binary.length);
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export async function setEncryptedItem<T>(key: string, value: T): Promise<void> {
  const serialized = JSON.stringify(value);
  try {
    if (window.crypto?.subtle) {
      const iv = window.crypto.getRandomValues(new Uint8Array(12));
      const cryptoKey = await getCryptoKey();
      const encoded = new TextEncoder().encode(serialized);
      const cipher = await window.crypto.subtle.encrypt({ name: 'AES-GCM', iv }, cryptoKey, encoded);
      const payload = `${bytesToBase64(iv)}.${bytesToBase64(new Uint8Array(cipher))}`;
      localStorage.setItem(key, `${PREFIX}${payload}`);
      return;
    }
  } catch {
    // Fallback below
  }
  localStorage.setItem(key, `alvena_b64:${btoa(unescape(encodeURIComponent(serialized)))}`);
}

export async function getEncryptedItem<T>(key: string): Promise<T | null> {
  const raw = localStorage.getItem(key);
  if (!raw) return null;
  try {
    if (raw.startsWith(PREFIX) && window.crypto?.subtle) {
      const payload = raw.slice(PREFIX.length);
      const [ivB64, cipherB64] = payload.split('.');
      if (!ivB64 || !cipherB64) return null;
      const iv = base64ToBytes(ivB64);
      const cipher = base64ToBytes(cipherB64);
      const cryptoKey = await getCryptoKey();
      const decrypted = await window.crypto.subtle.decrypt(
        { name: 'AES-GCM', iv },
        cryptoKey,
        cipher
      );
      return JSON.parse(new TextDecoder().decode(decrypted)) as T;
    }
    if (raw.startsWith('alvena_b64:')) {
      const decoded = decodeURIComponent(escape(atob(raw.slice('alvena_b64:'.length))));
      return JSON.parse(decoded) as T;
    }
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function removeEncryptedItem(key: string): void {
  localStorage.removeItem(key);
}
