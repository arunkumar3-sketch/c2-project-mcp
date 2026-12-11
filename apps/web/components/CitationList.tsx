import type { Citation } from "@/lib/api";

export function CitationList({ citations }: { citations: Citation[] }) {
  if (citations.length === 0) {
    return null;
  }
  return (
    <ul className="citations">
      {citations.map((c) => (
        <li key={`${c.doc_id}-${c.section}-${c.version}`}>
          <span className="citation-title">{c.title}</span>
          <span className="citation-meta">
            {c.section} · v{c.version}
          </span>
        </li>
      ))}
    </ul>
  );
}