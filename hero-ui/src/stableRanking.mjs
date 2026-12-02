// Freeze ranking inputs for the current view; saved ratings still update immediately.
export function snapshotRatings(annotations) {
  return Object.fromEntries(Object.entries(annotations).map(([key, value]) => [key, value.rating ?? null]));
}
export function listingPriority(paper, ratings, key) {
  return ratings[key] ?? paper.aiFit ?? 0;
}

// Freeze reading-filter membership for one visit, while changes keep saving live.
export function hasReadingProgress(annotation = {}, highlights = []) {
  const reviewed = annotation.reviewed ?? annotation.status === 'read';
  return Boolean(reviewed || highlights.some(h => !h.archived) ||
    annotation.note?.trim() || annotation.summary?.trim() || annotation.insights?.trim() || annotation.usage?.trim());
}
export function snapshotReadingProgress(papers, annotations, highlights, keyFor) {
  return Object.fromEntries(papers.map(p => [keyFor(p), hasReadingProgress(annotations[keyFor(p)], highlights[p.id])]));
}
