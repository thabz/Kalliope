const ornament = /^(?:<asterism(?:\s+variant=(?:"(?:raised|lowered|flat)"|'(?:raised|lowered|flat)'))?\s*\/>\s*)+$/;
const exception = /^<!-- asterism-spacing: \S.+? https?:\/\/\S+ -->$/;

export function asterismIssues(xml, filename) {
  const issues = [];
  const lines = xml.replace(/\r\n?/g, '\n').split('\n');
  const visible = lines.join('\n').replace(/<!--[\s\S]*?-->/g, comment => comment.replace(/[^\n]/g, ''))
    .split('\n').map(line => line.trim());
  let stars = 0;
  let start;
  const flush = () => {
    if (stars === 3) issues.push(`${filename}:${start + 1}: brug <asterism/>`);
    stars = 0;
  };
  visible.forEach((line, i) => {
    if (line === '' || /^(?:<\/?(?:center|nonum|i|b|small|w|span)\b[^>]*>)+$/.test(line)) return;
    const content = line.replace(/^<pb\b[^>]*\/>\s*/, '');
    const plain = content.replace(/<[^>]+>|\s/g, '');
    if (/^\*+$/.test(plain) && !/<(?:right|signature|footnote|note|sup|title|author)\b/.test(content)) {
      // A complete row is an ornament even if OCR repeated it on the next line.
      if (plain.length === 3) {
        flush();
        issues.push(`${filename}:${i + 1}: brug <asterism/>`);
        return;
      }
      if (stars === 0) start = i;
      stars += plain.length;
      return;
    }
    flush();
    if (content.includes('⁂') || /<asterism\b/.test(content)) {
      if (!ornament.test(content)) {
        issues.push(`${filename}:${i + 1}: ugyldig ornamentlinje`);
      } else if (![lines[i - 1], lines[i + 1]].some(value => exception.test(value?.trim() ?? '')) &&
        [-1, 1].some(step => lines[i + step]?.trim() !== '' || lines[i + 2 * step]?.trim() === '')) {
        issues.push(`${filename}:${i + 1}: forventede én blanklinje på hver side`);
      }
    }
  });
  flush();
  return issues;
}
