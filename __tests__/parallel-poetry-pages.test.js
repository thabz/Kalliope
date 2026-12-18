import { collectPageBreakIssues } from '../tools/work-validation.js';
import { buildPageInventory } from '../.agents/skills/pdf-to-kalliope/scripts/audit-utils.js';
import { extractPoetryBlocks } from '../.agents/skills/pdf-to-kalliope/scripts/prepare-poetry-geometry.js';

const work = `<kalliopework><workhead><pagebreaks/></workhead><workbody>
<text id="song"><head><source pages="380-381" facsimile-pages="398-399"/></head><body>
<poetry facs="397.jpg">Første strofe begynder
<pb n="381" facs="398.jpg"/>Første strofe slutter</poetry>
<poetry facs="397.jpg">Anden strofe begynder
<pb n="381" facs="398.jpg"/>Anden strofe slutter</poetry>
</body></text></workbody></kalliopework>`;

describe('parallel lyrics across a score spread', () => {
  it('validates independent streams but rejects a repeated transition inside one stream', () => {
    expect(collectPageBreakIssues('score.xml', work)).toEqual([]);
    expect(collectPageBreakIssues('score.xml', work.replace('Første strofe slutter',
      'Første strofe slutter<pb n="381" facs="398.jpg"/>Gentagelse')))
      .toContain('score.xml: duplicate pb/@facs within one text stream: 398.jpg.');
  });

  it('requires an explicit stream start inside the source range and forward transitions', () => {
    expect(collectPageBreakIssues('score.xml', work.replace('facs="397.jpg"', 'facs="999.jpg"')))
      .toContain("score.xml: poetry/@facs requires a numeric JPEG within the text's facsimile-pages interval.");
    expect(collectPageBreakIssues('score.xml', work.replace('facs="397.jpg"', 'facs="398.jpg"')))
      .toContain('score.xml: a parallel poetry stream must advance beyond poetry/@facs.');
  });

  it('assigns both opening fragments to the first facsimile in geometry extraction', () => {
    const blocks = extractPoetryBlocks(work);
    expect(blocks).toHaveLength(2);
    expect(blocks.map(block => block.lines.map(line => line.facsimile)))
      .toEqual([['397.jpg', '398.jpg'], ['397.jpg', '398.jpg']]);
  });

  it('groups the text on each physical page without losing either stanza', () => {
    const rows = buildPageInventory({ xml: work });
    expect(rows.map(row => [row.printed_page, row.facsimile])).toEqual([
      ['380', '397.jpg'], ['381', '398.jpg'],
    ]);
    expect(JSON.stringify(rows[0])).toContain('Anden strofe begynder');
    expect(JSON.stringify(rows[1])).toContain('Første strofe slutter');
  });
});
