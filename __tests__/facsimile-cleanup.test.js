import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';

const script = path.resolve('tools/facsimile-cleanup.py');
describe('targeted facsimile cleanup', () => {
  let dir,root,index,manifest;
  beforeEach(()=>{
    dir=fs.mkdtempSync(path.join(os.tmpdir(),'kalliope-cleanup-'));root=path.join(dir,'facsimiles');
    index=path.join(dir,'verified.json');manifest=path.join(dir,'delete.jsonl');
    const keep=['poet/work.pdf','poet/work/000.jpg',... [250,500,800].map(w=>`poet/work/t/000-w${w}.jpg`)];
    const others=['poet/work/t/000-w100.jpg','poet/work/t/000-w800.webp','poet/work/t/.AppleDouble/000-w100.jpg','poet/work/t/000-w999.jpg','poet/work/t/unreviewed.jpg','poet/work/t/001-w100.jpg'];
    for(const relative of [...keep,...others]){const p=path.join(root,relative);fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,relative);}
    fs.writeFileSync(index,JSON.stringify(keep.filter(p=>p.endsWith('.jpg')).map(p=>({path:p,bytes:Buffer.byteLength(p),hash:createHash('sha256').update(p).digest('hex')}))));
  });
  afterEach(()=>fs.rmSync(dir,{recursive:true,force:true}));
  const run=(...args)=>spawnSync('python3',[script,...args],{encoding:'utf8'});
  it('only removes obsolete files and their metadata when replacement outputs were verified',()=>{
    expect(run('plan',root,index,manifest).status).toBe(0);
    const plan=JSON.parse(fs.readFileSync(manifest+'.summary.json'));
    expect(plan.count).toBe(3);
    expect(fs.existsSync(path.join(root,'poet/work/t/000-w100.jpg'))).toBe(true);
    expect(run('apply',root,manifest).status).toBe(0);
    expect(fs.existsSync(path.join(root,'poet/work/t/000-w100.jpg'))).toBe(false);
    expect(fs.existsSync(path.join(root,'poet/work/t/000-w800.webp'))).toBe(false);
    for(const p of ['poet/work.pdf','poet/work/000.jpg','poet/work/t/000-w250.jpg','poet/work/t/000-w500.jpg','poet/work/t/000-w800.jpg','poet/work/t/000-w999.jpg','poet/work/t/unreviewed.jpg','poet/work/t/001-w100.jpg'])expect(fs.existsSync(path.join(root,p))).toBe(true);
  });
  it('preserves metadata reached through a symbolic directory',()=>{
    const metadata=path.join(root,'poet/work/t/.AppleDouble');
    const unreviewed=path.join(root,'unreviewed-metadata');
    fs.renameSync(metadata,unreviewed);fs.symlinkSync(unreviewed,metadata,'dir');
    expect(run('plan',root,index,manifest).status).toBe(0);
    expect(JSON.parse(fs.readFileSync(manifest+'.summary.json')).count).toBe(2);
    expect(run('apply',root,manifest).status).toBe(0);
    expect(fs.existsSync(path.join(root,'poet/work/t/000-w100.jpg'))).toBe(false);
    expect(fs.lstatSync(metadata).isSymbolicLink()).toBe(true);
    expect(fs.existsSync(path.join(unreviewed,'000-w100.jpg'))).toBe(true);
  });
  it('deletes nothing when a metadata directory becomes a symbolic link after planning',()=>{
    expect(run('plan',root,index,manifest).status).toBe(0);
    const metadata=path.join(root,'poet/work/t/.AppleDouble');
    const unreviewed=path.join(root,'unreviewed-metadata');
    fs.renameSync(metadata,unreviewed);fs.symlinkSync(unreviewed,metadata,'dir');
    expect(run('apply',root,manifest).status).not.toBe(0);
    expect(fs.existsSync(path.join(root,'poet/work/t/000-w100.jpg'))).toBe(true);
    expect(fs.existsSync(path.join(unreviewed,'000-w100.jpg'))).toBe(true);
  });
  it('deletes nothing if a replacement changes after the plan',()=>{
    expect(run('plan',root,index,manifest).status).toBe(0);
    fs.appendFileSync(path.join(root,'poet/work/t/000-w800.jpg'),'changed');
    expect(run('apply',root,manifest).status).not.toBe(0);
    expect(fs.existsSync(path.join(root,'poet/work/t/000-w100.jpg'))).toBe(true);
    expect(fs.existsSync(path.join(root,'poet/work/t/000-w800.webp'))).toBe(true);
  });
  it('rejects a changed deletion manifest before deleting anything',()=>{
    expect(run('plan',root,index,manifest).status).toBe(0);
    const lines=fs.readFileSync(manifest,'utf8').trim().split('\n');
    fs.writeFileSync(manifest,lines.reverse().join('\n')+'\n');
    expect(run('apply',root,manifest).status).not.toBe(0);
    expect(fs.existsSync(path.join(root,'poet/work/t/000-w100.jpg'))).toBe(true);
  });

  it('refuses to delete a PDF even if a manifest and its checksum were both changed',()=>{
    expect(run('plan',root,index,manifest).status).toBe(0);
    const pdf=path.join(root,'poet/work.pdf');
    const forged=spawnSync('python3',['-c',`
import os,sys,json,hashlib
root,manifest=sys.argv[1:]
s=os.stat(root+'/poet/work.pdf')
row={'path':'poet/work.pdf','stat':[s.st_dev,s.st_ino,s.st_size,s.st_mtime_ns],'target':'poet/work/t/000-w250.jpg'}
content=(json.dumps(row)+'\\n').encode()
summary=json.load(open(manifest+'.summary.json'));summary['count']=1;summary['sha256']=hashlib.sha256(content).hexdigest()
open(manifest,'wb').write(content)
json.dump(summary,open(manifest+'.summary.json','w'))
`,root,manifest],{encoding:'utf8'});
    expect(forged.status).toBe(0);
    expect(run('apply',root,manifest).status).not.toBe(0);
    expect(fs.existsSync(pdf)).toBe(true);
    expect(fs.existsSync(path.join(root,'poet/work/t/000-w100.jpg'))).toBe(true);
  });

});
