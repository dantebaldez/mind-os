import { createWorker } from "tesseract.js";

export async function extractTextFromScannedPdf(
  file: File,
  onPageProgress?: (completedPages: number, totalPages: number) => void,
): Promise<string> {
  const pdfjs = await import("pdfjs-dist");

  pdfjs.GlobalWorkerOptions.workerSrc =
    `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.mjs`;

  const loadingTask = pdfjs.getDocument({
    data: new Uint8Array(await file.arrayBuffer()),
  });

  let ocrWorker: Awaited<ReturnType<typeof createWorker>> | null = null;

  try {
    const pdf = await loadingTask.promise;
    ocrWorker = await createWorker("por");

    const pagesText: string[] = [];

    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
      const page = await pdf.getPage(pageNumber);
      const viewport = page.getViewport({ scale: 1.75 });

      const canvas = document.createElement("canvas");
      const context = canvas.getContext("2d");

      if (!context) {
        throw new Error("Não foi possível preparar o OCR no navegador.");
      }

      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);

      await page.render({
        canvas,
        canvasContext: context,
        viewport,
      }).promise;

      const result = await ocrWorker.recognize(canvas);
      pagesText.push(result.data.text);

      page.cleanup();
      canvas.width = 0;
      canvas.height = 0;

      onPageProgress?.(pageNumber, pdf.numPages);
    }

    return pagesText.join("\n").trim();
  } finally {
    if (ocrWorker) {
      await ocrWorker.terminate();
    }

    await loadingTask.destroy();
  }
}