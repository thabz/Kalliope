import { spawnSync } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';

describe('sync-facsimiler', () => {
  let tmpdir;

  beforeEach(() => {
    tmpdir = fs.mkdtempSync(path.join(os.tmpdir(), 'kalliope-sync-test-'));
  });

  afterEach(() => {
    fs.rmSync(tmpdir, { recursive: true, force: true });
  });

  it('gør godkendte mapper og filer læsbare for webserveren', () => {
    const sourceDir = path.join(tmpdir, 'source');
    const pagesDir = path.join(sourceDir, 'poet', 'work');
    const destinationDir = path.join(tmpdir, 'destination');
    const pdfFilename = path.join(sourceDir, 'poet', 'work.pdf');
    const pageFilename = path.join(pagesDir, '000.jpg');
    fs.mkdirSync(pagesDir, { recursive: true });
    fs.mkdirSync(destinationDir);
    fs.writeFileSync(pdfFilename, 'pdf');
    fs.writeFileSync(pageFilename, 'jpg');
    fs.chmodSync(pagesDir, 0o700);
    fs.chmodSync(pdfFilename, 0o600);
    fs.chmodSync(pageFilename, 0o600);

    const result = spawnSync('sh', ['tools/sync-facsimiler.sh'], {
      cwd: process.cwd(),
      encoding: 'utf8',
      env: {
        ...process.env,
        KALLIOPE_FACSIMILE_SOURCE_DIR: sourceDir,
        KALLIOPE_FACSIMILE_RSYNC_TARGET: destinationDir,
      },
    });

    expect(result.status).toBe(0);
    expect(fs.statSync(pagesDir).mode & 0o777).toBe(0o755);
    expect(fs.statSync(pdfFilename).mode & 0o777).toBe(0o644);
    expect(fs.statSync(pageFilename).mode & 0o777).toBe(0o644);
    expect(fs.statSync(path.join(destinationDir, 'poet', 'work')).mode & 0o777).toBe(
      0o755
    );
    expect(fs.statSync(path.join(destinationDir, 'poet', 'work.pdf')).mode & 0o777).toBe(
      0o644
    );
    expect(
      fs.statSync(path.join(destinationDir, 'poet', 'work', '000.jpg')).mode & 0o777
    ).toBe(0o644);
  });

  it('sender kun godkendte filer og lader arbejdsfiler og symbolske links blive tilbage', () => {
    const sourceDir = path.join(tmpdir, 'source');
    const destinationDir = path.join(tmpdir, 'destination');
    const approved = [
      'digter med mellemrum/værk.pdf',
      'digter med mellemrum/værk/000.jpg',
      'digter med mellemrum/værk/1000.jpg',
      'digter med mellemrum/værk/t/000-w250.jpg',
      'digter med mellemrum/værk/t/1000-w800.jpg',
      'poet/UPPER.PDF',
    ];
    const rejected = [
      'poet/work/scan-001.ppm', 'poet/work/scan-002.pbm',
      'poet/work/image.jp2', 'poet/work/000.png', 'poet/work/000.webp',
      'poet/work/000.jpg.tmp-123.jpg', 'poet/work/cover.jpg',
      'poet/work/t/000-w100.jpg', 'poet/work/t/000-w600.jpg', 'poet/work/t/000-w999.jpg', 'poet/work/t/000-w800.jpg.tmp-123.jpg',
      'poet/work/nested/000.jpg', 'poet/work/t/work.pdf',
      'poet/work/.AppleDouble/000.jpg', '.hidden/work/000.jpg',
      'poet/.work/000.jpg', 'poet/._work.pdf', 'poet/work/._000.jpg',
      'root.pdf', 'poet/000.jpg', 'poet/work/t/000.jpg',
    ];
    for (const relative of [...approved, ...rejected]) {
      const filename = path.join(sourceDir, relative);
      fs.mkdirSync(path.dirname(filename), { recursive: true });
      fs.writeFileSync(filename, relative);
    }
    fs.mkdirSync(destinationDir);
    // Existing remote data is not deleted by an ordinary sync.
    fs.writeFileSync(path.join(destinationDir, 'keep.txt'), 'existing');
    const outside = path.join(tmpdir, 'outside');
    fs.mkdirSync(outside);
    fs.writeFileSync(path.join(outside, '000.jpg'), 'outside');
    fs.symlinkSync(path.join(outside, '000.jpg'), path.join(sourceDir, 'poet', 'linked.pdf'));
    fs.symlinkSync(path.join(outside, '000.jpg'), path.join(sourceDir, 'poet', 'work', '001.jpg'));
    fs.symlinkSync(outside, path.join(sourceDir, 'poet', 'linked-work'));

    const result = spawnSync('sh', ['tools/sync-facsimiler.sh'], {
      cwd: process.cwd(), encoding: 'utf8',
      env: { ...process.env, KALLIOPE_FACSIMILE_SOURCE_DIR: sourceDir,
        KALLIOPE_FACSIMILE_RSYNC_TARGET: destinationDir },
    });
    expect(result.status).toBe(0);
    for (const relative of approved) {
      expect(fs.readFileSync(path.join(destinationDir, relative), 'utf8')).toBe(relative);
    }
    for (const relative of [...rejected, 'poet/linked.pdf', 'poet/work/001.jpg', 'poet/linked-work/000.jpg']) {
      expect(fs.existsSync(path.join(destinationDir, relative))).toBe(false);
    }
    expect(fs.readFileSync(path.join(destinationDir, 'keep.txt'), 'utf8')).toBe('existing');
  });

});
