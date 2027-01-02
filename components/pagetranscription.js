export default function PageTranscription({ label, title, year, transcription, lang }) {
  return (
    <div className="titlepage-transcription">
      {label}
      {title != null ? <> til <i>{title}</i></> : null}
      {year != null ? ` (${year})` : null}
      {transcription != null ? (
        <>{' lyder ,,'}{lang == null ? transcription : <span lang={lang}>{transcription}</span>}{"''."}</>
      ) : null}
      <style jsx>{`
        .titlepage-transcription {
          color: #000;
          text-decoration: none;
          white-space: pre-wrap;
        }
      `}</style>
    </div>
  );
}
