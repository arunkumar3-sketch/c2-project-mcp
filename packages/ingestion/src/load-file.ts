import { readFile } from "node:fs/promises";
import { extname } from "node:path";
import { parseMarkdownFile } from "./parse-markdown.js";
import type { ParsedMarkdownDocument } from "./parse-markdown.js";

export async function loadDocumentFile(
  filePath: string,
): Promise<ParsedMarkdownDocument> {
  const ext = extname(filePath).toLowerCase();
  if (ext === ".md" || ext === ".markdown") {
    const raw = await readFile(filePath, "utf8");
    return parseMarkdownFile(raw);
  }
  if (ext === ".pdf") {
    const { parsePdfFile } = await import("./parse-pdf.js");
    return parsePdfFile(filePath);
  }
  if (ext === ".docx") {
    const { parseDocxFile } = await import("./parse-docx.js");
    return parseDocxFile(filePath);
  }
  throw new Error(`Unsupported file type: ${ext}`);
}