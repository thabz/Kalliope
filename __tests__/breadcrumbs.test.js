import { renderToStaticMarkup } from 'react-dom/server';
import React from 'react';
import {
  kalliopeCrumbs,
  poetsCrumbs,
  textCrumbs,
  workCrumbs,
  worksCrumbs,
} from '../components/breadcrumbs.js';

describe('breadcrumb helpers', () => {
  const poet = {
    id: 'aarestrup',
    type: 'person',
    country: 'dk',
    name: {
      firstname: 'Emil',
      lastname: 'Aarestrup',
    },
    period: {
      born: { date: '1800-12-04' },
      dead: { date: '1856-07-21' },
    },
  };

  const work = {
    id: '1838',
    title: 'Digte',
    breadcrumbtitle: 'Digte',
  };

  it('builds the base breadcrumb trail', () => {
    expect(kalliopeCrumbs('en')).toEqual([
      {
        url: '/en/',
        title: 'Kalliope',
      },
    ]);
  });

  it('builds poet breadcrumbs for persons', () => {
    const crumbs = poetsCrumbs('en', poet);
    expect(crumbs[0].title).toBe('Kalliope');
    expect(crumbs[1]).toEqual({
      title: 'Persons',
      url: '/en/poets/dk/name',
    });
  });

  it('builds work breadcrumbs with a React title', () => {
    const crumbs = workCrumbs('en', poet, work);
    expect(crumbs[crumbs.length - 1].url).toBe('/en/work/aarestrup/1838');
    expect(React.isValidElement(crumbs[crumbs.length - 1].title)).toBe(true);
  });

  it.each([
    ['Aargang 1828', 'Aargang 1828'],
    ['1828', '1828'],
    ['Digte', 'Digte (1828)'],
    ['Bind (1828)', 'Bind (1828)'],
    ['1828, Første Bind', '1828, Første Bind'],
    ['1828–1830', '1828–1830 (1828)'],
  ])('shows the year once in the work breadcrumb %s', (breadcrumbtitle, expected) => {
    const crumbs = workCrumbs('da', poet, { ...work, breadcrumbtitle, year: '1828' });
    const markup = renderToStaticMarkup(crumbs.at(-1).title);
    expect(markup.replace(/<[^>]+>/g, '').trim()).toBe(expected);
  });

  it.each([
    ['Første Bind (1893–1894)', '1893-1894', 'Taarnet', 'Første Bind (1893–1894)'],
    ['Andet Bind (1894)', '1894', 'Taarnet (1893–1894)', 'Andet Bind (1894)'],
    ['Bind (1893-1894)', '1893-1894', 'Taarnet', 'Bind (1893-1894)'],
    ['Bind (1893–94)', '1893-1894', 'Taarnet', 'Bind (1893–94)'],
  ])('keeps distinct periodical years for %s', (breadcrumbtitle, year, parent, volume) => {
    const crumbs = workCrumbs('da', poet, {
      ...work, type: 'periodical', breadcrumbtitle, year,
      parent: { id: 'taarnet', breadcrumbtitle: 'Taarnet', year: '1893-1894' },
    });
    expect(crumbs.slice(-2).map(crumb =>
      renderToStaticMarkup(crumb.title).replace(/<[^>]+>/g, '').trim()
    )).toEqual([parent, volume]);
  });

  it('does not link the poet crumb to the current works page', () => {
    const crumbs = worksCrumbs('en', poet);
    expect(crumbs[crumbs.length - 2].url).toBeUndefined();
    expect(crumbs[crumbs.length - 1]).toEqual({
      title: 'Works',
      url: '/en/works/aarestrup',
    });
  });

  it('builds text breadcrumbs including section titles', () => {
    const crumbs = textCrumbs(
      'en',
      poet,
      work,
      [
        { id: 'section-1', title: 'Del 1' },
        { title: 'Del 2' },
      ],
      { linktitle: 'Digte' }
    );

    expect(crumbs[crumbs.length - 1]).toEqual({
      title: 'Digte',
      url: null,
    });
    expect(crumbs[4].url).toBe('/en/text/section-1');
    expect(React.isValidElement(crumbs[4].title)).toBe(true);
    expect(crumbs[5].url).toBe(null);
  });
});

describe('antologitekstens navigation', () => {
  it('linker til digteren og antologiens faktiske værkside', () => {
    const crumbs = workCrumbs('da', {
      id: 'author', country: 'dk', name: { fullname: 'Digter' },
    }, { id: 'book', poet_id: 'anthology', title: 'Antologi' });
    expect(crumbs.map(crumb => crumb.url)).toContain('/da/works/author');
    expect(crumbs.at(-1).url).toBe('/da/work/anthology/book');
  });
});
