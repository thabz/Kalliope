import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import Picture from '../components/picture.js';
import { imageWidthsForSrc } from '../common/imagepaths.js';

describe('facsimile image profile', () => {
  it('limits facsimile srcsets while retaining the other image profile', () => {
    const src = 'https://kalliope.org/static/facsimiles/poet/work/000.jpg';
    const html = renderToStaticMarkup(<Picture bare pictures={[{ src }]} />);
    expect(imageWidthsForSrc(src)).toEqual([250, 500, 800]);
    expect(html).toContain('000-w250.jpg 250w');
    expect(html).toContain('000-w500.jpg 500w');
    expect(html).toContain('000-w800.jpg 800w');
    expect(html).not.toContain('000-w100.jpg');
    expect(imageWidthsForSrc('/images/poet/p1.jpg')).toEqual([100, 150, 200, 250, 300, 400, 500, 600, 800]);
  });

});

import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import sharp from 'sharp';
import { buildFacsimileThumbnails, facsimileThumbnailOutputPath } from '../tools/build-facsimiles.js';
import { buildThumbnails } from '../tools/libs/thumbnails.js';

describe('facsimile thumbnails', () => {
  let dir, cwd;
  beforeEach(() => { dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kalliope-facsimile-')); cwd = process.cwd(); });
  afterEach(() => { process.chdir(cwd); fs.rmSync(dir, { recursive: true, force: true }); });
  const createPage = async (file, width = 120, height = 200) => sharp({create:{width,height,channels:3,background:'#ccbb99'}})
    .jpeg().toFile(file);
  it('builds only three exact-size MozJPEG thumbnails, ignores scratch/symlink inputs and invalidates changed options', async () => {
    process.chdir(dir);
    const root=path.join(dir,'facsimiles'),work=path.join(root,'poet','work');fs.mkdirSync(work,{recursive:true});
    const page=path.join(work,'000.jpg');await createPage(page,1071,1890);
    fs.writeFileSync(path.join(work,'scratch.ppm'),'residue');
    fs.mkdirSync(path.join(work,'.AppleDouble'));fs.writeFileSync(path.join(work,'.AppleDouble','001.jpg'),'metadata');
    fs.symlinkSync(page,path.join(work,'001.jpg'));
    const first=await buildFacsimileThumbnails(root);
    expect(first.generatedOutputs).toBe(3);
    expect(fs.readdirSync(path.join(work,'t')).sort()).toEqual(['000-w250.jpg','000-w500.jpg','000-w800.jpg']);
    for(const width of [250,500,800]){
      const output=path.join(work,'t',`000-w${width}.jpg`);
      const meta=await sharp(output).metadata();
      expect([meta.width,meta.height]).toEqual([width,Math.round(1890*width/1071)]);
      const expected=await sharp(page).resize({width,height:Math.round(1890*width/1071),fit:'fill',withoutEnlargement:true})
        .jpeg({quality:86,mozjpeg:true}).toBuffer();
      expect(fs.readFileSync(output)).toEqual(expected);
    }
    expect((await buildFacsimileThumbnails(root)).generatedOutputs).toBe(0);
  });

  it('invalidates an otherwise matching cache when facsimile encoder settings change', async () => {
    process.chdir(dir);
    const root=path.join(dir,'facsimiles'),work=path.join(root,'poet','work');fs.mkdirSync(work,{recursive:true});
    const page=path.join(work,'000.jpg');await createPage(page);
    const options={ widths:[250,500,800], thumbnailOutputPath:facsimileThumbnailOutputPath };
    expect((await buildThumbnails(root,null,options)).generatedOutputs).toBe(3);
    const before=fs.readFileSync(path.join(work,'t','000-w250.jpg'));
    expect((await buildFacsimileThumbnails(root)).generatedOutputs).toBe(3);
    expect(fs.readFileSync(path.join(work,'t','000-w250.jpg')).equals(before)).toBe(false);
    expect((await buildFacsimileThumbnails(root)).generatedOutputs).toBe(0);
  });

});
