import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import sharp from 'sharp';
import { execFileSync } from 'node:child_process';
import { optimizeFacsimileJpeg, jpegMetadata } from '../tools/libs/optimize-facsimile-jpeg.js';
import { buildFacsimileThumbnails, facsimileThumbnailOutputPath } from '../tools/libs/facsimile-thumbnails.js';
import { buildThumbnails } from '../tools/libs/thumbnails.js';

describe('facsimile maintenance', () => {
  let dir, cwd;
  beforeEach(() => { dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kalliope-optimize-')); cwd = process.cwd(); });
  afterEach(() => { process.chdir(cwd); fs.rmSync(dir, { recursive: true, force: true }); });

  const createPage = async (file, width = 120, height = 200) => sharp({create:{width,height,channels:3,background:'#ccbb99'}})
    .withMetadata({ density: 300 }).jpeg({quality:100,progressive:false,optimiseCoding:false}).toFile(file);

  it('losslessly optimizes real JPEGs, preserves metadata and safely resumes on already optimized input', async () => {
    const page = path.join(dir,'000.jpg'); await createPage(page);
    const before = fs.readFileSync(page);
    const pixels = await sharp(before).raw().toBuffer();
    const result = await optimizeFacsimileJpeg(page, path.join(dir,'temp'));
    expect(result.changed).toBe(true);
    expect(result.after).toBeLessThan(result.before);
    expect(jpegMetadata(fs.readFileSync(page))).toEqual(jpegMetadata(before));
    expect((await sharp(page).raw().toBuffer()).equals(pixels)).toBe(true);
    const optimized = fs.readFileSync(page);
    await optimizeFacsimileJpeg(page, path.join(dir,'temp'));
    expect(fs.readFileSync(page)).toEqual(optimized);
    expect(fs.readdirSync(path.join(dir,'temp'))).toEqual([]);
  });

  it('preserves a PNG disguised as .jpg and builds valid JPEG thumbnails from it', async () => {
    process.chdir(dir);
    const root = path.join(dir, 'facsimiles'), work = path.join(root, 'poet', 'work');
    fs.mkdirSync(work, { recursive: true });
    const page = path.join(work, '000.jpg');
    const before = await sharp({ create: { width: 120, height: 200, channels: 3, background: '#ccbb99' } })
      .png().toBuffer();
    fs.writeFileSync(page, before);
    const result = await optimizeFacsimileJpeg(page, path.join(dir, 'temp'), {
      command: async () => { throw new Error('jpegtran must not receive PNG data'); },
    });
    expect(result.changed).toBe(false);
    expect(result.retainedReason).toBe('source-format-png');
    expect(fs.readFileSync(page)).toEqual(before);
    expect((await buildFacsimileThumbnails(root)).generatedOutputs).toBe(3);
    for (const width of [250, 500, 800]) {
      const output = facsimileThumbnailOutputPath(page, width, 'jpg');
      const { info } = await sharp(output).raw().toBuffer({ resolveWithObject: true });
      expect([info.width, info.height]).toEqual([120, 200]);
      expect((await sharp(output).metadata()).format).toBe('jpeg');
    }
  });

  it('rejects PDF content disguised as .jpg without invoking an encoder', async () => {
    const page = path.join(dir, '000.jpg'), before = Buffer.from('%PDF-1.4\nnot a raster image');
    fs.writeFileSync(page, before);
    await expect(optimizeFacsimileJpeg(page, path.join(dir, 'temp'), {
      command: async () => { throw new Error('must not invoke an encoder'); },
    })).rejects.toThrow('hverken JPEG eller PNG');
    expect(fs.readFileSync(page)).toEqual(before);
  });

  it('retains the original and clears work files if an encoder changes pixels', async () => {
    const page = path.join(dir,'000.jpg'); await createPage(page);
    const before = fs.readFileSync(page);
    await expect(optimizeFacsimileJpeg(page, path.join(dir,'temp'), {command: async (_cmd,args) => {
      await sharp(page).negate().withMetadata({density:300}).jpeg({quality:5}).toFile(args[args.indexOf('-outfile')+1]);
    }})).rejects.toThrow(/pixels|metadata/);
    expect(fs.readFileSync(page)).toEqual(before);
    expect(fs.readdirSync(path.join(dir,'temp'))).toEqual([]);
  });

  it('discards a smaller pixel-identical candidate when its metadata differs', async () => {
    const page = path.join(dir, '000.jpg'); await createPage(page);
    const before = fs.readFileSync(page);
    const result = await optimizeFacsimileJpeg(page, path.join(dir, 'temp'), {
      command: async (cmd, args) => {
        execFileSync(cmd, args);
        const output = args[args.indexOf('-outfile') + 1], data = fs.readFileSync(output);
        const comment = Buffer.from('new metadata');
        fs.writeFileSync(output, Buffer.concat([data.subarray(0, 2),
          Buffer.from([0xff, 0xfe, 0, comment.length + 2]), comment, data.subarray(2)]));
      },
    });
    expect(result.changed).toBe(false);
    expect(result.retainedReason).toBe('jpeg-metadata-change');
    expect(result.hash).toBe(result.originalHash);
    expect(fs.readFileSync(page)).toEqual(before);
    expect(fs.readdirSync(path.join(dir, 'temp'))).toEqual([]);
  });

  it('retains the original if jpegtran fails after creating a temporary file', async () => {
    const page = path.join(dir,'000.jpg'); await createPage(page);
    const before = fs.readFileSync(page);
    await expect(optimizeFacsimileJpeg(page,path.join(dir,'temp'),{command:async(_cmd,args)=>{
      fs.writeFileSync(args[args.indexOf('-outfile')+1],'partial'); throw new Error('encoder failed');
    }})).rejects.toThrow('encoder failed');
    expect(fs.readFileSync(page)).toEqual(before);
    expect(fs.readdirSync(path.join(dir,'temp'))).toEqual([]);
  });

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
