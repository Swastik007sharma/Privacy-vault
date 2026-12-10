import type { ProcessedFileResult } from "@/types/tools";

const VAULT_MAGIC = new Uint8Array([
  0x4c, 0x56, 0x56, 0x41, 0x55, 0x4c, 0x54, 0x31,
]); // "LVVAULT1"
const PBKDF2_ITERATIONS = 310_000;
const SALT_BYTES = 16;
const IV_BYTES = 12;
const HEADER_BYTES = VAULT_MAGIC.length + 4 + SALT_BYTES + IV_BYTES; // 40 bytes

export type EncryptedExtension = "vault" | "enc";

interface EncryptedFileMetadata {
  name: string;
  mimeType: string;
}

const TEXT_ENCODER = new TextEncoder();
const TEXT_DECODER = new TextDecoder("utf-8", { fatal: true });

function assertWebCryptoAvailable(): SubtleCrypto {
  if (
    typeof window === "undefined" ||
    !window.crypto ||
    !window.crypto.subtle
  ) {
    throw new Error(
      "Web Crypto API (crypto.subtle) is unavailable. Open this app over HTTPS or localhost."
    );
  }
  return window.crypto.subtle;
}

function writeUint32BE(target: Uint8Array, offset: number, value: number): void {
  target[offset] = (value >>> 24) & 0xff;
  target[offset + 1] = (value >>> 16) & 0xff;
  target[offset + 2] = (value >>> 8) & 0xff;
  target[offset + 3] = value & 0xff;
}

function readUint32BE(bytes: Uint8Array, offset: number): number {
  return (
    ((bytes[offset] << 24) |
      (bytes[offset + 1] << 16) |
      (bytes[offset + 2] << 8) |
      bytes[offset + 3]) >>>
    0
  );
}

async function deriveAes256GcmKey(
  subtle: SubtleCrypto,
  password: string,
  salt: Uint8Array<ArrayBuffer>,
  iterations: number,
  usage: KeyUsage[]
): Promise<CryptoKey> {
  const passwordBytes = TEXT_ENCODER.encode(password);
  const keyMaterial = await subtle.importKey(
    "raw",
    passwordBytes,
    "PBKDF2",
    false,
    ["deriveKey"]
  );

  return subtle.deriveKey(
    {
      name: "PBKDF2",
      salt,
      iterations,
      hash: "SHA-256",
    },
    keyMaterial,
    {
      name: "AES-GCM",
      length: 256,
    },
    false,
    usage
  );
}

export function isEncryptedVaultPackage(bytes: Uint8Array): boolean {
  if (bytes.byteLength <= HEADER_BYTES) return false;
  for (let i = 0; i < VAULT_MAGIC.length; i += 1) {
    if (bytes[i] !== VAULT_MAGIC[i]) return false;
  }
  return true;
}

/**
 * Encrypts any file locally using PBKDF2 (SHA-256, 310,000 iterations) + AES-256-GCM.
 * Original filename & MIME type are stored encrypted inside the authenticated payload.
 */
export async function encryptFileWithPassword(
  file: File,
  password: string,
  extension: EncryptedExtension = "vault"
): Promise<ProcessedFileResult> {
  if (!password) {
    throw new Error("Enter a strong password to encrypt this file.");
  }

  const subtle = assertWebCryptoAvailable();
  const salt = new Uint8Array(SALT_BYTES);
  const iv = new Uint8Array(IV_BYTES);
  window.crypto.getRandomValues(salt);
  window.crypto.getRandomValues(iv);

  const metaJson = TEXT_ENCODER.encode(
    JSON.stringify({
      name: file.name,
      mimeType: file.type || "application/octet-stream",
    } satisfies EncryptedFileMetadata)
  );

  const fileBytes = new Uint8Array(await file.arrayBuffer());
  const plaintext = new Uint8Array(4 + metaJson.byteLength + fileBytes.byteLength);
  writeUint32BE(plaintext, 0, metaJson.byteLength);
  plaintext.set(metaJson, 4);
  plaintext.set(fileBytes, 4 + metaJson.byteLength);

  const header = new Uint8Array(HEADER_BYTES);
  header.set(VAULT_MAGIC, 0);
  writeUint32BE(header, VAULT_MAGIC.length, PBKDF2_ITERATIONS);
  header.set(salt, VAULT_MAGIC.length + 4);
  header.set(iv, VAULT_MAGIC.length + 4 + SALT_BYTES);

  const key = await deriveAes256GcmKey(
    subtle,
    password,
    salt,
    PBKDF2_ITERATIONS,
    ["encrypt"]
  );

  const ciphertextBuffer = await subtle.encrypt(
    {
      name: "AES-GCM",
      iv,
      additionalData: header,
    },
    key,
    plaintext
  );

  const ciphertext = new Uint8Array(ciphertextBuffer);
  const packageBytes = new Uint8Array(
    header.byteLength + ciphertext.byteLength
  );
  packageBytes.set(header, 0);
  packageBytes.set(ciphertext, header.byteLength);

  const blob = new Blob([packageBytes.buffer], {
    type: "application/octet-stream",
  });

  return {
    id: crypto.randomUUID(),
    fileName: `${file.name}.${extension}`,
    mimeType: "application/octet-stream",
    sizeBytes: blob.size,
    originalSizeBytes: file.size,
    blob,
  };
}

