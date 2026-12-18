// Physical reading order is independent of page coordinates. No coordinates are rewritten.
export const compareReadingOrder = (a, b) => {
  if (a.reading_order != null && b.reading_order != null) {
    return Number(a.reading_order) - Number(b.reading_order) || a.inputIndex - b.inputIndex;
  }
  return Number(a.page) - Number(b.page) || a.top - b.top || a.left - b.left;
};
export const sameFragment = (a, b) => a.page === b.page &&
  (a.fragment_id ?? null) === (b.fragment_id ?? null);
export const sourceIdentity = (line, fallback) => Number(line.source_verse_line ?? fallback);

export const applyFragmentManifest = (lines, facsimile, manifest) => {
  const page = String(facsimile).replace(/\.jpg$/u, '').padStart(3, '0');
  const fragments = (manifest?.fragments ?? []).filter(f => String(f.page).padStart(3, '0') === page);
  if (!fragments.length) return lines;
  const orders = new Set();
  for (const f of fragments) {
    if (typeof f.id !== 'string' || !Number.isFinite(f.order) || orders.has(f.order) ||
      !Array.isArray(f.window) || f.window.length !== 4 || !f.window.every(Number.isFinite) ||
      f.window[0] >= f.window[2] || f.window[1] >= f.window[3]) {
      throw new TypeError('Invalid or duplicate physical fragment definition.');
    }
    orders.add(f.order);
  }
  const result = [];
  for (const [lineIndex, line] of lines.entries()) {
    const words = line.original_words;
    if (!Array.isArray(words) || !words.length) {
      result.push({ ...line, fragment_assignment: 'unresolved_missing_word_boxes' });
      continue;
    }
    const groups = new Map();
    for (const [wordIndex, word] of words.entries()) {
      const hits = fragments.filter(f => word.left >= f.window[0] && word.top >= f.window[1] &&
        word.left + word.width <= f.window[2] && word.top + word.height <= f.window[3]);
      const f = hits.length === 1 ? hits[0] : null;
      const key = f?.id ?? (hits.length ? 'ambiguous' : 'unassigned');
      const group = groups.get(key) ?? { f, words: [], assignment: key };
      group.words.push({ ...word, original_line_index: lineIndex, original_word_index: wordIndex });
      groups.set(key, group);
    }
    for (const { f, words: ws, assignment } of groups.values()) {
      ws.sort((a, b) => a.left - b.left);
      const left = Math.min(...ws.map(w => w.left)); const top = Math.min(...ws.map(w => w.top));
      const right = Math.max(...ws.map(w => w.left + w.width));
      const bottom = Math.max(...ws.map(w => w.top + w.height));
      result.push({ ...line, left, top, width: right - left, height: bottom - top,
        anchor_left: ws[0].left, anchor_center_y: ws[0].top + ws[0].height / 2,
        centre_x: (left + right) / 2, centre_y: (top + bottom) / 2,
        // A slope fitted to the original cross-column row is not a fragment slope.
        rotation_slope: undefined, text: ws.map(w => w.text).join(' '), original_words: ws,
        original_line: { ...line }, derived_fragment_box: true,
        fragment_assignment: f ? 'assigned' : assignment,
        ...(f ? { fragment_id: f.id, column_id: f.column_id ?? f.id,
          baseline_group: f.baseline_group ?? f.id, fragment_order: f.order } : {}),
      });
    }
  }
  result.sort((a, b) => (a.fragment_order ?? Infinity) - (b.fragment_order ?? Infinity) ||
    a.top - b.top || a.left - b.left);
  return result.map((line, index) => ({ ...line, reading_order: index + 1 }));
};
