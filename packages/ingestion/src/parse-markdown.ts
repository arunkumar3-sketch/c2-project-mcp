import matter from "gray-matter";
import { slugifyHeading } from "./slug.js";

export interface DocumentFrontMatter {
  title: string;
  doc_id: string;
  team: "hr" | "finance" | "all";
  date: string;
  version: string;
  status: "current" | "superseded";
}

export interface ParsedSection {
  section_slug: string;
  section_title: string;
  level: 2 | 3;
  content: string;
  order_index: number;
  parent_slug?: string;
}

export interface ParsedMarkdownDocument {
  meta: DocumentFrontMatter;
  sections: ParsedSection[];
}

export function parseMarkdownFile(raw: string): ParsedMarkdownDocument {
  const { data, content } = matter(raw);
  const meta = normalizeMeta(data);
  const sections = splitByHeadings(content);
  return { meta, sections };
}

function splitByHeadings(content: string): ParsedSection[] {
  const lines = content.split(/\r?\n/);
  const heads: { level: 2 | 3; title: string; lineIdx: number }[] = [];

  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(/^(#{2,3})\s+(.+)$/);
    if (m) {
      const level = m[1].length;
      if (level === 2 || level === 3) {
        heads.push({ level, title: m[2].trim(), lineIdx: i });
      }
    }
  }

  const sections: ParsedSection[] = [];
  let order = 0;
  let lastH2Slug: string | undefined;

  for (let h = 0; h < heads.length; h++) {
    const head = heads[h];
    const start = head.lineIdx + 1;
    const end = h + 1 < heads.length ? heads[h + 1].lineIdx : lines.length;
    const body = lines.slice(start, end).join("\n").trim();
    if (!body) {
      continue;
    }

    const slug = slugifyHeading(head.title);
    if (head.level === 2) {
      lastH2Slug = slug;
    }

    sections.push({
      section_slug: slug,
      section_title: head.title,
      level: head.level,
      content: body,
      order_index: order++,
      parent_slug: head.level === 3 ? lastH2Slug : undefined,
    });
  }

  return sections;
}

function normalizeVersion(value: unknown): string {
  if (typeof value === "number") {
    return Number.isInteger(value) ? `${value}.0` : String(value);
  }
  return String(value ?? "1.0");
}

function normalizeDocDate(value: unknown): string {
  if (value instanceof Date) {
    const y = value.getFullYear();
    const m = String(value.getMonth() + 1).padStart(2, "0");
    const d = String(value.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }
  const s = String(value ?? "").trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    return s;
  }
  throw new Error(`Invalid date in front matter: ${s}`);
}

function normalizeMeta(data: Record<string, unknown>): DocumentFrontMatter {
  const title = String(data.title ?? "");
  const doc_id = String(data.doc_id ?? "");
  const team = String(data.team ?? "") as DocumentFrontMatter["team"];
  const date = normalizeDocDate(data.date);
  const version = normalizeVersion(data.version);
  const statusRaw = data.status ? String(data.status).toLowerCase() : "";

  if (!title || !doc_id || !team || !date) {
    throw new Error("Missing required front matter: title, doc_id, team, date");
  }
  if (!["hr", "finance", "all"].includes(team)) {
    throw new Error(`Invalid team in front matter: ${team}`);
  }

  const status: DocumentFrontMatter["status"] = statusRaw.includes("superseded")
    ? "superseded"
    : "current";

  return { title, doc_id, team, date, version, status };
}