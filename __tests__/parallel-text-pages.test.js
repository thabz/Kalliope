import { collectPageBreakIssues } from '../tools/work-validation.js';
import { buildPageInventory, auditPageInventory } from '../.agents/skills/pdf-to-kalliope/scripts/audit-utils.js';

const parallel = (last = '047.jpg', sequence = '44 46 48') => `<kalliopework><workhead><pagebreaks order="text"/></workhead><workbody>
<text id="fo"><head><source pages="44-48" facsimile-pages="44-48" facsimile-sequence="${sequence}"/></head><body><poetry>Original44
<pb n="46" facs="045.jpg"/>Original46<footnote>Note46<pb n="47" facs="046.jpg"/>Note47</footnote>AfterNote46
<pb n="48" facs="${last}"/>Original48</poetry></body></text>
<text id="da"><head><source pages="45-49" facsimile-pages="45-49" facsimile-sequence="45 47 49"/></head><body><poetry>Danish45
<pb n="47" facs="046.jpg"/>Danish47
<pb n="49" facs="048.jpg"/>Danish49</poetry></body></text>
</workbody></kalliopework>`;

it('validates separate parallel texts and independent note transitions', () => {
  expect(collectPageBreakIssues('parallel.xml', parallel())).toEqual([]);
  const inventory = buildPageInventory({ xml: parallel() });
  const original46 = inventory.find(row => row.text_id === 'fo' && row.facsimile === '045.jpg');
  const note47 = inventory.find(row => row.text_id === 'fo' && row.facsimile === '046.jpg');
  expect(original46.last_line).toContain('Note46');
  expect(original46.first_line).toContain('AfterNote46');
  expect(note47.first_line).toBe('Note47');
  expect(inventory.filter(row => row.text_id === 'da')).toHaveLength(3);
  expect(auditPageInventory({ xml: parallel(), inventory }).issues.filter(issue => issue.rule === 'decreasing-facsimile')).toEqual([]);
});

it('rejects omitted or wrong declared transitions and malformed sequences', () => {
  expect(collectPageBreakIssues('parallel.xml', parallel('048.jpg'))).not.toEqual([]);
  expect(collectPageBreakIssues('parallel.xml', parallel().replace('<pb n="48" facs="047.jpg"/>', ''))).not.toEqual([]);
  for (const sequence of ['44 48 46', '0 46 48', '44 46 46', '44 46 50']) {
    expect(collectPageBreakIssues('parallel.xml', parallel('047.jpg', sequence))).not.toEqual([]);
  }
});

it('collects heading footnotes on their physical pages without moving the body', () => {
  const xml = parallel().replace('<head><source pages="44-48"', '<head><title>Title<footnote>Heading44<pb n="45" facs="044.jpg"/>Heading45</footnote></title><source pages="44-48"');
  expect(collectPageBreakIssues('parallel.xml', xml)).toEqual([]);
  const rows = buildPageInventory({ xml });
  expect(rows.find(row => row.text_id === 'fo' && row.facsimile === '043.jpg').first_line).toBe('Original44');
  expect(rows.find(row => row.text_id === 'fo' && row.facsimile === '044.jpg').last_line).toBe('Heading45');
});

it('takes the first declared main page even when note coverage starts earlier', () => {
  const xml = parallel().replace('facsimile-pages="44-48"', 'facsimile-pages="43-48"');
  expect(collectPageBreakIssues('parallel.xml', xml)).toEqual([]);
  expect(buildPageInventory({ xml })[0].facsimile).toBe('043.jpg');
});

it('keeps nested note transitions independent of the outer note and body', () => {
  const xml = parallel().replace(
    '<footnote>Note46<pb n="47" facs="046.jpg"/>Note47</footnote>',
    '<footnote>Outer46<note>Inner46<pb n="47" facs="046.jpg"/>Inner47</note>OuterStill46<pb n="48" facs="047.jpg"/>Outer48</footnote>',
  );
  expect(collectPageBreakIssues('parallel.xml', xml)).toEqual([]);
  const rows = buildPageInventory({ xml });
  const page46 = rows.find(row => row.text_id === 'fo' && row.facsimile === '045.jpg');
  const page47 = rows.find(row => row.text_id === 'fo' && row.facsimile === '046.jpg');
  const page48 = rows.find(row => row.text_id === 'fo' && row.facsimile === '047.jpg');
  expect(page46.first_line).toContain('AfterNote46');
  expect(page46.last_line).toBe('Inner46');
  expect(page47.first_line).toBe('Inner47');
  expect(page47.last_line).toBe('Inner47');
  expect(page48.last_line).toBe('Outer48');
  const emptyInnerStart = xml.replace('Inner46', '');
  expect(buildPageInventory({ xml: emptyInnerStart }).find(row =>
    row.text_id === 'fo' && row.facsimile === '045.jpg').last_line).toBe('Outer46OuterStill46');
});

it('keeps embedded child transitions out of the parent sequence and inventory', () => {
  const child = '<text id="child"><head><source pages="50-51" facsimile-pages="50-51" facsimile-sequence="50 51"/></head><body><poetry>Child50\n<pb n="51" facs="050.jpg"/>Child51</poetry></body></text>';
  const xml = parallel().replace('Original48</poetry>', `Original48${child}</poetry>`);
  expect(collectPageBreakIssues('parallel.xml', xml)).toEqual([]);
  expect(buildPageInventory({ xml }).filter(row => row.text_id === 'fo').map(row => row.facsimile)).toEqual(['043.jpg', '045.jpg', '046.jpg', '047.jpg']);
});

it('keeps parallel verse quotations inside one note in independent poetry streams', () => {
  const xml = parallel().replace('<footnote>Note46<pb n="47" facs="046.jpg"/>Note47</footnote>', '<footnote>Note46<poetry facs="045.jpg">FO46\n<pb n="47" facs="046.jpg"/>FO47</poetry><poetry facs="045.jpg">DA46\n<pb n="47" facs="046.jpg"/>DA47</poetry>AfterQuotes46</footnote>');
  expect(collectPageBreakIssues('parallel.xml', xml)).toEqual([]);
  const rows = buildPageInventory({ xml });
  const start = rows.find(row => row.text_id === 'fo' && row.facsimile === '045.jpg');
  const next = rows.find(row => row.text_id === 'fo' && row.facsimile === '046.jpg');
  expect(start.first_line).toContain('AfterNote46');
  expect(start.last_line).toBe('DA46');
  expect(next.first_line).toBe('FO47');
  expect(next.last_line).toBe('DA47');
});

it('restores note prose to its own page after a parallel quotation', () => {
  const xml = parallel().replace('<footnote>Note46<pb n="47" facs="046.jpg"/>Note47</footnote>', '<footnote><poetry facs="045.jpg">FO46\n<pb n="47" facs="046.jpg"/>FO47</poetry>AfterQuote46<pb n="48" facs="047.jpg"/>Note48</footnote>');
  expect(collectPageBreakIssues('parallel.xml', xml)).toEqual([]);
  const rows = buildPageInventory({ xml });
  const page46 = rows.find(row => row.text_id === 'fo' && row.facsimile === '045.jpg');
  const page47 = rows.find(row => row.text_id === 'fo' && row.facsimile === '046.jpg');
  expect(page46.last_line).toBe('FO46');
  expect(page47.first_line).toBe('FO47');
  expect(page47.last_line).toBe('FO47');
});
