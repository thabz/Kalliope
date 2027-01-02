import { isKnownPoetLanguage, parsePoetNationality } from '../tools/build-static/poets.js';

describe('poet language validation', () => {
  it('allows Ancient Greek text language', () => {
    expect(isKnownPoetLanguage('grc')).toBe(true);
  });

  it('allows Dutch poet language', () => {
    expect(isKnownPoetLanguage('nl')).toBe(true);
  });

  it.each(['is', 'cs', 'fo', 'ar', 'zh'])('allows imported poet language %s', language => {
    expect(isKnownPoetLanguage(language)).toBe(true);
  });

  it('rejects unknown language codes', () => {
    expect(isKnownPoetLanguage('zz')).toBe(false);
  });
});

describe('poet nationality validation', () => {
  it('accepts a supported nationality and preserves a missing optional nationality', () => {
    expect(parsePoetNationality('runeberg', 'un', 'fi')).toBe('fi');
    expect(parsePoetNationality('koran', 'un', 'sa')).toBe('sa');
    expect(parsePoetNationality('du', 'un', 'cn')).toBe('cn');
    expect(parsePoetNationality('kinck', 'no', null)).toBeNull();
  });

  it.each([null, '', ' ', 'un', 'xx', 'FI', 'constructor'])(
    'rejects unsupported or missing nationality %s for country="un"', nationality => {
      expect(() => parsePoetNationality('runeberg', 'un', nationality))
        .toThrow('runeberg');
    }
  );

  it('rejects an invalid explicit nationality even when country has a flag', () => {
    expect(() => parsePoetNationality('kinck', 'no', 'xx')).toThrow('kinck');
  });
});
