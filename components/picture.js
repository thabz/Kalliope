import Link from 'next/link';
import { useContext, useState } from 'react';
import CommonData from '../common/commondata.js';
import * as ImagePaths from '../common/imagepaths.js';
import { pictureCrop } from '../common/picture-crop.js';
import LangContext from '../common/LangContext.js';
import _ from '../common/translations.js';
import * as Links from './links.js';
import PictureOverlay from './pictureoverlay.js';
import PoetName from './poetname.js';
import Stack from './stack.js';
import { TextInline } from './textcontent.js';
import Tooltip from './tooltip.js';

const FigCaption = (props) => {
  const { picture, hideArtist = false, hideMuseum = false } = props;
  const lang = useContext(LangContext);

  let artistRendered = null;
  if (!hideArtist && picture.artist != null) {
    artistRendered = (
      <>
        <Link href={Links.poetURL(lang, picture.artist.id)}>
          <PoetName poet={picture.artist} />
        </Link>
        {': '}
      </>
    );
  }

  let remoteLink = null;
  if (picture.remoteUrl != null) {
    const tooltip = _('Se billedet på kildens hjemmeside', lang);
    remoteLink = (
      <>
        {' '}
        <Tooltip text={tooltip}>
          <a
            href={picture.remoteUrl}
            aria-label={tooltip}
            className="remote-picture-link">
            ⌘
          </a>
        </Tooltip>
      </>
    );
  }

  let museumRendered = null;
  if (!hideMuseum && picture.museum != null) {
    const name = picture.museum.name;
    if (name) {
      museumRendered = (
        <>
          {' '}
          <Link href={Links.museumURL(lang, picture.museum.id)}>{name}</Link>
          {'. '}
        </>
      );
    }
  }

  let noteRendered = null;
  if (picture.note_html != null) {
    noteRendered = (
      <TextInline
        contentHtml={picture.note_html}
        contentLang={picture.content_lang || 'da'}
      />
    );
  }

  const hasCaptionContent = picture.content_html != null &&
    picture.content_html.some(([content]) => content.trim().length > 0);
  const hasCaption = artistRendered != null || hasCaptionContent ||
    museumRendered != null || remoteLink != null;
  const hasTranscription = picture.transcription != null &&
    picture.transcription.length > 0;
  const titlepageOrdinals = ['Første', 'Andet', 'Tredje'];
  const titlepageLabel = picture.titlepageOrdinal == null
    ? 'Titelbladet'
    : titlepageOrdinals[picture.titlepageOrdinal - 1] == null
      ? `Titelblad nr. ${picture.titlepageOrdinal}`
      : `${titlepageOrdinals[picture.titlepageOrdinal - 1]} titelblad`;
  if (hasCaption !== true && noteRendered == null && hasTranscription !== true) {
    return null;
  }

  return (
    <figcaption>
      <Stack>
        {hasCaption === true ? <div>
          {artistRendered}
          {hasCaptionContent === true ? <TextInline
            inline={true}
            contentHtml={picture.content_html}
            contentLang={picture.content_lang || 'da'}
          /> : null}
          {museumRendered}
          {remoteLink}
        </div> : null}
        {hasTranscription === true ? <div className="titlepage-transcription">
          {titlepageLabel}
          {picture.titlepageWorkTitle != null ? <> til <i>{picture.titlepageWorkTitle}</i></> : null}
          {picture.titlepageWorkYear != null ? ` (${picture.titlepageWorkYear})` : null}
          {' lyder ,,'}{picture.transcription}{"''."}
        </div> : null}
        {noteRendered}
      </Stack>
      <style jsx>{`
        figcaption {
          margin-top: 8px;
          font-size: 16px;
          line-height: 1.4;
        }
        figcaption :global(a) {
          text-decoration-thickness: 0.5px !important;
        }
        figcaption :global(a.remote-picture-link) {
          text-decoration: none !important;
        }
        .titlepage-transcription {
          color: #000;
          text-decoration: none;
          white-space: pre-wrap;
        }
      `}</style>
    </figcaption>
  );
};

