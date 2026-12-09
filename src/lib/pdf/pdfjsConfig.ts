import { GlobalWorkerOptions } from "pdfjs-dist";

let isConfigured = false;

export function ensurePdfJsWorker(): void {
  if (isConfigured) return;
  GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
  isConfigured = true;
}
