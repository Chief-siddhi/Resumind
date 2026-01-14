export interface PdfConversionResult {
  imageUrl: string;
  file: File | null;
  error?: string;
}

export async function convertPdfToImage(
  file: File
): Promise<PdfConversionResult> {
  // 🚨 SSR guard
  if (typeof window === "undefined") {
    return {
      imageUrl: "",
      file: null,
      error: "PDF conversion can only run in browser",
    };
  }

  try {
    // ✅ dynamic imports (CLIENT ONLY)
    const pdfjsLib = await import("pdfjs-dist/build/pdf");
    const pdfWorker = await import(
      "pdfjs-dist/build/pdf.worker?url"
    );

    pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorker.default;

    const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    const page = await pdf.getPage(1);

    const viewport = page.getViewport({ scale: 3 });
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d")!;

    canvas.width = viewport.width;
    canvas.height = viewport.height;

    await page.render({
      canvasContext: context,
      viewport,
    }).promise;

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((b) => (b ? resolve(b) : reject()), "image/png");
    });

    const imageFile = new File(
      [blob],
      file.name.replace(/\.pdf$/i, ".png"),
      { type: "image/png" }
    );

    return {
      imageUrl: URL.createObjectURL(blob),
      file: imageFile,
    };
  } catch (err: any) {
    console.error("PDF → Image failed:", err);
    return {
      imageUrl: "",
      file: null,
      error: err.message ?? "PDF conversion failed",
    };
  }
}
