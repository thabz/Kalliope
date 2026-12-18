import {
  analyzeStanzas,
  parseBody,
} from '../.agents/skills/pdf-to-kalliope/scripts/analyze-stanzas.js';

const bodyWithStanzas = stanzaLengths => {
  let verseLine = 0;
  return stanzaLengths
    .map(length =>
      Array.from({ length }, () => `Verslinje ${++verseLine}`).join('\n')
    )
    .join('\n\n');
};

describe('stanza candidate analysis', () => {
  it('excludes printed double rules from verses and stanzas', () => {
    expect(analyzeStanzas({ body: 'Første\nAnden\n\n====\n\nTredje\nFjerde' })).toMatchObject({
      verse_line_count: 4,
      observed_stanza_lengths: [2, 2],
    });
  });
  it('excludes single-row and multiline metrical diagrams from verse counts', () => {
    const body = '<metrik>_ u _</metrik>\n<metrik>_ u\n_ _</metrik>\nFørste vers\nAndet vers';
    expect(analyzeStanzas({ body })).toMatchObject({
      verse_line_count: 2,
      observed_stanza_lengths: [2],
    });
  });
  it('keeps a printed omission line inside its stanza', () => {
    const body = 'Første vers\n<nonum>— — — —</nonum>\nAndet vers\n\nTredje vers';
    const result = analyzeStanzas({ body });
    expect(result.verse_line_count).toBe(3);
    expect(result.observed_stanza_lengths).toEqual([2, 1]);
  });

  it('keeps four verses annotated by metrical diagrams in one stanza', () => {
    const body = [
      '<metrik>_ u _</metrik>', 'Første vers',
      '<metrik>_ u\n_ _</metrik>', 'Andet vers',
      '<metrik><pb n="4" facs="003.jpg"/>_ u _</metrik>', 'Tredje vers',
      '<metrik>_ u _</metrik>', 'Fjerde vers',
    ].join('\n');
    expect(analyzeStanzas({ body })).toMatchObject({
      verse_line_count: 4,
      observed_stanza_lengths: [4],
    });
  });

  it('finds an extra boundary in the first sonnet quatrain', () => {
    const result = analyzeStanzas({ body: bodyWithStanzas([2, 2, 4, 3, 3]) });

    expect(result.verse_line_count).toBe(14);
    expect(result.observed_stanza_lengths).toEqual([2, 2, 4, 3, 3]);
    expect(result.recognized_forms[0]).toMatchObject({
      name: 'sonnet-petrarchan',
      expected_stanza_lengths: [4, 4, 3, 3],
      boundary_changes: 1,
      preferred: true,
    });
    expect(result.candidates).toEqual([
      expect.objectContaining({
        type: 'possible_extra_boundary',
        after_verse_line: 2,
        confidence: 'strong',
      }),
    ]);
  });

  it('finds an extra boundary in the second sonnet quatrain', () => {
    const result = analyzeStanzas({ body: bodyWithStanzas([4, 2, 2, 3, 3]) });

    expect(result.recognized_forms[0]).toMatchObject({
      name: 'sonnet-petrarchan',
      preferred: true,
    });
    expect(result.candidates).toEqual([
      expect.objectContaining({
        type: 'possible_extra_boundary',
        after_verse_line: 6,
        confidence: 'strong',
      }),
    ]);
  });

  it.each([[[7, 7]], [[6, 8]], [[14]]])(
    'does not recognize the 14-line structure %j as a sonnet',
    stanzaLengths => {
      const result = analyzeStanzas({ body: bodyWithStanzas(stanzaLengths) });

      expect(result.verse_line_count).toBe(14);
      expect(result.recognized_forms).toEqual([]);
    }
  );

  it('finds a missing boundary between two eight-line stanzas', () => {
    const result = analyzeStanzas({ body: bodyWithStanzas([8, 8, 8, 8, 16]) });

    expect(result.dominant_stanza_length).toBe(8);
    expect(result.candidates).toEqual([
      expect.objectContaining({
        type: 'possible_missing_boundary',
        after_verse_line: 40,
        confidence: 'likely',
        reason: 'Digtet består ellers overvejende af strofer på 8 linjer.',
      }),
    ]);
  });

  it('prefers a dominant couplet pattern over a coincidental 14-line sonnet match', () => {
    const result = analyzeStanzas({
      body: bodyWithStanzas([2, 2, 2, 2, 4, 2]),
    });

    expect(result.dominant_stanza_length).toBe(2);
    expect(result.recognized_forms).toEqual([]);
    expect(result.candidates).toEqual([
      expect.objectContaining({
        type: 'possible_missing_boundary',
        after_verse_line: 10,
        confidence: 'likely',
      }),
    ]);
  });

  it('accepts matching refrain frames around shorter dominant stanzas', () => {
    const result = analyzeStanzas({
      body: bodyWithStanzas([4, 2, 2, 2, 2, 2, 4]),
    });

    expect(result.dominant_stanza_length).toBe(2);
    expect(result.candidates).toEqual([]);
  });

  it.each([
    [[5, 5, 10], [15]],
    [[7, 7, 28], [21, 28, 35]],
  ])(
    'finds every missing boundary when a long block repeats a local unit in %j',
    (stanzaLengths, expectedBoundaries) => {
      const result = analyzeStanzas({ body: bodyWithStanzas(stanzaLengths) });

      expect(
        result.candidates.map(candidate => [
          candidate.type,
          candidate.after_verse_line,
        ])
      ).toEqual(
        expectedBoundaries.map(boundary => [
          'possible_missing_boundary',
          boundary,
        ])
      );
    }
  );

  it('does not extrapolate a long pattern from one short page fragment', () => {
    const result = analyzeStanzas({ body: bodyWithStanzas([2, 28]) });

    expect(result.status).toBe('insufficient_evidence');
    expect(result.candidates).toEqual([]);
  });

  it('reports a bounded three-stanza split from one observed stanza', () => {
    const result = analyzeStanzas({ body: bodyWithStanzas([8, 24]) });

    expect(result.candidates).toEqual([
      expect.objectContaining({
        type: 'possible_missing_boundary',
        after_verse_line: 16,
        confidence: 'possible',
      }),
      expect.objectContaining({
        type: 'possible_missing_boundary',
        after_verse_line: 24,
        confidence: 'possible',
      }),
    ]);
  });

  it('finds a one-line and three-line split among four-line stanzas', () => {
    const result = analyzeStanzas({ body: bodyWithStanzas([1, 3, 4, 4]) });

    expect(result.dominant_stanza_length).toBeNull();
    expect(result.candidates).toEqual([
      expect.objectContaining({
        type: 'possible_extra_boundary',
        after_verse_line: 1,
        confidence: 'likely',
      }),
    ]);
  });

  it('finds multiple four-line splits among eight-line stanzas', () => {
    const result = analyzeStanzas({
      body: bodyWithStanzas([8, 8, 8, 8, 4, 4, 8, 8, 8, 4, 4]),
    });

    expect(result.dominant_stanza_length).toBe(8);
    expect(result.candidates).toEqual([
      expect.objectContaining({
        type: 'possible_extra_boundary',
        after_verse_line: 36,
        confidence: 'strong',
      }),
      expect.objectContaining({
        type: 'possible_extra_boundary',
        after_verse_line: 68,
        confidence: 'strong',
      }),
    ]);
  });

  it('finds a three-line and two-line split among five-line stanzas', () => {
    const result = analyzeStanzas({
      body: bodyWithStanzas([5, 5, 5, 5, 5, 5, 5, 3, 2]),
    });

    expect(result.dominant_stanza_length).toBe(5);
    expect(result.candidates).toEqual([
      expect.objectContaining({
        type: 'possible_extra_boundary',
        after_verse_line: 38,
        confidence: 'strong',
      }),
    ]);
  });

  it('tests merging four-line fragments even when they form the majority', () => {
    const result = analyzeStanzas({
      body: bodyWithStanzas([4, 4, 4, 4, 8, 8, 8, 4, 4]),
    });

    expect(result.uniform_pattern_hypotheses[0]).toEqual(
      expect.objectContaining({ stanza_length: 8, preferred: true }),
    );
    expect(result.candidates).toEqual([
      expect.objectContaining({
        type: 'possible_extra_boundary',
        after_verse_line: 4,
      }),
      expect.objectContaining({
        type: 'possible_extra_boundary',
        after_verse_line: 12,
      }),
      expect.objectContaining({
        type: 'possible_extra_boundary',
        after_verse_line: 44,
      }),
    ]);
  });

  it('finds a three-line and one-line split in a two-stanza poem', () => {
    const result = analyzeStanzas({ body: bodyWithStanzas([4, 3, 1]) });

    expect(result.dominant_stanza_length).toBeNull();
    expect(result.candidates).toEqual([
      expect.objectContaining({
        type: 'possible_extra_boundary',
        after_verse_line: 7,
        confidence: 'likely',
      }),
    ]);
  });

  it('finds mixed boundary errors among six-line stanzas', () => {
    const result = analyzeStanzas({
      body: bodyWithStanzas([
        6, 6, 6, 6, 6, 2, 2, 2, 12, 6, 4, 2, 6, 6, 6, 6,
      ]),
    });

    expect(result.dominant_stanza_length).toBe(6);
    expect(
      result.candidates.map(candidate => [
        candidate.type,
        candidate.after_verse_line,
      ])
    ).toEqual([
      ['possible_extra_boundary', 32],
      ['possible_extra_boundary', 34],
      ['possible_missing_boundary', 42],
      ['possible_extra_boundary', 58],
    ]);
  });

  it('finds three adjacent fragments of a four-line stanza', () => {
    const result = analyzeStanzas({
      body: bodyWithStanzas([4, 4, 2, 1, 1, 4]),
    });

    expect(result.dominant_stanza_length).toBeNull();
    expect(
      result.candidates.map(candidate => [
        candidate.type,
        candidate.after_verse_line,
        candidate.confidence,
      ])
    ).toEqual([
      ['possible_extra_boundary', 10, 'likely'],
      ['possible_extra_boundary', 11, 'likely'],
    ]);
  });

  it('prefers merging a split stanza over dividing the intact stanzas', () => {
    const result = analyzeStanzas({
      body: bodyWithStanzas([4, 2, 2, 4]),
    });

    expect(result.candidates).toEqual([
      expect.objectContaining({
        type: 'possible_extra_boundary',
        after_verse_line: 6,
        confidence: 'likely',
      }),
    ]);
  });

  it('does not merge many fragments merely to leave two large stanzas', () => {
    const result = analyzeStanzas({
      body: bodyWithStanzas([2, 3, 5, 4, 6]),
    });

    expect(result.status).toBe('no_stable_pattern');
    expect(result.candidates).toEqual([]);
  });

  it('finds two separately fragmented four-line stanzas', () => {
    const result = analyzeStanzas({
      body: bodyWithStanzas([2, 2, 4, 3, 1]),
    });

    expect(
      result.candidates.map(candidate => [
        candidate.type,
        candidate.after_verse_line,
      ])
    ).toEqual([
      ['possible_extra_boundary', 2],
      ['possible_extra_boundary', 11],
    ]);
  });

  it('globally reconstructs repeated fourteen-line stanzas from mixed fragments', () => {
    const observed = [
      14, 14, 7, 7, 7, 7, 14, 7, 7, 14, 14, 7, 8, 8, 5, 5, 8, 8, 7, 7,
      7, 5, 8, 8, 2, 7, 5, 7,
    ];
    const result = analyzeStanzas({ body: bodyWithStanzas(observed) });

    expect(result.verse_line_count).toBe(224);
    expect(result.dominant_stanza_length).toBe(14);
    expect(result.uniform_pattern_hypotheses[0]).toMatchObject({
      stanza_length: 14,
      stanza_count: 16,
      boundaries_to_remove: [
        35, 49, 77, 119, 127, 135, 145, 153, 161, 175, 187, 195, 203, 205,
        212, 217,
      ],
      boundaries_to_add: [126, 154, 196, 210],
      preferred: true,
    });
    expect(
      result.candidates.map(candidate => [
        candidate.type,
        candidate.after_verse_line,
      ])
    ).toEqual([
      ['possible_extra_boundary', 35],
      ['possible_extra_boundary', 49],
      ['possible_extra_boundary', 77],
      ['possible_extra_boundary', 119],
      ['possible_missing_boundary', 126],
      ['possible_extra_boundary', 127],
      ['possible_extra_boundary', 135],
      ['possible_extra_boundary', 145],
      ['possible_extra_boundary', 153],
      ['possible_missing_boundary', 154],
      ['possible_extra_boundary', 161],
      ['possible_extra_boundary', 175],
      ['possible_extra_boundary', 187],
      ['possible_extra_boundary', 195],
      ['possible_missing_boundary', 196],
      ['possible_extra_boundary', 203],
      ['possible_extra_boundary', 205],
      ['possible_missing_boundary', 210],
      ['possible_extra_boundary', 212],
      ['possible_extra_boundary', 217],
    ]);
  });

  it('accepts a regular stanza pattern without candidates', () => {
    const result = analyzeStanzas({ body: bodyWithStanzas([4, 4, 4, 4]) });

    expect(result.status).toBe('no_candidates');
    expect(result.dominant_stanza_length).toBe(4);
    expect(result.candidates).toEqual([]);
  });

  it('reports an unexplained deviation from a dominant stanza length', () => {
    const result = analyzeStanzas({ body: bodyWithStanzas([4, 4, 4, 6]) });

    expect(result.candidates).toEqual([
      expect.objectContaining({
        type: 'possible_irregular_stanza',
        stanza_number: 4,
        verse_line_start: 13,
        verse_line_end: 18,
        observed_length: 6,
        expected_length: 4,
        confidence: 'possible',
      }),
    ]);
  });

  it('does not invent a stable pattern for an irregular poem', () => {
    const result = analyzeStanzas({ body: bodyWithStanzas([3, 5, 7, 11]) });

    expect(result.status).toBe('no_stable_pattern');
    expect(result.dominant_stanza_length).toBeNull();
    expect(result.recognized_forms).toEqual([]);
    expect(result.candidates).toEqual([]);
  });

  it('ignores coincidental sums and halves in a long irregular poem', () => {
    const result = analyzeStanzas({
      body: bodyWithStanzas([
        3, 13, 11, 6, 8, 4, 10, 4, 6, 3, 23, 11, 4, 2, 7, 2,
      ]),
    });

    expect(result.status).toBe('no_stable_pattern');
    expect(result.dominant_stanza_length).toBeNull();
    expect(result.candidates).toEqual([]);
  });

  it('does not cascade boundary changes after a legitimate long stanza', () => {
    const result = analyzeStanzas({
      body: bodyWithStanzas([6, 5, 5, 5, 5, 5, 4]),
    });

    expect(result.dominant_stanza_length).toBe(5);
    expect(result.candidates).toEqual([
      expect.objectContaining({
        type: 'possible_irregular_stanza',
        stanza_number: 1,
        observed_length: 6,
        expected_length: 5,
        confidence: 'possible',
      }),
      expect.objectContaining({
        type: 'possible_irregular_stanza',
        stanza_number: 7,
        observed_length: 4,
        expected_length: 5,
        confidence: 'possible',
      }),
    ]);
  });

  it('flags an isolated comma-ended line between comma-ended passages', () => {
    const body = [
      'Første linje',
      'Syttende linje,',
      '',
      'Den løse linje,',
      '',
      'Næste passage',
      'Sidste linje.',
    ].join('\n');
    const result = analyzeStanzas({ body });

    expect(result.observed_stanza_lengths).toEqual([2, 1, 2]);
    expect(result.candidates).toEqual([
      expect.objectContaining({
        type: 'possible_extra_boundary',
        after_verse_line: 2,
        confidence: 'likely',
      }),
      expect.objectContaining({
        type: 'possible_extra_boundary',
        after_verse_line: 3,
        confidence: 'likely',
      }),
    ]);
  });

  it('reports insufficient evidence for a short unstructured input', () => {
    const result = analyzeStanzas({ body: bodyWithStanzas([3, 5]) });

    expect(result.status).toBe('insufficient_evidence');
    expect(result.candidates).toEqual([]);
  });

  it('normalizes CRLF and repeated blank lines', () => {
    const parsed = parseBody('\r\nEn\r\nTo\r\n\r\n\r\nTre\r\nFire\r\n');

    expect(parsed.verseLineCount).toBe(4);
    expect(parsed.stanzaLengths).toEqual([2, 2]);
  });

  it('treats non-numbered headings and wrappers as dividers, not verse lines', () => {
    const parsed = parseBody([
      'Første vers',
      'Andet vers',
      '<nonum><center><b>Chor.</b></center></nonum>',
      'Tredje vers',
      'Fjerde vers',
      '<wrap>Redaktionel tekst</wrap>',
      '<right>Forfatter.</right>',
      'Femte vers',
      'Sjette vers',
    ].join('\n'));

    expect(parsed.verseLineCount).toBe(6);
    expect(parsed.stanzaLengths).toEqual([2, 2, 2]);
  });

  it('rejects invalid input', () => {
    expect(() => analyzeStanzas(null)).toThrow(
      'Input skal være et JSON-objekt med feltet "body".'
    );
    expect(() => analyzeStanzas({ body: [] })).toThrow(
      'Inputfeltet "body" skal være en streng.'
    );
  });
});
