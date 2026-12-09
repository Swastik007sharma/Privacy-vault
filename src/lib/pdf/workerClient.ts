import type {
  PdfWorkerRequest,
  PdfWorkerResponse,
} from "@/workers/pdf.worker";

type WorkerRequestPayload =
  | Omit<Extract<PdfWorkerRequest, { type: "merge" }>, "id">
  | Omit<Extract<PdfWorkerRequest, { type: "merge-pages" }>, "id">
  | Omit<Extract<PdfWorkerRequest, { type: "split-extract" }>, "id">
  | Omit<Extract<PdfWorkerRequest, { type: "split-all" }>, "id">
  | Omit<Extract<PdfWorkerRequest, { type: "image-to-pdf" }>, "id">
  | Omit<Extract<PdfWorkerRequest, { type: "organize" }>, "id">;

export function runPdfWorkerTask(
  payload: WorkerRequestPayload,
  transferables: Transferable[]
): Promise<ArrayBuffer[]> {
  if (typeof Worker === "undefined") {
    return Promise.reject(
      new Error("Web Workers are not supported in this browser.")
    );
  }

  return new Promise<ArrayBuffer[]>((resolve, reject) => {
    const worker = new Worker(
      new URL("../../workers/pdf.worker.ts", import.meta.url),
      { type: "module" }
    );
    const id = crypto.randomUUID();

    const cleanup = () => {
      worker.terminate();
    };

    worker.onmessage = (event: MessageEvent<PdfWorkerResponse>) => {
      const data = event.data;
      if (data.id !== id) return;
      cleanup();
      if (data.ok) {
        resolve(data.outputs);
      } else {
        reject(new Error(data.error));
      }
    };

    worker.onerror = (event) => {
      cleanup();
      reject(new Error(event.message || "PDF worker execution failed."));
    };

    const message: PdfWorkerRequest = { ...payload, id } as PdfWorkerRequest;
    worker.postMessage(message, transferables);
  });
}