const ResponsivePicture = ({
  src,
  sizes,
  className,
  imgClassName = className,
  style,
  imgStyle,
  alt = '',
  width,
  onClick,
}) => {
  const sources = CommonData.availableImageFormats.map(ext => {
    const srcSet = ImagePaths.imageWidthsForSrc(src).map(width => {
      const filename = ImagePaths.thumbnailSrc(src, width, ext);
      return `${filename} ${width}w`;
    }).join(', ');
    const type = ext !== 'jpg' ? `image/${ext}` : undefined;
    return <source key={ext} type={type} srcSet={srcSet} sizes={sizes} />;
  });
  const fallbackSrc = ImagePaths.fallbackThumbnailSrc(
    src,
    CommonData.fallbackImagePostfix
  );

  return (
    <picture className={className} onClick={onClick} style={style}>
      {sources}
      <img
        className={imgClassName}
        src={fallbackSrc}
        width={width}
        style={imgStyle}
        alt={alt}
      />
    </picture>
  );
};

const Picture = ({
  pictures,
  contentLang,
  bare = false,
  imgClassName,
  hideArtist = false,
  hideMuseum = false,
  clickToZoom = true,
  startIndex = 0,
  sizes = '(max-width: 767px) 47vw, 250px',
}) => {
  const [overlayShown, showOverlay] = useState(false);
  const picture = pictures[startIndex];
  const src = picture.src;
  const alt =
    picture.content_html != null
      ? '' //Strings.trimHtml(picture.content_html)
      : 'Billede';

  let pictureClassName = '';
  if (picture.src.indexOf('-oval.jpg') > -1) {
    pictureClassName += 'oval-mask';
  }
  if (clickToZoom == true) {
    pictureClassName += ' clickable';
  }

  let clipPathStyle = {};
  let frameStyle = {};
  if (picture.clipPath != null) {
    clipPathStyle = {
      clipPath: picture.clipPath,
      WebkitClipPath: picture.clipPath,
    };
  }
  const crop = pictureCrop(picture);
  if (crop != null) {
    clipPathStyle = { ...clipPathStyle, ...crop.imageStyle };
    frameStyle = {
      ...frameStyle,
      ...crop.frameStyle,
    };
  }

  const onClick = () => {
    if (clickToZoom == true) {
      showOverlay(true);
    }
  };

  if (bare === true) {
    return (
      <ResponsivePicture
        src={src}
        sizes={sizes}
        imgClassName={imgClassName}
        alt={alt}
      />
    );
  }

  let pictureOverlay = null;
  if (overlayShown) {
    const onOverlayClose = () => {
      showOverlay(false);
    };
    pictureOverlay = (
      <PictureOverlay
        pictures={pictures}
        closeCallback={onOverlayClose}
        startIndex={startIndex}
      />
    );
  }

  return (
    <div className="sidebar-picture">
      <figure>
        <ResponsivePicture
          src={src}
          sizes={sizes}
          className={pictureClassName}
          onClick={onClick}
          style={frameStyle}
          imgClassName={pictureClassName}
          imgStyle={clipPathStyle}
          width="100%"
          alt={alt}
        />
        <FigCaption
          picture={{
            ...picture,
            content_html:
              picture.miniature_content_html ?? picture.content_html,
          }}
          hideArtist={hideArtist}
          hideMuseum={hideMuseum}
        />
      </figure>
      {pictureOverlay}
      <style jsx>{`
        div.sidebar-picture {
          margin-bottom: 30px;
        }
        figure {
          margin: 0;
        }
        :global(.sidebar-picture .oval-mask) {
          border-radius: 50%;
        }
        :global(.sidebar-picture img) {
          border: 0;
        }
        :global(.sidebar-picture img.clickable) {
          cursor: pointer;
        }
        @media print {
          figure {
            display: none;
          }
        }
      `}</style>
    </div>
  );
};

export default Picture;
export { FigCaption };
