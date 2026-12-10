"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  ShieldAlert,
  Unlock,
} from "lucide-react";
import { DownloadCard } from "@/components/shared/DownloadCard";
import { FileDropzone } from "@/components/shared/FileDropzone";
import {
  FileQueueList,
  type QueuedFileItem,
} from "@/components/shared/FileQueueList";
import {
  decryptFileWithPassword,
  encryptFileWithPassword,
  type EncryptedExtension,
} from "@/lib/privacy/fileCrypto";
import type { ProcessedFileResult } from "@/types/tools";

type CryptoMode = "encrypt" | "decrypt";

function evaluatePasswordStrength(password: string): {
  label: string;
  colorClass: string;
} {
  if (!password) {
    return { label: "Required", colorClass: "text-slate-400 dark:text-slate-500" };
  }
  let score = 0;
  if (password.length >= 8) score += 1;
  if (password.length >= 12) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;

  if (score <= 2) {
    return { label: "Weak", colorClass: "text-rose-600 dark:text-rose-400" };
  }
  if (score === 3 || score === 4) {
    return { label: "Good", colorClass: "text-amber-600 dark:text-amber-400" };
  }
  return { label: "Strong", colorClass: "text-emerald-600 dark:text-emerald-400" };
}

export function EncryptFileTool() {
  const [mode, setMode] = useState<CryptoMode>("encrypt");
  const [selected, setSelected] = useState<QueuedFileItem | null>(null);
  const [password, setPassword] = useState<string>("");
  const [confirmPassword, setConfirmPassword] = useState<string>("");
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [extension, setExtension] = useState<EncryptedExtension>("vault");
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<ProcessedFileResult[]>([]);

  const resultsRef = useRef<ProcessedFileResult[]>([]);

  const revokeResults = useCallback((items: ProcessedFileResult[]) => {
    for (const item of items) {
      if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
    }
  }, []);

  useEffect(() => {
    resultsRef.current = results;
  }, [results]);

  useEffect(() => {
    return () => {
      revokeResults(resultsRef.current);
    };
  }, [revokeResults]);

  const handleModeChange = (nextMode: CryptoMode) => {
    setMode(nextMode);
    setSelected(null);
    setPassword("");
    setConfirmPassword("");
    setError(null);
    setResults((prev) => {
      revokeResults(prev);
      return [];
    });
  };

  const handleFilesSelected = useCallback(
    (files: File[]) => {
      const file = files[0];
      if (!file) return;
      setError(null);
      setResults((prev) => {
        revokeResults(prev);
        return [];
      });
      setSelected({
        id: crypto.randomUUID(),
        file,
        meta: file.type || "Binary file",
      });
    },
    [revokeResults]
  );

  const handleReset = useCallback(() => {
    setSelected(null);
    setPassword("");
    setConfirmPassword("");
    setError(null);
    setResults((prev) => {
      revokeResults(prev);
      return [];
    });
  }, [revokeResults]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;

    if (!password) {
      setError("Please enter a password.");
      return;
    }

    if (mode === "encrypt" && password !== confirmPassword) {
      setError("Passwords do not match. Verify both fields before encrypting.");
      return;
    }

    setIsProcessing(true);
    setError(null);
    setResults((prev) => {
      revokeResults(prev);
      return [];
    });

    try {
      const output =
        mode === "encrypt"
          ? await encryptFileWithPassword(selected.file, password, extension)
          : await decryptFileWithPassword(selected.file, password);
      setResults([output]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : `Failed to ${mode === "encrypt" ? "encrypt" : "decrypt"} file.`
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const strength = evaluatePasswordStrength(password);

  return (
    <div className="space-y-6">
      <div
        role="tablist"
        aria-label="Encryption mode"
        className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-slate-800 dark:bg-slate-950"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mode === "encrypt"}
          onClick={() => handleModeChange("encrypt")}
          className={`inline-flex cursor-pointer items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
            mode === "encrypt"
              ? "bg-slate-900 text-white dark:bg-sky-500 dark:text-slate-950"
              : "text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
          }`}
        >
          <Lock className="h-3.5 w-3.5" aria-hidden="true" />
          Encrypt File
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === "decrypt"}
          onClick={() => handleModeChange("decrypt")}
          className={`inline-flex cursor-pointer items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
            mode === "decrypt"
              ? "bg-slate-900 text-white dark:bg-sky-500 dark:text-slate-950"
              : "text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
          }`}
        >
          <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
          Decrypt File
        </button>
      </div>

      <FileDropzone
        accept={mode === "encrypt" ? "*/*" : ".vault,.enc,application/octet-stream"}
        acceptedExtensions={mode === "encrypt" ? [] : ["vault", "enc"]}
        multiple={false}
        title={
          mode === "encrypt"
            ? "Drop any file to encrypt with AES-256-GCM"
            : "Drop a .vault or .enc file to decrypt"
        }
        subtitle={
          mode === "encrypt"
            ? "Supports PDFs, photos, documents, ZIPs • Encrypted filename & payload"
            : "Restores original filename and verifies integrity tag locally"
        }
        disabled={isProcessing}
        onFilesSelected={handleFilesSelected}
      />

      {selected ? (
        <>
          <FileQueueList
            items={[selected]}
            showPreview={mode === "encrypt"}
            onRemove={handleReset}
            onClearAll={handleReset}
          />

          <form
            onSubmit={handleSubmit}
            className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-950/60"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label
                    htmlFor="crypto-password"
                    className="text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Password
                  </label>
                  {mode === "encrypt" ? (
                    <span className={`text-[11px] font-semibold ${strength.colorClass}`}>
                      Strength: {strength.label}
                    </span>
                  ) : null}
                </div>
                <div className="relative">
                  <input
                    id="crypto-password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={
                      mode === "encrypt"
                        ? "Enter a strong passphrase"
                        : "Enter decryption password"
                    }
                    autoComplete="off"
                    disabled={isProcessing}
                    className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-10 pl-3.5 text-sm text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer rounded p-1 text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              {mode === "encrypt" ? (
                <div>
                  <label
                    htmlFor="crypto-confirm-password"
                    className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Confirm Password
                  </label>
                  <input
                    id="crypto-confirm-password"
                    type={showPassword ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter passphrase"
                    autoComplete="off"
                    disabled={isProcessing}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                </div>
              ) : (
                <div className="flex items-end">
                  <p className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
                    Uses PBKDF2 (SHA-256) + AES-256-GCM tag verification to
                    detect wrong passwords or corrupted data.
                  </p>
                </div>
              )}
            </div>

            {mode === "encrypt" ? (
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">
                    Package extension:
                  </span>
                  {(["vault", "enc"] as const).map((ext) => (
                    <button
                      key={ext}
                      type="button"
                      onClick={() => setExtension(ext)}
                      className={`cursor-pointer rounded-lg border px-2.5 py-1 font-mono text-xs font-semibold transition-colors ${
                        extension === ext
                          ? "border-slate-900 bg-slate-900 text-white dark:border-sky-500 dark:bg-sky-500 dark:text-slate-950"
                          : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                      }`}
                    >
                      .{ext}
                    </button>
                  ))}
                </div>

                <p className="inline-flex items-center gap-1.5 text-xs text-amber-700 dark:text-amber-300">
                  <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  Zero password recovery — save your passphrase safely.
                </p>
              </div>
            ) : null}

            <div className="flex justify-end pt-1">
              <button
                type="submit"
                disabled={isProcessing}
                className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
              >
                {isProcessing ? (
                  <>
                    <Loader2
                      className="h-4 w-4 animate-spin"
                      aria-hidden="true"
                    />
                    {mode === "encrypt"
                      ? "Deriving Key & Encrypting..."
                      : "Deriving Key & Decrypting..."}
                  </>
                ) : mode === "encrypt" ? (
                  <>
                    <KeyRound className="h-4 w-4" aria-hidden="true" />
                    Encrypt with AES-256
                  </>
                ) : (
                  <>
                    <Unlock className="h-4 w-4" aria-hidden="true" />
                    Decrypt & Restore File
                  </>
                )}
              </button>
            </div>
          </form>
        </>
      ) : null}

      {error ? (
        <p
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300"
        >
          {error}
        </p>
      ) : null}

      <DownloadCard
        results={results}
        summaryTitle={
          mode === "encrypt"
            ? "Encrypted file package ready"
            : "Decrypted file restored"
        }
        onReset={handleReset}
      />
    </div>
  );
}
