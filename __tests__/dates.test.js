import * as Dates from '../common/dates.js';

describe('shared date helpers', () => {
  it('normalizes approximate three-digit years used in medieval biographies', () => {
    expect(Dates.normalizeTimelineDate('ca. 900')).toBe('0900-01-01');
    expect(Dates.normalizeTimelineDate('ca. 983')).toBe('0983-01-01');
    expect(Dates.normalizeTimelineDate('-900')).toBe('-0900-01-01');
  });

  it('keeps precise date formatting available for real dates', () => {
    expect(Dates.formattedDate('1818-06-07')).toBe('7/6 1818');
  });

  it('formats work title dates as years only', () => {
    expect(Dates.formattedDate('1818-06-07')).toBe('7/6 1818');
    expect(Dates.formatTitleAndYear('Digte', '1818-06-07')).toBe(
      'Digte (1818)'
    );
    expect(Dates.formatTitleAndYear('Digte', 'ca. 1818-06-07')).toBe(
      'Digte (c. 1818)'
    );
    expect(Dates.formatTitleAndYear('Digte', '-0100-06-07')).toBe(
      'Digte (100 f.Kr.)'
    );
  });

  it('omits unknown years from work titles', () => {
    expect(Dates.formatTitleAndYear('Digte', null)).toBe('Digte');
  });

  it('preserves a work year span in its title', () => {
    expect(Dates.formatTitleAndYear('Gæa', '1845-47')).toBe('Gæa (1845–47)');
    expect(Dates.formatTitleAndYear('Gæa', '1845-1847')).toBe('Gæa (1845–1847)');
  });

  it('normalizes timeline dates independently of display formatting', () => {
    expect(Dates.normalizeTimelineDate('ca. 1818-06')).toBe('1818-06-01');
    expect(Dates.normalizeTimelineDate('-0100-02')).toBe('-0100-02-01');
  });
});
