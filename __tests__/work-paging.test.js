import { resolveWorkPaging } from '../tools/build-static/toc.js';
import { getChildByTagName, getChildrenByTagName, loadXMLDoc, safeGetAttr } from '../tools/build-static/xml.js';

describe('work paging', () => {
  const poetId = 'tidsskrifterdk';
  const parent = { id: '1877-1878-ude-og-hjemme' };
  const doc = loadXMLDoc(`fdirs/${poetId}/${parent.id}.xml`);
  const body = getChildByTagName(getChildByTagName(doc, 'kalliopework'), 'workbody');
  const siblings = getChildrenByTagName(body, 'subwork').map(node => ({
    id: safeGetAttr(node, 'ref'), parent, has_content: true,
  }));
  const collected = { works: new Map(siblings.map(work => [`${poetId}/${work.id}`, work])) };

  it('uses the parent TOC for issue 2 instead of top-level works', () => {
    const work = siblings.find(item => item.id === '1877-ude-og-hjemme-02');
    const paging = resolveWorkPaging(collected, poetId, work, [parent]);
    expect(paging.prev.id).toBe('1877-ude-og-hjemme-01');
    expect(paging.next.id).toBe('1877-ude-og-hjemme-03');
  });

  it('stops at the first and last sibling', () => {
    expect(resolveWorkPaging(collected, poetId, siblings[0], [parent]).prev).toBeNull();
    expect(resolveWorkPaging(collected, poetId, siblings.at(-1), [parent]).next).toBeNull();
  });

  it('skips subworks without content and preserves parent order', () => {
    const works = new Map(collected.works);
    works.set(`${poetId}/${siblings[1].id}`, { ...siblings[1], has_content: false });
    expect(resolveWorkPaging({ works }, poetId, siblings[0], [parent]).next).toBe(siblings[2]);
  });

  it('retains existing top-level paging', () => {
    const works = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
    expect(resolveWorkPaging(collected, poetId, works[1], works)).toEqual({ prev: works[0], next: works[2] });
    expect(resolveWorkPaging(collected, poetId, { id: 'missing' }, works)).toEqual({ prev: null, next: null });
  });
});
