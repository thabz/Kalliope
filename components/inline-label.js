const InlineLabel = ({ children, editorial = false }) => (
  <span className={editorial ? 'inline-label editorial-note-label' : 'inline-label'}>
    {children}
    <style jsx>{`
      .inline-label {
        display: inline-block;
        color: #666;
        border: 1px solid #bbb;
        border-radius: 0.3em;
        padding: 0.05em 0.35em;
        font-size: 0.75em;
        line-height: 1.3;
        font-style: normal;
        font-weight: normal;
        white-space: nowrap;
        vertical-align: 0.05em;
      }
      .editorial-note-label {
        margin-right: 0.5em;
      }
      @media print {
        .inline-label {
          color: black;
        }
      }
    `}</style>
  </span>
);

export default InlineLabel;