/**
 * Decrypts a `.vault` / `.enc` package created by `encryptFileWithPassword`, verifying
 * the PBKDF2 key and AES-256-GCM authentication tag before restoring the original file.
 */
export async function decryptFileWithPassword(
  file: File,
  password: string
): Promise<ProcessedFileResult> {
  if (!password) {
    throw new Error("Enter the password used to encrypt this file.");
  }

  const subtle = assertWebCryptoAvailable();
  const packageBytes = new Uint8Array(await file.arrayBuffer());

  if (!isEncryptedVaultPackage(packageBytes)) {
    throw new Error(
      "Unrecognized encrypted file format. Select a .vault or .enc file encrypted with LocalVault."
    );
  }

  const header = packageBytes.slice(0, HEADER_BYTES);
  const iterations = readUint32BE(header, VAULT_MAGIC.length);
  if (iterations < 100_000 || iterations > 5_000_000) {
    throw new Error("Encrypted package header has invalid key-derivation parameters.");
  }

  const saltStart = VAULT_MAGIC.length + 4;
  const ivStart = saltStart + SALT_BYTES;
  const salt = header.slice(saltStart, ivStart);
  const iv = header.slice(ivStart, HEADER_BYTES);
  const ciphertext = packageBytes.slice(HEADER_BYTES);

  const key = await deriveAes256GcmKey(subtle, password, salt, iterations, [
    "decrypt",
  ]);

  let decryptedBuffer: ArrayBuffer;
  try {
    decryptedBuffer = await subtle.decrypt(
      {
        name: "AES-GCM",
        iv,
        additionalData: header,
      },
      key,
      ciphertext
    );
  } catch {
    throw new Error(
      "Incorrect password or the encrypted file was corrupted/tampered with."
    );
  }

  const decrypted = new Uint8Array(decryptedBuffer);
  if (decrypted.byteLength < 4) {
    throw new Error("Decrypted payload is malformed.");
  }

  const metaLen = readUint32BE(decrypted, 0);
  if (metaLen === 0 || 4 + metaLen > decrypted.byteLength) {
    throw new Error("Decrypted file metadata header is invalid.");
  }

  const metaBytes = decrypted.subarray(4, 4 + metaLen);
  const parsedMeta = JSON.parse(
    TEXT_DECODER.decode(metaBytes)
  ) as Partial<EncryptedFileMetadata>;

  const restoredName =
    typeof parsedMeta.name === "string" && parsedMeta.name.trim()
      ? parsedMeta.name.trim()
      : file.name.replace(/\.(vault|enc)$/i, "") || "decrypted-file";
  const restoredMime =
    typeof parsedMeta.mimeType === "string" && parsedMeta.mimeType.trim()
      ? parsedMeta.mimeType.trim()
      : "application/octet-stream";

  const payload = decrypted.slice(4 + metaLen);
  const blob = new Blob([payload.buffer], { type: restoredMime });

  return {
    id: crypto.randomUUID(),
    fileName: restoredName,
    mimeType: restoredMime,
    sizeBytes: blob.size,
    originalSizeBytes: file.size,
    blob,
    previewUrl: restoredMime.startsWith("image/")
      ? URL.createObjectURL(blob)
      : undefined,
  };
}
