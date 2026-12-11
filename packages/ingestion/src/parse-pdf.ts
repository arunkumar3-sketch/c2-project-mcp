import { readFile } from "node:fs/promises";
import pdfParse from "pdf-parse";
import { parseMarkdownFile } from "./parse-markdown.js";
import type { ParsedMarkdownDocument } from "./parse-markdown.js";

/**
 * PDFs used in production should include extractable metadata.
 * For PDFs without YAML front matter, convert to MD upstream or extend this parser.
 */
export async function parsePdfFile(
  filePath: string,
): Promise<ParsedMarkdownDocument> {
  const buf = await readFile(filePath);
  const parsed = await pdfParse(buf);
  const wrapped = `---\ntitle: ${JSON.stringify(basenameTitle(filePath))}\ndoc_id: ${JSON.stringify(docIdFromPath(filePath))}\nteam: all\ndate: 1970-01-01\nversion: "1.0"\nstatus: current\n---\n\n${parsed.text}`;
  return parseMarkdownFile(wrapped);
}

function basenameTitle(filePath: string): string {
  const base = filePath.split(/[/\\]/).pop() ?? "document";
  return base.replace(/\.[^.]+$/, "");
}

function docIdFromPath(filePath: string): string {
  return basenameTitle(filePath)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}