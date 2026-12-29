import PictureOverlay from '../components/pictureoverlay.js';
import { useEffect, useState } from 'react';
import Router from 'next/router';
import { Paging } from '../components/breadcrumbs.js';

jest.mock('react', () => ({
  ...jest.requireActual('react'),
  useEffect: jest.fn(),
  useState: jest.fn(),
}));
jest.mock('next/router', () => ({ push: jest.fn() }));

describe('paging keyboard navigation', () => {
  let cleanups;
  const originalDocument = global.document;
  const originalWindow = global.window;

  beforeEach(() => {
    jest.clearAllMocks();
    global.document = Object.assign(new EventTarget(), {
      body: { classList: { add: jest.fn(), remove: jest.fn() } },
    });
    global.window = { searchFieldHasFocus: false, scrollTo: jest.fn() };
    cleanups = [];
    useEffect.mockImplementation(effect => cleanups.push(effect()));
    Paging({ prev: { url: '/previous' }, next: { url: '/next' } });
  });

  afterEach(() => {
    cleanups.reverse().forEach(cleanup => cleanup());
    global.document = originalDocument;
    global.window = originalWindow;
  });

  const press = (keyCode, options = {}) => {
    const event = Object.assign(new Event('keydown', { cancelable: true }), {
      keyCode,
      ...options,
    });
    document.dispatchEvent(event);
    return event;
  };

  it.each([[37, '/previous'], [39, '/next']])(
    'uses an unmodified arrow (%i) for adjacent content',
    (keyCode, url) => {
      expect(press(keyCode).defaultPrevented).toBe(true);
      expect(Router.push).toHaveBeenCalledWith(url);
      expect(window.scrollTo).toHaveBeenCalledWith(0, 0);
    }
  );

  it.each(['metaKey', 'ctrlKey', 'altKey', 'shiftKey'])(
    'leaves modified arrows (%s) to the browser',
    modifier => {
      for (const keyCode of [37, 39]) {
        expect(press(keyCode, { [modifier]: true }).defaultPrevented).toBe(false);
      }
      expect(Router.push).not.toHaveBeenCalled();
      expect(window.scrollTo).not.toHaveBeenCalled();
    }
  );

  it('ignores held arrows and keyup after Command is released', () => {
    press(37, { metaKey: true });
    press(37, { repeat: true });
    document.dispatchEvent(Object.assign(new Event('keyup'), { keyCode: 37 }));
    expect(Router.push).not.toHaveBeenCalled();
  });

  it('captures arrows in the overlay before paging the text', () => {
    const setIndex = jest.fn();
    useState.mockReturnValue([1, setIndex]);
    const listen = jest.spyOn(document, 'addEventListener');
    PictureOverlay({
      pictures: [0, 1, 2].map(i => ({ src: '/' + i + '.jpg' })),
      startIndex: 1,
      closeCallback: jest.fn(),
    });
    expect(listen).toHaveBeenCalledWith('keydown', expect.any(Function), true);
    const handler = listen.mock.calls[0][1];
    const stopPropagation = jest.fn();
    handler({ keyCode: 37, metaKey: true, stopPropagation });
    handler({ keyCode: 37, repeat: true, stopPropagation });
    expect(stopPropagation).not.toHaveBeenCalled();
    expect(setIndex).not.toHaveBeenCalled();
    handler({ keyCode: 37, stopPropagation });
    expect(stopPropagation).toHaveBeenCalledTimes(1);
    expect(setIndex).toHaveBeenCalledWith(0);
  });

  it('does not navigate while the search field has focus', () => {
    window.searchFieldHasFocus = true;
    expect(press(37).defaultPrevented).toBe(false);
    expect(Router.push).not.toHaveBeenCalled();
  });

  it('does not navigate after another handler has consumed the event', () => {
    const event = Object.assign(new Event('keydown', { cancelable: true }), {
      keyCode: 37,
    });
    event.preventDefault();
    document.dispatchEvent(event);
    expect(Router.push).not.toHaveBeenCalled();
  });
});
