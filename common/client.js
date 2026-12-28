import * as Paths from './paths.js';

export const createURL = (path) => {
  try {
    let l = eval('document.location');
    // We're running in the browser
    return `${l.protocol}//${l.host}${path}`;
  } catch (error) {
    // We're running in node.js on the server
    return `http://localhost:${process.env.PORT ?? 3000}${path}`;
  }
};

const fetchJSON = async (path) => {
  const res = await fetch(createURL(path));
  if (res.status > 200) {
    return Promise.resolve({ error: { statusCode: res.status } });
  } else {
    return await res.json();
  }
};

export const poet = async (poetId) => {
  if (poetId == null) {
    return Promise.resolve(null);
  } else {
    return fetchJSON(`/api/${poetId}.json`);
  }
};

export const poets = async (country) => {
  // flow-disable-next-line
  return fetchJSON(`/api/poets-${country}.json`);
};

export const literaryPeriods = async () => {
  return fetchJSON('/api/literary-periods.json');
};

export const allTexts = async (country, type, letter) => {
  return fetchJSON(`/api/alltexts/${country}-${type}-${letter}.json`);
};

export const dictItem = async (dictItemId) => {
  return fetchJSON(`/api/dict/${dictItemId}.json`);
};

export const museums = async () => {
  return fetchJSON(`/api/museums.json`);
};

export const work = async (poetId, workId) => {
  const path = `/api/${poetId}/${workId}-toc.json`;
  return fetchJSON(path);
};

export const museum = async (museumId) => {
  const path = `/api/museums/${museumId}.json`;
  return fetchJSON(path);
};

export const works = async (poetId) => {
  return fetchJSON(`/api/${poetId}/works.json`);
};

export const bio = async (poetId) => {
  return fetchJSON(`/api/${poetId}/bio.json`);
};

export const mentions = async (poetId) => {
  return fetchJSON(`/api/${poetId}/mentions.json`);
};

export const keyword = async (keywordId) => {
  return fetchJSON(`/api/keywords/${keywordId}.json`);
};

export const about = async (keywordId, lang) => {
  return fetchJSON(`/api/about/${keywordId}_${lang}.json`);
};

export const text = async (textId) => {
  const path = Paths.textPath(textId).replace(/^public\//, '');
  const json = fetchJSON(`/${path}`);
  return json;
};

export const searchPath = (
  poetId,
  country,
  query = '',
  page = 0,
  keywordIds = []
) => {
  let URL =
    `/search?country=${encodeURIComponent(country)}` +
    `&query=${encodeURIComponent(query)}` +
    `&page=${encodeURIComponent(page)}`;
  if (poetId != null) {
    URL += `&poetId=${encodeURIComponent(poetId)}`;
  }
  if (keywordIds.length > 0) {
    URL += `&keyword=${encodeURIComponent(keywordIds.join(','))}`;
  }
  return URL;
};

export const search = async (...args) => {
  const res = await fetch(createURL(searchPath(...args)));
  return await res.json();
};

export const texts = async (poetId) => {
  return fetchJSON(`/api/${poetId}/texts.json`);
};
