// Shared catalog defaults; explicit user edits (including empty text) take precedence.
export function paperOverview(paper, annotation = {}) {
  return {
    summary: annotation.summary ?? paper.summary ?? '',
    insights: annotation.insights ?? (paper.insights || []).join('\n'),
    relevance: annotation.usage ?? paper.relevance ?? '',
  };
}
