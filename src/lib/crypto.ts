/**
 * Web Crypto API Utility for AES-GCM Encryption.
 * Used for local-first encrypted storage in IndexedDB.
 */

const ALGORITHM = 'AES-GCM';
const KEY_LENGTH = 256;

/**
 * Derives a cryptographic key from a user-provided password.
 */
async function deriveKey(password: string, salt: Uint8Array): Promise<CryptoKey> {
  try {
    const enc = new TextEncoder();
    const keyMaterial = await crypto.subtle.importKey(
      'raw',
      enc.encode(password),
      'PBKDF2',
      false,
      ['deriveKey']
    );

    return await crypto.subtle.deriveKey(
      {
        name: 'PBKDF2',
        salt,
        iterations: 100000,
        hash: 'SHA-256',
      },
      keyMaterial,
      { name: ALGORITHM, length: KEY_LENGTH },
      false,
      ['encrypt', 'decrypt']
    );
  } catch (error) {
    console.error('[Crypto] Key derivation failed:', error);
    throw new Error('Failed to derive cryptographic key');
  }
}

/**
 * Encrypts a JSON object into a base64 string.
 */
export async function encryptData(data: any, password: string): Promise<string> {
  try {
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const key = await deriveKey(password, salt);
    
    const enc = new TextEncoder();
    const encodedData = enc.encode(JSON.stringify(data));
    
    const encrypted = await crypto.subtle.encrypt(
      { name: ALGORITHM, iv },
      key,
      encodedData
    );

    // Combine salt, iv, and encrypted data into a single buffer
    const combined = new Uint8Array(salt.length + iv.length + encrypted.byteLength);
    combined.set(salt, 0);
    combined.set(iv, salt.length);
    combined.set(new Uint8Array(encrypted), salt.length + iv.length);

    // Use a loop to avoid "Maximum call stack size exceeded" with large data
    let binary = '';
    const len = combined.byteLength;
    for (let i = 0; i < len; i++) {
      binary += String.fromCharCode(combined[i]);
    }
    return btoa(binary);
  } catch (error) {
    console.error('[Crypto] Encryption failed:', error);
    if (error instanceof Error) {
      console.error('[Crypto] Error details:', error.message);
    }
    throw new Error('Failed to encrypt data');
  }
}

/**
 * Decrypts a base64 string back into a JSON object.
 */
export async function decryptData(encryptedBase64: string, password: string): Promise<any> {
  try {
    const binaryString = atob(encryptedBase64);
    const len = binaryString.length;
    const combined = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      combined[i] = binaryString.charCodeAt(i);
    }

    if (combined.length < 28) {
      throw new Error('Invalid encrypted data format');
    }

    const salt = combined.slice(0, 16);
    const iv = combined.slice(16, 28);
    const encryptedData = combined.slice(28);

    const key = await deriveKey(password, salt);
    
    const decrypted = await crypto.subtle.decrypt(
      { name: ALGORITHM, iv },
      key,
      encryptedData
    );

    const dec = new TextDecoder();
    return JSON.parse(dec.decode(decrypted));
  } catch (error) {
    console.error('[Crypto] Decryption failed:', error);
    throw new Error('Failed to decrypt data. The master key might be invalid or data is corrupted.');
  }
}
