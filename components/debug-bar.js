import { createContext, useContext, useEffect, useState } from 'react';
import { debugData, debugLinks } from '../common/debug-metadata.js';

export const DebugContext = createContext(null);

const storageKey = 'kalliope.debug.';
const read = key => {
  try {
    return JSON.parse(sessionStorage.getItem(storageKey + key));
  } catch {
    return null;
  }
};
const save = (key, value) => {
  try {
    sessionStorage.setItem(storageKey + key, JSON.stringify(value));
  } catch { /* Storage is optional and large works may exceed the quota. */ }
};

async function loadXml(url) {
  // Paging can load a new document. Keep at most one source and refresh on reload.
  let source = read('source');
  if (source?.url !== url || performance.getEntriesByType('navigation')[0]?.type === 'reload') {
    const res = await fetch(url, { cache: 'no-store' });
    if (res.ok === false) throw new Error('XML: HTTP ' + res.status);
    source = { url, xml: await res.text(), root: res.headers.get('X-Debug-Root') };
  }
  const doc = new DOMParser().parseFromString(source.xml, 'application/xml');
  if (doc.querySelector('parsererror') != null) throw new Error('Ugyldig XML');
  if (url.startsWith('/api/')) save('source', source);
  return { doc, root: source.root };
}

function CopyId({ id }) {
  const [message, setMessage] = useState(null);
  async function copy() {
    try {
      await navigator.clipboard.writeText(id);
      setMessage('Kopieret');
    } catch {
      setMessage('Kunne ikke kopiere');
    }
  }
  return <button type="button" title="Kopiér id" onClick={copy} onBlur={() => setMessage(null)}>
    {id} {message ?? '⧉'}
    <style jsx>{`
      button { background: none; color: inherit; border: 0; padding: 0; font: inherit; cursor: copy; }
      button:hover { text-decoration: underline; }
    `}</style>
  </button>;
}

function format(value) {
  if (Array.isArray(value)) return value.map(format).join('\n');
  if (typeof value !== 'object' || value == null) return String(value);
  return Object.entries(value).filter(([, item]) => item != null)
    .map(([key, item]) => key + ': ' + (typeof item === 'object' ? JSON.stringify(item) : item))
    .join('\n');
}

function LocalBar(props) {
  const { kind, picture } = props;
  const parent = useContext(DebugContext);
  const { xml, file, json, lines } = debugLinks(props, parent);
  const [open, setOpen] = useState(() => read(kind === 'picture' ? 'picture' : 'open') === true);
  const [source, setSource] = useState({});
  const [index, setIndex] = useState({});
  useEffect(() => {
    if (xml == null) return;
    let active = true;
    loadXml(xml).then(data => {
      if (active === true) setSource({ ...data, xml });
    }).catch(error => {
      if (active === true) setSource({ error: error.message, xml });
    });
    return () => { active = false; };
  }, [xml]);
  useEffect(() => {
    if (lines == null) return;
    let active = true;
    fetch(lines).then(res => {
      if (res.ok === false) throw new Error('HTTP ' + res.status);
      return res.json();
    }).then(data => {
      if (active === true) setIndex({ lines, items: data.lines });
    }).catch(() => {
      if (active === true) setIndex({ lines, error: 'Tekstindeks utilgængeligt' });
    });
    return () => { active = false; };
  }, [lines]);

  const current = source.xml === xml ? source : {};
  const list = index.lines === lines ? index : {};
  const { summary, groups, raw, warning, ids } = debugData(props, current.doc, list.items);
  const toggle = () => {
    setOpen(!open);
    save(kind === 'picture' ? 'picture' : 'open', !open);
  };
  const editor = current.root == null ? null :
    'vscode://file' + encodeURI(decodeURIComponent(current.root) + '/' + file);
  const issue = current.error ?? list.error ?? warning;
  return (
    <aside aria-label="Debug">
      <div className="inner">
        <header>
          <button type="button" aria-expanded={open} onClick={toggle}>
            <strong>{open ? '▼' : '▶'} DEBUG</strong>
            <span>{kind}</span>
            {summary.map((item, i) => item == null ? null : <span key={i}>{item}</span>)}
            {issue != null ? <mark>{issue}</mark> : null}
          </button>
          {ids.length > 0 ? <CopyId key={ids[0]} id={ids[0]} /> : null}
        </header>
        {open === true ? <div className="panel" key={ids[0] ?? kind}>
          <div className="links">
            {ids.slice(1).map(id => <CopyId key={id} id={id} />)}
            {xml != null ? <a href={xml}>XML</a> : null}
            {json != null ? <a href={json}>JSON</a> : null}
            {lines != null ? <a href={lines}>Tekstindeks</a> : null}
            {editor != null ? <a href={editor}>Åbn {file} i VS Code</a> : null}
            {picture != null ? <a href={picture.src}>Billedfil</a> : null}
            {picture?.remoteUrl != null ? <a href={picture.remoteUrl}>Kilde</a> : null}
          </div>
          {Object.entries(groups).map(([label, value]) =>
            value == null || value.length === 0 ? null :
              <section key={label}><b>{label}</b><pre>{label === 'Elasticsearch' ? JSON.stringify(value, null, 2) : format(value)}</pre></section>)}
          {raw != null ? <details>
            <summary>Vis XML for &lt;{raw.nodeName}&gt;</summary>
            <pre>{new XMLSerializer().serializeToString(raw)}</pre>
          </details> : null}
        </div> : null}
      </div>
      <style jsx>{`
        aside { background: #eee; color: #333; font: 12px/1.5 monospace; border-bottom: 1px solid #ccc; overflow-wrap: anywhere; text-align: left; }
        .inner { max-width: 880px; margin: 0 auto; padding: 0 20px; }
        header, button, .links { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 16px; }
        button { flex: auto; padding: 6px 0; background: transparent; color: inherit; border: 0; font: inherit; text-align: left; }
        button, summary { cursor: pointer; }
        button:hover strong { text-decoration: underline; }
        mark { background: #ffe2a8; }
        .panel { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(245px, 100%), 1fr)); gap: 12px; padding: 10px 0; border-top: 1px solid #ccc; max-height: 60vh; overflow: auto; }
        .links, details { grid-column: 1 / -1; }
        pre { white-space: pre-wrap; margin: 0; font: inherit; }
        section, details, button { min-width: 0; }
        @media print { aside { display: none; } }
      `}</style>
    </aside>
  );
}

export default function DebugBar(props) {
  const [local, setLocal] = useState(false);
  useEffect(() => { setLocal(window.location.hostname === 'localhost'); }, []);
  return local === true ? <LocalBar {...props} /> : null;
}
