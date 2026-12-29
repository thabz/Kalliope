import fs from 'node:fs';
import { dirname, join } from 'node:path';

const copyChanged = (source, target) => {
  const data = fs.readFileSync(source);
  if (fs.existsSync(target) && data.equals(fs.readFileSync(target))) return;
  fs.mkdirSync(dirname(target), { recursive: true });
  fs.copyFileSync(source, target);
};

export function publishMetadataXml(poets, root = '.') {
  const api = join(root, 'public/api');
  const keywords = join(root, 'content/keywords');
  const output = join(api, 'keywords');
  fs.mkdirSync(output, { recursive: true });
  for (const id of poets.keys()) {
    copyChanged(join(root, 'fdirs', id, 'info.xml'), join(api, id, 'info.xml'));
  }
  for (const dir of fs.readdirSync(api, { withFileTypes: true })) {
    if (dir.isDirectory() && !poets.has(dir.name) && dir.name !== 'keywords') {
      fs.rmSync(join(api, dir.name, 'info.xml'), { force: true });
    }
  }
  const names = new Set(fs.readdirSync(keywords).filter(name => name.endsWith('.xml')));
  for (const name of names) copyChanged(join(keywords, name), join(output, name));
  for (const name of fs.readdirSync(output)) {
    if (name.endsWith('.xml') && !names.has(name)) fs.rmSync(join(output, name));
  }
}
