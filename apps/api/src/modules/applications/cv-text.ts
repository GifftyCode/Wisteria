import mammoth from "mammoth";
import { extractText, getDocumentProxy } from "unpdf";

const maxCharacters = 30_000;
const maxUnpackedBytes = 20 * 1024 * 1024;

/** The size a zip archive says it will unpack to, read from its central directory. */
function unpackedSize(zip: Buffer) {
  let total = 0;
  const entry = Buffer.from([0x50, 0x4b, 0x01, 0x02]);
  for (let at = zip.indexOf(entry); at !== -1 && at + 28 <= zip.length; at = zip.indexOf(entry, at + 4)) {
    total += zip.readUInt32LE(at + 24);
  }
  return total;
}

async function read(data: Buffer, type: string) {
  if (type === "application/pdf") {
    const pdf = await getDocumentProxy(new Uint8Array(data), { verbosity: 0 });
    const { text } = await extractText(pdf, { mergePages: false });
    return text.join("\n\n");
  }
  // A small file that unpacks to something enormous would exhaust the server's memory.
  if (type.includes("wordprocessingml") && unpackedSize(data) <= maxUnpackedBytes) {
    return (await mammoth.extractRawText({ buffer: data })).value;
  }
  return "";
}

/** The words in a CV, or null if they cannot be read (old .doc files, scans, damaged files). */
export async function cvText(data: Buffer, type: string) {
  try {
    const text = (await read(data, type)).trim();
    return text ? text.slice(0, maxCharacters) : null;
  } catch {
    return null;
  }
}
