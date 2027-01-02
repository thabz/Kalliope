// En skrivedato med kun år eller år og måned kan fejlagtigt knytte tekster
// sammen under »andre tekster knyttet til samme dato«, så den kræver en
// fuld dato: https://github.com/thabz/Kalliope/issues/2764
const fullTextDatePattern = /^-?\d{3,4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;

// Preserve the first-date fields used by existing caches, retaining any repetitions.
const textDateEntries = (dates, types = ['written', 'performed', 'event']) => {
  const candidates = [
    ...types.map(type => ({ type, date: dates?.[type] })),
    ...(dates?.additional ?? []),
  ];
  const seen = new Set();
  return candidates.flatMap(({ type, date }) => {
    if (types.includes(type) === false || typeof date !== 'string' || date.trim().length === 0) return [];
    const value = date.trim();
    const key = `${type}:${value}`;
    if (seen.has(key) === true) return [];
    seen.add(key);
    return [{ type, date: value }];
  });
};

const addTextDates = (dates, text, textDates) => {
  for (const { type, date } of textDateEntries(textDates)) {
    const items = dates.get(date) ?? [];
    const { type: textType, ...textData } = text;
    items.push({ dateType: type, textType, ...textData });
    dates.set(date, items);
  }
};

export { fullTextDatePattern, textDateEntries, addTextDates };
