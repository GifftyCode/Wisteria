import { HttpError } from "../../http/errors.js";

export const maxCvBytes = 5 * 1024 * 1024;

const kinds = {
  pdf: { type: "application/pdf", signature: Buffer.from("%PDF-") },
  docx: {
    type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    signature: Buffer.from([0x50, 0x4b, 0x03, 0x04]),
  },
  doc: { type: "application/msword", signature: Buffer.from([0xd0, 0xcf, 0x11, 0xe0]) },
};

const invalid = (message: string) => new HttpError(400, "Please check the highlighted fields", { cv: [message] });

/**
 * Accepts a CV only when its extension and first bytes agree. The type the browser
 * claims is ignored. This is not a virus scan.
 */
export function inspectCv(file: { originalname: string; buffer: Buffer } | undefined) {
  if (!file || file.buffer.length === 0) throw invalid("Attach your CV");

  const extension = /\.(pdf|docx|doc)$/i.exec(file.originalname)?.[1]?.toLowerCase() as keyof typeof kinds | undefined;
  const kind = extension ? kinds[extension] : undefined;
  if (!kind || !file.buffer.subarray(0, kind.signature.length).equals(kind.signature)) {
    throw invalid("Upload a PDF or Word document");
  }

  // Shown to recruiters and used as the download name, so control and path characters go.
  const name = file.originalname.replace(/[\u0000-\u001f\u007f/\\]/g, "").slice(-120);
  return { extension: extension!, type: kind.type, name, size: file.buffer.length, data: file.buffer };
}
