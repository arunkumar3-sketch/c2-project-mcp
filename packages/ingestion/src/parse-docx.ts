import { readFile } from "node:fs/promises";
import mammoth from "mammoth";
import { parseMarkdownFile } from "./parse-markdown.js";
import type { ParsedMarkdownDocument } from "./parse-markdown.js";

export async function parseDocxFile(
  filePath: string,
): Promise<ParsedMarkdownDocument> {
  const buf = await readFile(filePath);
  const { value } = await mammoth.extractRawText({ buffer: buf });
  const title = filePath.split(/[/\\]/).pop()?.replace(/\.docx$/i, "") ?? "document";
  const body = value.replace(/\n{3,}/g, "\n\n");
  const wrapped = `---\ntitle: ${JSON.stringify(title)}\ndoc_id: ${JSON.stringify(title.toLowerCase().replace(/\s+/g, "-"))}\nteam: all\ndate: 1970-01-01\nversion: "1.0"\nstatus: current\n---\n\n${body}`;
  return parseMarkdownFile(wrapped);
}