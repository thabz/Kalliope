import { validateFacsimileCompletion } from '../tools/validate-facsimile-completions.js';

const work = ({
  status = 'complete',
  facsimile = true,
  proofreadings = '<proofreadings><proofreading model="gpt-5.6-sol" datetime="2026-09-01T21:00:00+02:00"/></proofreadings>',
  qualities = ['korrektur1,korrektur2,kilde,side', 'side, kilde, korrektur2, korrektur1'],
  errata = '<errata status="none"/>',
} = {}) => `<?xml version="1.0"?>
<kalliopework id="1900" author="test" status="${status}">
<workhead><title>Test</title>${proofreadings}${errata}${facsimile ? '<source facsimile="scan"/>' : '<source>Trykt kilde</source>'}</workhead>
<workbody>${qualities.map((quality, index) => `<text id="test${index + 1}"><head><quality>${quality}</quality></head><body><poetry>Linje</poetry></body></text>`).join('')}</workbody>
</kalliopework>`;

describe('first transition to complete for facsimile works', () => {
  it('accepts attestations and all four quality flags on every text', () => {
    expect(validateFacsimileCompletion({
      baseXml: work({ status: 'incomplete', proofreadings: '', qualities: ['', ''] }),
      headXml: work(),
      filename: 'fdirs/test/1900.xml',
    })).toEqual([]);
  });

  it('accepts multiple preserved attestations', () => {
    const proofreadings = '<proofreadings><proofreading model="old-model" datetime="2025-01-01T00:00:00Z"/><proofreading model="new-model" datetime="2026-09-01T21:00:00+02:00"/></proofreadings>';
    expect(validateFacsimileCompletion({ baseXml: null, headXml: work({ proofreadings }) })).toEqual([]);
  });

  it('accepts a named human attesting completed manual proofreading', () => {
    const proofreadings = '<proofreadings><proofreading reviewer="Jesper Christensen" datetime="2026-10-16T08:00:00+02:00"/></proofreadings>';
    expect(validateFacsimileCompletion({ baseXml: null, headXml: work({ proofreadings }) })).toEqual([]);
  });

  it.each([
    ['reviewer=" "', 'mangler modelnavn eller navn på manuel korrekturlæser'],
    ['model="gpt-6" reviewer="Jesper Christensen"', 'enten model eller reviewer'],
  ])('rejects an invalid manual attribution: %s', (attributes, message) => {
    const proofreadings = `<proofreadings><proofreading ${attributes} datetime="2026-10-16T08:00:00+02:00"/></proofreadings>`;
    expect(validateFacsimileCompletion({ baseXml: null, headXml: work({ proofreadings }) })).toEqual([
      expect.stringContaining(message),
    ]);
  });

  it('requires an attestation and every quality flag on every text', () => {
    const errors = validateFacsimileCompletion({
      baseXml: work({ status: 'incomplete' }),
      headXml: work({ proofreadings: '', qualities: ['korrektur1,kilde,side', 'korrektur1,korrektur2,kilde'] }),
      filename: 'fdirs/test/1900.xml',
    });
    expect(errors).toEqual(expect.arrayContaining([
      expect.stringContaining('<proofreadings>'),
      expect.stringContaining('test1 mangler kvalitetsmærkerne korrektur2'),
      expect.stringContaining('test2 mangler kvalitetsmærkerne side'),
    ]));
  });

  it('requires an explicit errata review on first completion', () => {
    const errors = validateFacsimileCompletion({
      baseXml: null,
      headXml: work({ errata: '' }),
    });
    expect(errors).toEqual(expect.arrayContaining([
      expect.stringContaining('mangler <errata>'),
    ]));
  });

  it('requires a nonblank model and a timestamp with timezone', () => {
    const errors = validateFacsimileCompletion({
      baseXml: null,
      headXml: work({ proofreadings: '<proofreadings><proofreading model=" " datetime="2026-09-01T21:00:00"/></proofreadings>' }),
    });
    expect(errors).toEqual(expect.arrayContaining([
      expect.stringContaining('mangler modelnavn'),
      expect.stringContaining('ugyldigt ISO 8601-tidspunkt med tidszone'),
    ]));
  });

  it.each([
    ['an incomplete draft', null, work({ status: 'incomplete', proofreadings: '', qualities: ['', ''] })],
    ['a non-facsimile work', null, work({ facsimile: false, proofreadings: '', qualities: ['', ''] })],
    ['later changes to an already complete work', work({ proofreadings: '', qualities: ['', ''] }), work({ proofreadings: '', qualities: ['', ''] })],
  ])('does not enforce the first-completion gate for %s', (_label, baseXml, headXml) => {
    expect(validateFacsimileCompletion({ baseXml, headXml })).toEqual([]);
  });
});

describe('complete navigation volumes', () => {
  const navigation = work({ qualities: [] }).replace(
    '<workbody></workbody>', '<workbody><subwork ref="1901"/></workbody>',
  );
  const child = options => work(options).replace('id="1900"', 'id="1901"');
  const validate = resolveSubwork => validateFacsimileCompletion({
    headXml: navigation, filename: 'fdirs/test/1900.xml', resolveSubwork,
  });

  it('accepts a navigation volume only after checking its complete child', () => {
    const resolver = jest.fn(() => child());
    expect(validate(resolver)).toEqual([]);
    expect(resolver).toHaveBeenCalledWith('1901', 'test');
  });

  it('requires a resolver for navigation references', () => {
    expect(validate(null)).toEqual([expect.stringContaining('uden en resolver')]);
  });

  it('rejects a missing child', () => {
    expect(validate(() => null)).toEqual([expect.stringContaining('findes ikke')]);
  });

  it('rejects a resolved work with the wrong identity', () => {
    expect(validate(() => work())).toEqual([expect.stringContaining('forkert identitet')]);
  });

  it('checks nested navigation through its grandchildren', () => {
    const nested = child({ qualities: [] }).replace(
      '<workbody></workbody>', '<workbody><subwork ref="1902"/></workbody>',
    );
    const grandchild = work({ qualities: ['korrektur1'] }).replace('id="1900"', 'id="1902"');
    expect(validate(id => id === '1901' ? nested : grandchild)).toEqual([
      expect.stringContaining('fdirs/test/1902.xml: test1 mangler kvalitetsmærkerne korrektur2'),
    ]);
  });

  it('rejects an incomplete child', () => {
    expect(validate(() => child({ status: 'incomplete' }))).toEqual([
      expect.stringContaining('er ikke komplet'),
    ]);
  });

  it('requires the child to satisfy text, attestation and errata requirements', () => {
    const errors = validate(() => child({ qualities: ['korrektur1'], proofreadings: '', errata: '' }));
    expect(errors).toEqual(expect.arrayContaining([
      expect.stringContaining('korrektur2'),
      expect.stringContaining('<proofreadings>'),
      expect.stringContaining('<errata>'),
    ]));
  });

  it('rejects cyclic navigation', () => {
    const nested = child({ qualities: [] }).replace(
      '<workbody></workbody>', '<workbody><subwork ref="1900"/></workbody>',
    );
    expect(validate(id => id === '1901' ? nested : navigation)).toEqual([
      expect.stringContaining('cyklisk'),
    ]);
  });

  it('still rejects an empty work without text or subworks', () => {
    expect(validateFacsimileCompletion({ headXml: work({ qualities: [] }) })).toEqual([
      expect.stringContaining('mindst én tekstpost'),
    ]);
  });
});
