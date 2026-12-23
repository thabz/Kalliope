import App from 'next/app';
import LangContext from '../common/LangContext.js';
import KalliopeIconContext from '../common/KalliopeIconContext.js';
import { getKalliopeIconDate, getKalliopeIconSrc } from '../common/kalliope-icon.js';

const KalliopeAppFunc = (props) => {
  const { Component, pageProps } = props;
  const { lang } = pageProps;

  return (
    <LangContext.Provider value={lang}>
      <KalliopeIconContext.Provider value={props.kalliopeIconSrc}>
        <Component {...pageProps} />
      </KalliopeIconContext.Provider>
    </LangContext.Provider>
  );
};

class KalliopeApp extends App {
  static async getInitialProps(appContext) {
    const initialProps = await App.getInitialProps(appContext);
    const search = (appContext.ctx.asPath ?? '').split('?').slice(1).join('?');
    const iconDate = getKalliopeIconDate(search);

    return { ...initialProps, kalliopeIconSrc: getKalliopeIconSrc(iconDate) };
  }

  render() {
    return <KalliopeAppFunc {...this.props} />;
  }
}

export default KalliopeApp;
