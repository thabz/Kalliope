import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { TextInline } from '../components/textcontent.js';
import { htmlToXml } from '../tools/libs/helpers.js';

const collected = { texts: new Map(), keywords: new Map(), dict: new Map() };

describe('passage anchors', () => {
  it('preserves a named destination through text serialization and rendering', () => {
    const html = renderToStaticMarkup(<TextInline contentHtml={htmlToXml(
      '<span id="don-quixote">I den samme Uge</span> jeg havde afsluttet',
      collected, false,
    )} />);

    expect(html).toContain('<span id="don-quixote">I den samme Uge</span> jeg havde afsluttet');
  });

  it('keeps language spans without inventing an anchor', () => {
    const html = renderToStaticMarkup(<TextInline contentHtml={htmlToXml(
      '<span lang="es">Don Quixote</span>', collected, false,
    )} />);

    expect(html).toContain('<span lang="es">Don Quixote</span>');
    expect(html).not.toContain('id=');
  });
});
