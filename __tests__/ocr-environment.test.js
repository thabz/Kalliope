import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

describe('tools/ocr-environment --check', () => {
  let bin;
  const stub = (name, body) => {
    fs.writeFileSync(path.join(bin, name), `#!/bin/sh\n${body}\n`, { mode: 0o755 });
  };
  const check = (models = 'dan\ndan_frak\nfrk\nosd\nFraktur') => spawnSync('tools/ocr-environment', ['--check'], {
    env: { PATH: bin, MODELS: models },
    encoding: 'utf8',
  });

  beforeEach(() => {
    bin = fs.mkdtempSync(path.join(os.tmpdir(), 'ocr-check-'));
    fs.symlinkSync('/usr/bin/grep', path.join(bin, 'grep'));
    stub('pdftoppm', 'exit 0');
    stub('pdftotext', 'exit 0');
    stub('magick', 'echo "Version: ImageMagick 7.1.1"');
    stub('tesseract', 'echo "$MODELS"');
  });

  afterEach(() => fs.rmSync(bin, { recursive: true, force: true }));

  it.each(['Fraktur', 'script/Fraktur'])('accepts %s without Kraken', model => {
    expect(check(`dan\ndan_frak\nfrk\nosd\n${model}`).status).toBe(0);
  });

  it.each(['dan', 'dan_frak', 'osd', 'frk', 'Fraktur'])('reports missing %s', model => {
    const result = check(['dan', 'dan_frak', 'osd', 'frk', 'Fraktur', 'dan_old', 'OtherFraktur']
      .filter(name => name !== model).join('\n'));
    expect(result.status).toBe(1);
    expect(result.stderr).toContain(model);
  });

  it.each(['pdftoppm', 'pdftotext', 'magick', 'tesseract'])('reports missing %s', tool => {
    fs.unlinkSync(path.join(bin, tool));
    const result = check();
    expect(result.status).toBe(1);
    expect(result.stderr).toContain(tool);
  });

  it('rejects ImageMagick 6 and a failed model listing', () => {
    stub('magick', 'echo "Version: ImageMagick 6.9"');
    stub('tesseract', 'if [ "$1" = --list-langs ]; then exit 1; fi');
    const result = check();
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('ImageMagick 7');
    expect(result.stderr).toContain('modelliste');
  });
});
