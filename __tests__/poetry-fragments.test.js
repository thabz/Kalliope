import { applyFragmentManifest } from '../.agents/skills/pdf-to-kalliope/scripts/poetry-fragments.js';
import { analyzeStanzaGeometry } from '../.agents/skills/pdf-to-kalliope/scripts/analyze-stanza-geometry.js';
import { analyzeIndentationGeometry } from '../.agents/skills/pdf-to-kalliope/scripts/analyze-indentation-geometry.js';

const line = (source, order, fragment, left, top) => ({
  source_verse_line: source, reading_order: order, fragment_id: fragment,
  baseline_group: fragment, page: 1, left, top, width: 100, height: 10,
  text: 'abcdefghi', character_advance: 10,
});
const columns = [line(10, 1, 'a', 100, 100), line(11, 2, 'a', 140, 120),
  line(12, 3, 'b', 500, 10), line(13, 4, 'b', 540, 30)];

test('column transitions retain source identities and require visual stanza review', () => {
  const result = analyzeStanzaGeometry({ lines: columns, observed_boundaries: [11] });
  expect(result.unresolved_seams).toEqual([expect.objectContaining({
    after_verse_line: 11, before_verse_line: 12, observed_boundary: true,
  })]);
  expect(result.suggested_stanza_lengths).toBeNull();
  expect(() => analyzeStanzaGeometry({ lines: [columns[0], columns[0]] })).toThrow(/unique positive/);
});

test('indentation observations follow source lines when physical reading order changes', () => {
  const analyze = (lines, observed) => analyzeIndentationGeometry({ lines,
    observed_indentation: observed, indentation_sections: [1, 1, 1, 1] });
  const expected = analyze(columns, [0, 4, 0, 4]);
  const shuffled = analyze([columns[2], columns[0], columns[3], columns[1]], [0, 0, 4, 4]);
  expect(shuffled.pages).toEqual(expected.pages);
  expect(expected.pages).toHaveLength(2);
});

test('splitting a merged OCR row preserves raw word boxes and flags words outside fragments', () => {
  const words = [{ text: 'Venstre', left: 10, top: 10, width: 30, height: 10 },
    { text: 'Højre', left: 210, top: 10, width: 30, height: 10 },
    { text: 'Ufordelt', left: 400, top: 10, width: 30, height: 10 }];
  const input = [{ left: 10, top: 10, width: 420, height: 10,
    text: 'Venstre Højre Ufordelt', original_words: words }];
  const result = applyFragmentManifest(input, '001.jpg', { fragments: [
    { page: '001', id: 'left', order: 1, window: [0, 0, 100, 100] },
    { page: '001', id: 'right', order: 2, window: [200, 0, 300, 100] },
  ] });
  expect(result.map(item => item.text)).toEqual(['Venstre', 'Højre', 'Ufordelt']);
  expect(result[2].fragment_assignment).toBe('unassigned');
  result.forEach(item => item.original_words.forEach(word => {
    const original = words[word.original_word_index];
    ['left', 'top', 'width', 'height', 'text'].forEach(key => expect(word[key]).toBe(original[key]));
  }));
  expect(input[0].original_words).toEqual(words);
});
