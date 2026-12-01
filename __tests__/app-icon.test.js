import React, { useContext } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import App from 'next/app';
import KalliopeApp from '../pages/_app.js';
import KalliopeIconContext from '../common/KalliopeIconContext.js';

const Icon = () => <img src={useContext(KalliopeIconContext)} alt="" />;

describe('initial header icon', () => {
  afterEach(() => {
    jest.restoreAllMocks();
    jest.useRealTimers();
  });

  test.each([
    ['/da/', '/images/about/kalliope-days/12-xx.jpg'],
    ['/da/?date=12-03', '/images/about/kalliope-days/12-03.jpg'],
    ['/da/?date=01-10', '/images/about/poet.jpg'],
  ])('renders the selected icon in the initial HTML for %s', async (asPath, src) => {
    jest.useFakeTimers().setSystemTime(new Date(2026, 11, 1, 12));
    jest.spyOn(App, 'getInitialProps').mockResolvedValue({ pageProps: { lang: 'da' } });
    const props = await KalliopeApp.getInitialProps({ ctx: { asPath } });
    const html = renderToStaticMarkup(<KalliopeApp {...props} Component={Icon} />);

    expect(html).toContain(`src="${src}"`);
    if (src !== '/images/about/poet.jpg') {
      expect(html).not.toContain('/images/about/poet.jpg');
    }
  });
});
