# Fraktur OCR bundle contract

The contract version is `1`. Every serialized field uses snake case because
the JSON files are an external interface.

## Files

- `bundle.json`: source identity, dependency versions and stage status.
  `page_count` is the source's total page count; `prepared_page_count` is the
  number of pages actually prepared in `pages.jsonl`.
- `pages.jsonl`: one record per prepared source page and all image variants.
- `sample-plan.json` (PDF model selection only): seeded candidate pages,
  groups, rounds and expansion reasons; see Sampling.
- `runs.jsonl`: one record per OCR configuration and page.
- `comparison.json`: aggregate measurements and an optional recommendation.
- `candidates.jsonl`: pairwise OCR disagreements for visual review.
- `images/<variant>/<page-id>.png`: OCR working images.
- `ocr/<configuration>/<page-id>.*`: exact TXT and TSV recognition output.

## Stable identity

`page_id` is `page-0001`, counted from the PDF or sorted input-image sequence.
It never represents the printed page number. Consumers must use the source
mapping in `pages.jsonl` and must not derive one numbering system from another.

Every material input and output has a SHA-256 hash. `verify` fails when a file
is absent, a hash differs, a stage is incomplete or an OCR run failed.

## Sampling

Pages 1-5 are never benchmark samples. The remaining pages are divided into up
to five contiguous ranges. The page with the largest recognized non-whitespace
character count is selected from each range. A selected page below 500
characters is marked `low_density`. Fewer than five eligible pages makes the
sample status `insufficient_sample`.

`tools/select-ocr-model prepare` uses the same five ranges differently: it
draws five seeded pages (PDF SHA-256 as seed) from each range before rendering
or scouting any page, draws five more from a range without a satisfactory
page (at least 500 recognized characters), supplements a still-missing range
from the other ranges, and only then expands stepwise — finally including
pages 1-5 if the relevant interval yields too few text pages. Every round and
its reason are recorded in `sample-plan.json`, and verification replays the
plan from the PDF hash, page count and stored scout counts. The remaining
pages are prepared by `recognize` after the model selection is verified.

## Comparison

Exact CER uses NFC Unicode text with normalized line endings and ignores only a
single final newline. Normalized CER additionally folds typographic apostrophes
and quotation marks and collapses whitespace. WER uses NFC whitespace-delimited
tokens. These comparison copies never replace OCR or source text.

Without ground truth, `recommended_configuration` is always `null`.

