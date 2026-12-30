---
name: pdf-to-kalliope
description: Convert a complete scanned PDF into a complete, proofread Kalliope XML work with title-page assets, metadata, references, validation, and a GitHub pull request. Use whenever a user asks to import, transcribe, OCR, digitize, or convert a scanned book, poetry collection, anthology, or similar PDF into Kalliope.
---

# PDF to Kalliope

Convert a complete scanned PDF into a complete Kalliope work and, after the
required review checkpoint, deliver it as a complete GitHub pull request.

The task is not merely to extract readable text. The result must be a faithful,
complete, source-backed and validated Kalliope edition.

## Faksimilens ophav

Kontrollér hver PDF fra første side, før omslag og krediteringssider
eventuelt udelades. Se også skanningsmetadata. Registrér dokumenteret
ophav i `source/@facsimile-by` efter `docs/xml-work-format.md`.
Kontrollér forslag fra `tools/facsimile-credits` mod kilden. Vært og
uploader er ikke i sig selv belæg. Værknoten dannes automatisk.

## Scope

For an issue-based import, read the issue and its comments before deciding
what to include. Check both the GitHub parent relationship and links in the
description for a parent issue. Read the parent and its comments even when
the user supplied only the subissue. Record the issue numbers and the rules
that affect selection, identifiers, facsimiles and continuations in the
working checklist. If the issues conflict, flag the specific discrepancy
before processing the affected material.

Inventory the entire available PDF, including imperfect scans. For omitted
contributions follow the exceptions below and docs/xml-work-format.md.

The normal deliverables are:

- one complete Kalliope work XML
- every relevant poem and prose text from the publication
- complete work-level and text-level metadata
- source and page references
- exact internal source-page markers with facsimile image filenames
- a work-level declaration that page-break markup is complete
- references to existing Kalliope persons and texts
- translation and original-work relations where they can be established
- a JPEG of the title page
- a JPEG of a separate graphic front cover when one exists
- a precise PR handoff for genuine unresolved questions
- a clean, validated repository change
- a complete GitHub pull request

### Afgrænsede udgaver med lyrik og noveller

Når opgaven afgrænser udgaven til lyrik eller til lyrik og noveller, skal
hele publikationen stadig registreres i sideoversigten. Markér, hvilke bidrag
der ligger uden for udvalget. Kravene om at medtage og korrekturlæse relevante
tekster gælder inden for det aftalte udvalg.

Tilføj en redaktionel værknote i `<workhead><notes>`. Brug
standardformuleringen fra de eksisterende tidsskriftsimporter og tilpas
betegnelsen for publikationen efter behov:

```xml
<note editorial="true">Kun digtene er medtaget fra bindet. Prosaartikler, anmeldelser og andet ikke-poetisk indhold er udeladt.</note>
```

Når udgaven også indeholder noveller, angiv det i samme note. Brug fx
»Kun digtene og novellerne er medtaget fra bindet. Øvrige bidrag er udeladt.«
Hvis udgaven kun medtager nogle af novellerne, skriv »digtene og et udvalg
af novellerne«.

## Eksterne kildehenvisninger

Vis eksterne kildehenvisninger med Kalliopes krøllede kildeikon `↬`, aldrig
som tekstlinks. Brug `source/@href` til tekstens kilde; i en selvstændig
historisk eller tekstkritisk note står citationen som tekst efterfulgt af
`<a href="https://example.org/digitalisering">↬</a>`. Interne tekstlinks er tilladt.
Link aldrig direkte til digte på eksterne hjemmesider, heller ikke med et ikon.
Indsæt digtet på Kalliope og link internt, eller giv en bibliografisk henvisning
til en trykt kilde. Et link til digitaliseringen af den trykte kilde må vises
med kildeikonet. Dette gælder også originaltekster til oversættelser.

## Authority and required documentation

Before changing files:

1. Read `AGENTS.md`.
2. Read `docs/style-guide.md`.
3. Read at least:
   - `docs/xml-work-format.md`
   - `docs/titelbladsbilleder.md`
   - `docs/facsimile-korrektur.md`
   - `docs/ocr-korrektur-laerebog.md`
   - `docs/kalliope-masterplan.md`
4. Read any additional documentation to which those files refer for the
   concrete task.
5. Inspect several comparable, current works in the corpus when necessary to
   determine established Kalliope practice.

This skill defines the workflow. It does not reproduce the complete Kalliope
XML specification.

The current repository documentation and build system define the XML format.
Existing corpus files provide examples, but current documentation takes
precedence over accidental legacy practice.

The fixed `p1` and `p2` image convention in this skill is an explicit
workflow-specific requirement:

- `p1` is always the title page.
- `p2` is always the optional graphic front cover.

Do not renumber them according to their physical order in the PDF.

## Core editorial principle

**The facsimile is authoritative.**

The PDF's page images are the source of truth. OCR, existing transcriptions,
metadata, dictionaries, metre and expected stanza forms are aids only.

Create the new occurrence from the current facsimile and its fresh OCR. Do not
seed or initialize its body by copying another edition or variant. An existing
transcription may be consulted only after the source-based draft exists, for
comparison and relation detection. Never transfer its wording, punctuation,
line or stanza boundaries, leading whitespace, headings, notes, page breaks or
typography into the new occurrence without independently verifying each item
against the current facsimile.

Preserve:

- the source's wording
- historical spelling
- capitalization where textually meaningful
- punctuation
- verse lines
- stanza divisions
- physical page boundaries inside included texts
- indentation
- headings and numbering
- subtitles and supertitles
- mottoes and quotations
- footnotes and other notes
- relevant typography supported by Kalliope

Do not silently:

- modernize spelling or punctuation
- improve awkward wording
- regularize an unusual form
- merge distinct editions or versions
- omit prose because the work is primarily poetry
- trust OCR merely because it looks plausible

An unusual printed form is not an error merely because it looks strange.

**Never reconstruct text.** Do not supply missing or unreadable text from
another edition, an existing transcription, memory, inference, metre or model
generation. Marking a reconstruction in a note does not make it permissible.
Record uncertainty without inventing a reading.

### Missing facsimile pages and copyright

Apply docs/xml-work-format.md § Udeladte bidrag i ufuldstændige værker.
Continue inventory, OCR and both reviews for every publishable independent
text. Never split a text or publish gaps caused by scanning. Check another
copy of the same edition. Track unresolved omissions separately.

These exceptions override all later completion, asset and checklist steps:
deliver a mergeable PR for fully reviewed included texts, retain their quality
flags and reviewer attestation, but keep the work incomplete. Never attest
unseen pages. Only the editor identifies copyright restrictions. Do not
investigate or assess rights. Apply the editor’s explicit exclusions to texts
and images, including shared pages, uploads, sync and public links.
Report exclusions, review scope and follow-up issues explicitly.

Only if no independent text can be published, use this blocked handoff:

Preserve the work already done as incomplete and document:

- the source PDF or facsimile and its identifier or URL
- the missing printed pages or spread, with adjacent PDF page numbers and
  facsimile filenames where known
- the evidence for the gap and the affected texts
- the pages processed before stopping and the checks actually completed
- what source material is needed to resume

Still create a **draft PR** in Danish, clearly labelled as a stopped import
with missing facsimile pages. The PR is required for tracking the agent's
work; a chat status message is not a substitute. Use an existing import PR
when there is one. Keep unfinished checklist items unchecked and do not claim
READY, complete proofreading or a complete import.

If no usable XML change exists yet, add a concise Markdown report under
`docs/import-status/<poet-id>-<work-id>.md` so the PR has a reviewable change.
Do not fabricate XML or commit scratch OCR files just to create a PR.

This blocked handoff replaces the normal completion requirements in sections
19–24 and the definition of done below. Run the full repository test suite
before creating the PR, report its actual result, and retain the repository's
commit/push authorization rules and the user's existing authorization.
Do not publish incomplete facsimile assets merely to satisfy the normal
completion workflow.

## 1. Establish the repository context

Before processing the PDF:

1. Confirm the intended poet/author ID and work ID from the repository, the
   source and established naming practice.
2. Determine whether the work belongs under an existing person.
3. Check for an existing edition, duplicate work, variant or unfinished import.
4. Read comparable work XML files.
5. Determine which repository files and image directories will be affected.
6. Check `git status --short`.
7. Check required dependencies before OCR or editing begins. At minimum verify
   the repository's Node dependencies and the PDF/XML commands used by the
   chosen workflow, for example:

   ```shell
   npm install
   command -v node pdfimages pdftoppm xmllint
   ```

   Also verify every selected OCR engine, such as `tesseract`. Stop and report
   a missing required dependency immediately; do not discover it after a
   partial transcription or at the review checkpoint.

If the ordinary worktree contains unrelated changes, use an appropriate
separate worktree or otherwise ensure that unrelated changes cannot enter the
result.

Do not invent a new person or work ID before searching the corpus.

## 2. Inventory the complete PDF

Inspect the entire publication before transcription.

Record missing pages and affected texts throughout the inventory.

Create a temporary page inventory covering every PDF page. Record at least:

- PDF page number
- printed page number, when present
- stable facsimile page-image filename, for example `019.jpg`
- page type
- text or section represented
- first and last visible text
- whether the page continues from or onto another page
- transcription status
- structure-check status
- proofreading status
- unresolved questions

Useful page classifications include:

- cover
- graphic front cover
- half-title
- title page
- colophon
- dedication
- preface
- introduction
- motto
- table of contents
- poem
- prose
- notes
- correction sheet (`errata` in the review inventory)
- afterword
- advertisement
- blank page
- other

No relevant page may disappear unnoticed between PDF analysis, OCR,
transcription and XML generation.

Inspect every page for a printed correction sheet. Record each sheet as a
separate `page_type: "errata"` row in the reviewed inventory, including its
facsimile filename, even though the sheet is never a standalone Kalliope text.
Apply every relevant correction to the affected text and attach a
`<!-- Rettelsesark: corrected] printed -->` at the correction.
Register the sheet in `<workhead>` as documented in `docs/xml-work-format.md`.
If no sheet exists, register `<errata status="none"/>`. A discovered sheet that
has not been applied blocks completion and the review checkpoint.

The page inventory is working material and should normally not be committed.

### Exclude as text

Do not create Kalliope text entries for:

- advertisements
- the table of contents

Record original contents pages and subscriber lists as facsimile links
using `paratext` in the work or section head. Check the printed pages and
transcribe other eligible leaves according to `docs/xml-work-format.md`.
Keep literary dedications that are complete poems as texts.

The table of contents may be used as supporting evidence for titles, ordering,
authorship and completeness, but it is not itself included as a text.

Advertisements must be omitted.

### Include as texts

Relevant prose and paratext must never be skipped merely because the
publication is categorized as poetry.

Include, when present and textually relevant:

- introductions
- prefaces
- afterwords
- mottoes
- explanatory prose
- editorial notes
- other relevant prose or paratext

A prose introduction must be represented as its own Kalliope text according to
the current XML format. Do not reduce it to a summary or work-level note.

Dedication leaves must be transcribed as work-level notes in
`<workhead><notes><note>`, never as separate `<text>` entries. Preserve the
printed dedication's wording and punctuation; a short label such as
`Dedikationsblad: »Til min Hustru.«` may identify it. As source text, the
dedication does not receive `editorial="true"`.

Use the title page, colophon and similar pages as metadata sources even when
they are not represented as separate texts.

## 3. Extract the title page and optional graphic front cover

Identify the actual title page and determine whether the publication also has a
separate graphic front cover.

The filenames have fixed meanings and do not follow PDF page order:

- `p1` is always the title page.
- `p2` is the optional graphic front cover, even though it normally appears
  before the title page in the PDF.

Use the poet/author ID and work ID used by the Kalliope XML.

### Title page: required `p1`

Extract the title page from the PDF page image and save it as a JPEG at:

```text
public/images/<poet-id>/<work-id>-p1.jpg
```

The title page image is required for every imported work unless the source
genuinely contains no title page. In that exceptional case, explain the
limitation in the review summary and PR description; do not add a work note
for this handoff information.

The JPEG must represent the printed title page itself. Do not generate it from
the PDF's OCR layer. Use `$prepare-kalliope-titlepage` and follow
`docs/titelbladsbilleder.md` to classify the source, straighten the text,
remove scanner background, preserve the complete physical page and produce the
QA report. Work on a scratch candidate and promote it to the final `p1` path
only after the skill reports `pass`. A result marked `manual-review` must not
overwrite an existing image.

Reference the image from the work header using the current Kalliope image
format. The established title-page type is `titlepage`; follow
`docs/xml-work-format.md` and comparable current works for the complete markup.

The XML normally references the basename:

```xml
<picture type="titlepage" src="<work-id>-p1.jpg">
  <transcription>Den trykte ordlyd / linje for linje.</transcription>
</picture>
```

Use current repository conventions for `primary`, captions and other
attributes.
Transcribe the complete readable title-page text in `<transcription>` using
`/` and `//` as described in `docs/xml-work-format.md`. The picture caption
is optional and must not repeat the transcription.

### Graphic front cover: optional `p2`

Some publications contain a separate, visually designed cover before the title
page. It may use illustration, ornament, decorative typography, special paper
or colour.

When a genuine separate graphic front cover exists, extract it as a JPEG and
save it at:

```text
public/images/<poet-id>/<work-id>-p2.jpg
```

Preserve colour when the source is coloured. For `p2` and every other scanned
full-page graphic shown on the work page, run `$prepare-kalliope-titlepage`
separately as for `p1`. Check the design visually and promote only on QA
`pass`, using each image's own destination. Never remove stamps from these
graphics.

Reference it from the work header using the current Kalliope image format. The
established type for a front cover is `frontpage`:

```xml
<picture type="frontpage" src="<work-id>-p2.jpg">
  ...
</picture>
```

Editorial captions may contain verified facts only. Omit descriptions and
interpretations of the image. Leave the caption empty when there are no
additional facts to record.

Do not create `p2` merely because the PDF contains an additional preliminary
page. It must be a genuine cover or a clearly distinct graphic presentation of
the publication.

Do not swap `p1` and `p2` to match the source order. For example:

```text
PDF page 1: graphic front cover  -> <work-id>-p2.jpg
PDF page 3: title page           -> <work-id>-p1.jpg
```

### Transcribe the title page

Transcribe the title page's bibliographic content into the work header using
the current Kalliope format and comparable corpus examples.

Extract all responsibly supported information, including where present:

- full title
- subtitle
- author name
- translator or editor
- edition statement
- publication place
- publisher
- printer
- publication year
- motto or attribution when relevant
- other bibliographically meaningful wording

When the title page is printed in all capitals, do not mechanically preserve
all-caps typography in XML metadata or the title-page caption. Convert it to
ordinary readable capitalization while preserving:

- the exact wording
- historical spelling
- names
- punctuation
- bibliographic information

Use linguistic judgment. Do not blindly apply title case to every word.

This capitalization normalization applies to title-page metadata and its
bibliographic transcription. It does not authorize modernization of poems,
prose or quoted source text elsewhere in the work.

## Mandatory draft and proofreading lifecycle

Treat generated XML as a draft. `txt2xml` MUST emit `status="incomplete"` and
MUST NOT emit `<quality>` or any proofreading flag. Do not mark a PDF import
complete from transcription, OCR agreement, one proofreading pass or passing
tests alone.

Use this lifecycle:

1. The producer creates and edits the draft while it remains `incomplete`.
2. The producer performs the first full page-by-page facsimile proofreading.
   Afterward each included text may receive `korrektur1,kilde,side`; the work
   remains `incomplete`.
3. A different model or session reviews every relevant page read-only. There
   is exactly one XML editor; the independent reviewer reports findings and
   does not edit the XML.
4. The editor fixes findings. The independent reviewer rechecks each fix.
   `fixed` is unresolved; only `verified`, `rejected` or `withdrawn` is final.
5. Record that all OCR, page, stanza and indentation candidates were assessed
   against the facsimile. Run XML and repository tests.
6. Only after the final review passes, add `korrektur2`, set the work to
   `complete`, and add the independent reviewer's model attestation to
   `<workhead>` as documented in `docs/xml-work-format.md`. Rerun tests and
   create the frozen checkpoint from this final state.

The published attestation contains only `model` and an ISO 8601 `datetime`
with timezone. Do not add a hash, sidecar reference or automatic invalidation
metadata to it. Preserve older attestations when a later model adds another.

Before starting the independent review, read
[Modeloplysninger ved korrekturattestation](references/model-attestation.md)
and ask the reviewer to report the model and completion time with timezone.
Use the exact model if available, otherwise the documented model family.
Use `model="unknown"` if the name is unavailable or cannot be published.
Missing model details alone must never block attestation or completion.
Still verify the independent review, its scope, outcome and completion time.

### Coordinating a volume across fresh contexts

For large imports, follow the single-volume and workload rules in
`AGENTS.md`. The coordinator keeps the scope of the whole assignment and
tracks progress outside the conversation. Use the existing page inventory,
findings register and review checkpoint below. Keep a short record of the
active volume, assigned ranges, outstanding checks and next action alongside
them. Update it at handoffs and consult it after context compaction.

- Start each delegated task with a fresh context when available. Give the
  agent the issue, worktree, source and page mapping, relevant instructions,
  precise scope, editing permissions and expected output. Assign one owner
  to local processing so overlapping queues cannot start.
- Keep page images and full OCR logs with the agents inspecting them. Ask
  for a short account of coverage, findings with page references, unresolved
  questions and paths to evidence. Inspect disputed readings directly.
- Give the independent reviewer the draft and facsimiles without the
  producer's preferred readings. If splitting the review, cover every page
  and assign responsibility for text spanning range boundaries. Keep the
  reviewer read-only and have the same reviewer recheck corrections.
- Before moving on, reconcile the ranges and findings against the current
  XML, verify the checkpoint and check the requested deliverables. Record
  any concrete blocker and continue independent work under `AGENTS.md`.

If delegation is unavailable, retain the same records and arrange the
independent pass in a different session or model as required above.

## 4. Ignore the PDF's existing OCR layer

The PDF may contain an OCR text layer, but it is known to be unreliable.

Do not use that layer as:

- the primary transcription
- the authoritative reading
- the source of line or stanza boundaries
- evidence that a page has been fully processed

It may be inspected for diagnostics or discrepancy detection, but it must not
replace fresh OCR from the page images or direct visual proofreading.

## 5. Produce fresh OCR from the page images

Follow `docs/facsimile-korrektur.md` when extracting embedded images or
rendering PDF pages.

Before full OCR, follow `docs/ocr-modelvalg.md` and run
`tools/select-ocr-model prepare SOURCE.pdf SCRATCH`. Visually transcribe and
verify the complete sampled pages from the images independently of any OCR.
Run `select`, then `recognize` with the same PDF and scratch directory.
Keep the verified report and its inputs until the review checkpoint.
Never choose a primary engine by name, font, date, confidence or prior use.

For historical Danish Fraktur, use `$prepare-fraktur-ocr` before transcription
to create a separate supplementary scratch bundle with cleaned image variants, distributed
text-dense benchmark pages and separate Tesseract readings. Consume its TXT and
TSV files as OCR evidence while retaining the bundle's page IDs and hashes. Do
not copy its sampling heuristic into this skill, infer layout from its TSV
coordinates or treat its recommended configuration as source authority.

Render the page images used as OCR input at 300 DPI. This requirement applies
to OCR working images, not to the published facsimile extraction: generate the
published facsimiles with the repository's ordinary facsimile tool and its
established extraction policy.

Maintain an explicit mapping between:

- printed page
- PDF page
- extracted or rendered image filename

Never assume that these numbers are identical.

Perform at least two meaningfully different OCR passes or recognition
strategies on every relevant textual page. Suitable differences include:

- different OCR engines
- different page-segmentation modes
- different layout assumptions
- an OCR pass plus an independent visual transcription pass

When using Tesseract, different PSM modes may provide useful complementary
readings. Prefer genuinely independent recognition methods when practical.

Keep OCR results separate so that disagreements can be detected.

Use OCR to:

- create transcription candidates
- locate likely omissions
- find suspicious characters and words
- compare readings
- detect missing or duplicated lines
- prioritize visual inspection

Do not use OCR blank lines as proof of stanza boundaries.

Multiple OCR passes may share the same error. Agreement raises confidence but
does not overrule the facsimile.

Keep generated page images, OCR outputs, crops and reports in a clearly
contained scratch location. They must not enter the pull request unless the
repository explicitly requires a particular generated asset.

### Fraktur-OCR profile

For historical Danish Fraktur, run the side-aware OCR candidate audit in
addition to the ordinary checks:

```shell
node .agents/skills/pdf-to-kalliope/scripts/audit-ocr-candidates.js \
  path/to/work.xml path/to/inventory.jsonl > /tmp/<work>-ocr-candidates.jsonl
```

Use its Fraktur profile to prioritise visual inspection of likely recognition
errors, especially long-s and related `f`/`s` readings, `c`/`e`, `æ`/`a`/`e`,
`ø`/`o`, `oe`/`aa` and `skj`/`sj` confusions, inserted spaces, digits or
symbols inside words, broken quotation marks and duplicated lines. It also
flags recurring word-shaped signals such as `forst`/`først` and `gjor`/`gjør`.

The audit produces candidates only. Never apply its readings as global
substitutions. Historical forms such as `høi`, `skiøn`, `kiær`, `giøre` and
`maaskee` may be correct in the source, and a modern spelling or dictionary
cannot overrule the facsimile. Check the complete local context, capitalization,
word boundary and printed glyph before changing XML. If the facsimile does not
settle the reading, preserve the uncertainty in a finding and the PR handoff
rather than guessing.

The detailed general rules for facsimile proofreading, stanza structure,
indentation and page coverage remain in `docs/facsimile-korrektur.md` and
`docs/ocr-korrektur-laerebog.md`; consult those documents instead of duplicating
their full procedures here.

Plain OCR output is never evidence for horizontal layout. This applies equally
to Fraktur and Antiqua: fresh OCR may help locate lines, but indentation must be
determined from the page image. OCR coordinates or bounding boxes may identify
candidates only and cannot overrule the facsimile.

## Auditable side and review records

Before editing the transcription, create two machine-readable scratch files:

```shell
node .agents/skills/pdf-to-kalliope/scripts/build-page-inventory.js \
  fdirs/<poet>/<work>.xml /tmp/<work>-pages.jsonl
touch /tmp/<work>-findings.jsonl
```

The inventory contains one JSON object per printed page with the text ID,
printed page, facsimile filename, first and last transcribed line, expected
transition (`text-start`, `pb` or `pb-within-word`), review status, reviewer
and disposition. The generated rows are a starting point, not source evidence:
compare every row with the facsimile, correct its anchors and facsimile mapping,
then set `status` to `reviewed`. A page that starts a new `<text>` remains an
explicit `text-start` exception and must not acquire a synthetic `<pb>`.

These files and commands are process-neutral. They do not depend on a specific
agent runtime or a particular agent. The producer can use them during the first pass,
but the completion checkpoint requires every page to be assigned to a reviewer
whose stable ID differs from the producer ID. Coordination messages are
outside the data contract. When the session provides agent tools for
coordination, use them to report blockers, decisions and review milestones to
the coordinator, but do not make any audit command depend on those tools.

During distributed review, designate exactly one XML editor. All other
reviewers work read-only and add findings to the shared contract through the
coordinator or another serialized update path. Never allow concurrent XML
writers.

Record every review finding as one JSONL object. Each object MUST have a stable
`id`, `batch`, `reviewer`, `text_id`, `printed_page`, `facsimile`, stable
`anchor`, `severity`, `description`, `status`, `disposition`, `evidence` and
the commit or diff `snapshot` it concerns. Legal statuses are `open`, `fixed`,
`rejected`, `withdrawn` and `verified`. Never delete withdrawn findings; retain
the withdrawal reason and evidence. Validate the register with:

```shell
node .agents/skills/pdf-to-kalliope/scripts/findings-register.js validate \
  /tmp/<work>-findings.jsonl
```

The command exits unsuccessfully for malformed records or any `open` or
`fixed` finding. A `verified` finding requires `verified_by`.
Use the `status` subcommand to make an auditable status transition instead of
rewriting IDs:

```shell
node .agents/skills/pdf-to-kalliope/scripts/findings-register.js status \
  /tmp/<work>-findings.jsonl FINDING-ID fixed \
  'Rettet mod facsimilet' 'facs 019.jpg, før/efter ...' DIFF-SHA

node .agents/skills/pdf-to-kalliope/scripts/findings-register.js status \
  /tmp/<work>-findings.jsonl FINDING-ID verified \
  'Genkontrolleret mod facsimilet' 'facs 019.jpg, rettelsen stemmer' \
  DIFF-SHA REVIEWER-ID
```

After each editing batch, run the semantic page audit against the independently
reviewed inventory:

```shell
node .agents/skills/pdf-to-kalliope/scripts/audit-pagebreaks.js \
  fdirs/<poet>/<work>.xml /tmp/<work>-pages.jsonl
```

It checks complete page coverage, exact text-start exceptions, the first and
last line assigned to each page, marker type, printed page and facsimile. It
therefore detects a missing or duplicate transition, a marker on the wrong
page, lines left on the preceding page, and a marker that wrongly splits or
fails to preserve a word. The inventory is the facsimile-backed semantic
contract; generating it from the same bad XML and accepting it without visual
review is not an audit.

Run the side-aware historical OCR profile as a separate candidate pass:

```shell
node .agents/skills/pdf-to-kalliope/scripts/audit-ocr-candidates.js \
  fdirs/<poet>/<work>.xml /tmp/<work>-pages.jsonl \
  > /tmp/<work>-ocr-candidates.jsonl
```

It reports stable anchors with text ID, printed page and facsimile for OCR
symbols such as `{ } % $`, an `Image` token, digits inside words, suspicious
internal spaces, long-s substitutions, adjacent duplicate lines, punctuation
without spacing and implausible singleton characters. Every candidate still
requires direct facsimile review.

## 6. Segment the publication before final transcription

Determine the publication's complete logical structure before considering the
XML complete.

Identify:

- work title and bibliographic hierarchy
- sections and subsections
- each text's beginning and end
- poem titles and titleless poems
- prose texts
- text order
- subtitles and supertitles
- mottoes
- author and translator attributions
- printed numbering
- page ranges
- continuations across page boundaries
- every internal source-page boundary and its facsimile image filename
- notes attached to a complete text
- footnotes attached to specific passages

For every included text, inspect its first source page directly and make a
separate heading check before finalizing the segmentation. Account for every
printed heading line in its original order and classify it by function:

- lines above the principal title as `suptitle`
- the principal title as `title`
- lines below it as `subtitle`
- multiple printed lines in one supertitle or subtitle as separate `line`
  elements

Follow the source-based title-structure rule in `docs/xml-work-format.md`.
Preserve wording, historical spelling, inflection, punctuation and line order.
Never concatenate, reorder, paraphrase or grammatically normalize heading
lines to produce a clearer, shorter or more distinctive catalogue title. The
table of contents is supporting evidence only and cannot overrule the heading
on the text's own first page. A heading for an internal division belongs in the
body using the documented heading structure rather than being promoted into
the text metadata. Record a finding for the PR handoff when the hierarchy
cannot be established safely; do not resolve uncertainty by inventing a title.

Check both the first and last relevant page directly. A presumed page range or
table of contents may be wrong.

Do not let a new physical page create a false text, stanza or paragraph
boundary.

For every proposed new `<text>`, record positive source evidence that a new
logical text begins. A printed title or number is direct evidence. A titleless
poem needs a corroborating contents entry, an unmistakable printed division or
other explicit structural evidence; a page break, large top margin or
capitalized first verse is not enough. When a poetry page begins without a
printed heading, first test whether it continues the preceding poem: compare
metre, stanza length, typography, syntax and the preceding page's ending. Do
not manufacture a catalogue title from the first verse merely because OCR or
page inventory treated the page as a separate block.

As a final segmentation audit, inspect every `<text>` boundary in source order
and answer both questions from the facsimile: what visibly ends the preceding
text, and what positively begins the next one? An unsupported answer on either
side is an open finding; merge or split only from source evidence.

### Føljetoner i indbundne tidsskrifter

Placér hver novelle og hvert føljetonafsnit under det nummer, hvor det er
trykt, i kildens rækkefølge. Saml ikke afsnittene som et selvstændigt værk
ved siden af numrene. Kontrollér afsnitsgrænser, nummerplacering og samlet
antal mod facsimilerne; interne kapitler og indlejrede digte tælles ikke
som separate føljetonafsnit.

Tilføj en redaktionel note i hvert afsnits `<head><notes>` med
`editorial="true"`. Brug faktisk antal og direkte interne tekstlinks til
naboafsnittene. Eksempler for en føljeton med fem afsnit:

- Første: »Der er 5 afsnit i alt. Føljetonen fortsættes i nr. 2.«
- Mellemliggende: »Der er 5 afsnit i alt. Forrige afsnit: nr. 2. Næste afsnit: nr. 4.«
- Sidste: »Der er 5 afsnit i alt. Føljetonens sidste afsnit. Forrige afsnit: nr. 4.«

Nummerangivelserne er links til de konkrete afsnit, også når der er spring
mellem numrene. Noveller i ét afsnit får ingen føljetonnote. Bevar kildens
overskrifter, tekst og noter; tilføj ikke links i brødtekst eller undertitler.
Kontrollér gensidige nabolinks, antal, rækkefølge og fravær af dubletter.

Ved oversættelser skal den danske tekst knyttes til den dokumenterede
oversætter, mens originalforfatteren forbindes gennem originalrelationen.
En oversættelsesrelation alene korrigerer ikke tekstens effektive `author`.
Ved uafklarede danske bidragydere, herunder oversættere, bruges
`anonym1800dk`; bevar den trykte navne- eller oversætterangivelse i
kildemetadata. Opret ikke en ukendt personpost til
signaturen, og erstat den ikke med en gættet identitet. Tilføj i forlægsnoten
»Oversættelsen er signeret „A. B.“.« med kildens faktiske signatur, som i
`anonym1800dk20261101801`. Hvis originalen ikke er identificeret, står
signaturoplysningen i en selvstændig redaktionel note.

## 7. Create the complete Kalliope XML

Create one complete work XML according to `docs/xml-work-format.md` and related
current documentation.

Do not deliver a collection of loose poem files.

Include every relevant text in source order.

Use `<epigraph>` only for literary mottoes, including mottoes before internal
scenes or at the end of a text. Embedded poems and verse quotations use
`<poetry>`; prose quotations use `<prose>`. Alternate these sibling blocks
within the same `<body>` when prose contains verse. Quotation status or
indentation alone does not make a passage an epigraph.

Fill all fields that can be responsibly established from:

- the publication itself
- existing Kalliope data
- reliable bibliographic sources
- reliable external sources when necessary

Actively determine, as applicable:

- root work attributes
- work ID and author ID
- work title and subtitle
- publication year
- source and facsimile metadata
- the `<pagebreaks/>` completeness declaration in the work header
- title-page and cover pictures
- section structure
- text IDs
- text titles
- first lines
- language
- page ranges
- dates
- authorship
- translator and original author
- notes
- relations to existing texts
- relevant keywords and person references
- status and completeness

Do not leave metadata absent merely because finding it requires a corpus
lookup.

Do not fabricate metadata when no responsible answer exists. Document the
unresolved editorial question in the PR handoff.

Titles and first lines must remain free of XML markup when the current format
requires plain text.

### Numbered poems without a title

A simple number alone is not a usable text title. When a poem has only a
number instead of a printed title, use the number as a `<num>` prefix followed
by the poem's first line inside `<title>`. Always put a period after the
number inside `<num>`, for example `<num>1.</num>`. Keep `<firstline>` as plain text.
For example, `aarestrup2026102002` must use:

```xml
<title><num>1.</num>En deilig Aften, stille, sølvklart Vandet</title>
<firstline>En deilig Aften, stille, sølvklart Vandet</firstline>
```

Apply this rule to every such poem in the work, including numbered sequences
inside sections; never leave `<title>1</title>` or an equivalent bare number.

Title metadata must also omit terminal punctuation. Remove a final period,
comma, colon, semicolon, question mark or exclamation mark from `title` and its
index, table-of-contents, link and breadcrumb variants even when it appears in
the printed heading. This normalization does not apply to subtitles,
supertitles or the diplomatic body transcription, whose source punctuation
must still be preserved. Follow `docs/xml-work-format.md` for the complete list
of affected title fields.

### Facsimile links start at the text; preceding plates are text pictures

A text's facsimile link must always open on the physical page where its text
begins, never on a preceding illustration, portrait or decorative title plate.
Set `head/source/@facsimile-pages` to that first text page and the last text
page. Keep `source/@pages` tied to the printed text pagination. When using an
inherited offset instead of an explicit interval, verify that it resolves to
exactly the same first text page. Facsimile intervals are one-based; page-image
filenames and `pb/@facs` are zero-based.

If a printed picture belonging to the text occurs before its first text page,
extract it as a local JPEG under `public/images/<source-poet-id>/` and attach
it in the text's `head/pictures` as `<picture type="illustration" src="...">`.
Check the association and orientation against the scan; rotate the extracted
copy as needed. Preserve the original facsimile images. Do not expand the
text's facsimile interval to include the plate.

Do not add a separate text picture when the illustration is on a page that
also contains the text: the facsimile already shows both. For an unnumbered
plate, describe its position relative to the next printed text page, rather
than presenting its PDF/image index as a printed page number. Verify the first
facsimile image and every preceding text picture directly before handoff.

## 8. Encode every internal source-page break

Preserve every physical source-page transition that occurs inside an included
text body with a Kalliope `<pb>` marker.

After all included bodies have been checked, the work header MUST contain:

```xml
<pagebreaks/>
```

This is a completeness declaration. It means that every internal page boundary
has been considered and encoded where applicable. It does not mean that the XML
contains at least one `<pb>`. If every poem and prose text fits on one source
page, the work still requires `<pagebreaks/>` even though it has no `<pb>`
elements.

At each internal transition, place the marker at the exact beginning of the new
source page:

```xml
Last verse line on printed page 11
<pb n="12" facs="019.jpg"/>First verse line on printed page 12
```

The attributes have distinct meanings:

- `n` is the printed number or label of the new page. Omit it when the page has
  no printed label.
- `facs` is REQUIRED and contains only the stable filename of the facsimile
  image for the new page, never a path. Kalliope's generated page images are
  zero-based and use three digits, so PDF page 20 is `019.jpg`.

Take both values from the verified page inventory. Never derive `facs` from the
printed page number or put the PDF page number in `n`. Verify that the filename
is the one produced for that PDF page by the repository's facsimile workflow.

If the page changes inside a verse line, prose sentence, word, quotation, note
or other continuous passage, place `<pb>` inline at the exact point. If it
changes between verse lines or stanzas, prefix the first content on the new page
with `<pb>`; never put the marker on an XML line of its own. The marker is
zero-width semantics. It must not create a verse line, blank line, stanza,
paragraph or text boundary.

When the first line on the new page is indented, put the indentation after the
page marker: `<pb n="12" facs="019.jpg"/>    Indented line`. Never encode it as
`    <pb n="12" facs="019.jpg"/>Indented line`; the indentation belongs to the
new page's line, while `<pb>` must precede its first rendered whitespace or
character. Audit this ordering explicitly whenever indentation is corrected at
a page boundary.

Do not insert `<pb>` merely at the beginning or end of each `<text>` to repeat
its `<source pages="...">`. A page transition between two separate text entries
is not internal to either body and therefore does not receive a marker.

Write every text-level `source/@pages` as one full page label or a closed,
nondecreasing interval. Expand bibliographic abbreviations before writing XML:
use `102-108`, never `102-08`, and never leave an open value such as `106-`.

Across the complete work in document order, Arabic `pb/@n` values and numeric
`pb/@facs` filenames must never decrease. Gaps are valid because transitions
between separate text entries do not receive markers. Roman `n` labels are not
part of the machine ordering check.

Use `ignore-tests="pagebreak-count"` on one text only when a documented
pagination anomaly makes a legal page interval differ from the number of
internal body transitions. Never use it to permit an abbreviated, open or
decreasing `pages` value. The exception does not relax marker placement,
`facs`, or ordering requirements. Put it on the work only when the anomaly
applies throughout the publication.

The page marker does not affect public rendering, but it must remain in the
source XML for structural analysis, including detection of stanza continuations
and physical line wrapping.

After the final XML has been assembled, run the targeted page-break test:

```shell
npm test -- --runInBand --runTestsByPath __tests__/corpus/pagebreaks.test.js
```

This test reads the serialized XML and rejects a `<pb>` that ends an XML line.
Every marker must prefix the first text or inline element on its new source page
on that same XML line. A clean stanza analysis does not replace this check,
because stanza analysis may remove page-break markup before counting lines.
Rerun the test after every later change that can move `<pb>` elements or alter
body whitespace.

## 9. Reconstruct verse lines correctly

OCR line wrapping is not poetic structure.

Determine actual verse lines from:

- the facsimile
- typography and indentation
- grammatical and textual continuity
- neighbouring stanzas
- metre and rhyme as supporting evidence
- recurring structural patterns

A verse line that is physically wrapped because it does not fit the printed
measure must be rejoined to the line to which it belongs.

Do not preserve a page-width wrap as a new verse line.

Pay particular attention to:

- long wrapped verse lines
- short indented lines
- page breaks inside a line or stanza
- stanza numbers
- section numbers
- headings mistaken for verse
- running headers and page numbers
- ornamental separators
- dropped or duplicated OCR lines

Transcribe an ornamental separator only when it separates content inside a
poem. Never transcribe an ornament printed after the poem's final verse; in
particular, do not add `---` or other ornament markup immediately before
`</poetry>`.

Check the scan for a single star, multiple ornaments or a single triangle
split across OCR lines. Use `<asterism/>` for ⁂ and variant="raised",
"lowered" or "flat" for spaced triples according to the middle star.
Keep each group on one line with exactly one blank line on each side.
Follow docs/xml-work-format.md for local, sourced spacing exceptions.

### Use stanza structure as a diagnostic

Determine the dominant stanza pattern when the poem has one.

After initially structuring each poem, you MUST run the bundled stanza analysis
with a temporary JSON file containing only that poem's body:

```json
{
  "body": "First verse line\nSecond verse line\n\nNext stanza"
}
```

```shell
node .agents/skills/pdf-to-kalliope/scripts/analyze-stanzas.js /tmp/poem.json
```

Inspect every reported candidate against the facsimile. Run the analysis again
after changing stanza boundaries. Do not consider a poem structurally checked
until this command has been run and every candidate has been resolved against
the facsimile. The report is diagnostic only: a candidate may be a legitimate
irregularity, and `no_candidates`, `no_stable_pattern` or
`insufficient_evidence` does not prove that the transcription is correct.

If nearly every stanza contains four verse lines, a transcription showing a
one-line stanza followed by a three-line stanza is a strong error candidate.

Likewise, an unexplained eight-line stanza may be two accidentally joined
four-line stanzas.

Use this pattern only to find places requiring inspection. Never change a
structure solely to make the counts regular.

Some poems are intentionally irregular. The facsimile remains authoritative.

Resolve every stanza-boundary candidate before using indentation results. A
missing boundary can hide a repeated indentation profile by combining two
stanzas. After correcting or explicitly rejecting all stanza candidates, build
fresh input from that reviewed structure and run the bundled indentation
analysis while preserving every leading space and every blank stanza separator:

```shell
node .agents/skills/pdf-to-kalliope/scripts/analyze-indentation.js /tmp/poem.json
```

The optional JSON field `page_breaks` contains the one-based verse-line numbers
that begin a new facsimile page. Add it when the page mapping is known. Keep
numbered division headings such as `<nonum><center>II.</center></nonum>` in the
body so the tool can assess each division separately. Remove other metadata and
non-verse lines from the temporary input.

Inspect every reported indentation candidate against the facsimile. A uniform
offset at a page break is suspicious, but a new numbered division may
legitimately use its own indentation profile. Rerun the analysis after changing
indentation. For a stanza mismatch, compare every item in `mismatches` with the
facsimile and record the disposition. The report is diagnostic only; a stable
profile or no candidates does not prove that indentation is correct.

`no_stable_pattern` is not a passing result for a reviewed poem. First confirm
that stanza boundaries are correct and rerun the analysis. If the status
remains, record a finding with the facsimile-based indentation assessment and
resolve it as a genuine irregularity or a corrected transcription. Never accept
the status merely because the analyzer emitted no line-level candidates.

Continue structural analysis across page breaks. A page break is not in itself
a stanza break.

At a page boundary, the absence of a visible inter-stanza gap is not evidence
that the stanza continues: the page layout may conceal the gap. Compare both
pages together and assess complete verse lines, syntax, rhyme and repeated
indentation. Establish a boundary from converging source-based evidence;
equalizing stanza lengths alone is insufficient. Record the reasoning when a
page boundary conceals the spacing. Exclude catchwords (Danish: kustoder) from
the verse text: they repeat the next page's opening word and indicate neither
the presence nor the absence of a stanza boundary.

### Rerun structural analysis from the final XML

The first analysis performed during transcription is not the final check.
After the complete work file has been assembled, page breaks and blank lines
have been inserted, and all manual or automated rewrites are finished, extract
each poem body again from the final serialized XML into fresh temporary JSON.
Run both `analyze-stanzas.js` and `analyze-indentation.js` on every poem.

Check every candidate from this final run against the facsimile and either fix
it or document why the deviation is intentional. If the XML changes after the
final run—including restoration, bulk replacement, formatting, or moving a
`<pb>` element—the results are stale, and both analyses must be rerun on the
new final file. Include the final results in the review checkpoint.

Keep headings, stanza numbers and decorative lines separate from numbered verse
lines using the XML structures documented by the repository.

Use the bundled whole-work wrapper for the final run instead of manually
omitting poems:

```shell
node .agents/skills/pdf-to-kalliope/scripts/analyze-whole-work.js \
  fdirs/<poet>/<work>.xml /tmp/<work>-tsv \
  > /tmp/<work>-structure.json
```

The wrapper extracts every `<poetry>` block from the final XML, invokes both
existing analyzers, preserves text ID and page range, aggregates all candidates
and flags a very long block with no stanza boundaries. When a TSV directory is
given, it first separates verse lines from page equipment and then also runs
both geometry analyzers. Resolve every reported candidate in the findings
register.

### Use OCR geometry before visual structure review

Generate positioned OCR for each poetry page. Tesseract TSV is the supported
raw interchange format. Keep at least two meaningfully different variants and put
them below one directory; each filename must contain its three-digit facsimile
number, for example `055.psm3.tsv` and `055.psm6.tsv`:

```shell
tesseract PAGE.jpg stdout -l dan --psm 3 tsv > /tmp/<work>-tsv/055.psm3.tsv
tesseract PAGE.jpg stdout -l dan --psm 6 tsv > /tmp/<work>-tsv/055.psm6.tsv
node .agents/skills/pdf-to-kalliope/scripts/prepare-poetry-geometry.js \
  WORK.xml /tmp/<work>-tsv > /tmp/<work>-geometry-input.json
node .agents/skills/pdf-to-kalliope/scripts/analyze-whole-work.js \
  WORK.xml /tmp/<work>-tsv > /tmp/<work>-structure.json
```

`prepare-poetry-geometry.js` is the required whole-work preprocessing step. It
maps XML verse lines to facsimile pages, selects the best OCR variant with a
monotonic text alignment, joins physical wraps into one logical verse line and
explicitly excludes page numbers, headings, author signatures, `<right>`
attributions, ornaments and unmatched page content. It reports all exclusions
instead of silently treating them as poetry. A missing OCR line, competing
alignment, split XML line or densely wrapped block remains `manual_review` and
must not be presented as geometry-ready.

For a focused diagnostic after preprocessing, pass a block's normalized
`lines`, `observed_boundaries` and `observed_indentation` to the two analyzers:

```shell
node .agents/skills/pdf-to-kalliope/scripts/analyze-stanza-geometry.js \
  /tmp/poem-geometry.json > /tmp/page-stanzas.json
node .agents/skills/pdf-to-kalliope/scripts/analyze-indentation-geometry.js \
  /tmp/poem-geometry.json > /tmp/page-indentation.json
```

Raw page TSV may include titles, page numbers, signatures, illustrations or
more than one poem. Running a geometry analyzer directly on that raw TSV is
only a low-level inventory, not a poem or whole-work result. Do not use raw
page geometry as a substitute for `prepare-poetry-geometry.js`. For comparison
with XML, the normalized scratch JSON contains only the ordered verse lines
from one poem or continuous printed block:

```json
{
  "lines": [
    {"page": 11, "left": 375, "top": 615, "width": 900, "height": 32,
     "text": "First verse line"},
    {"page": 11, "left": 376, "top": 679, "width": 850, "height": 31,
     "text": "Second verse line"},
    {"page": 11, "left": 374, "top": 743, "width": 880, "height": 32,
     "text": "Third verse line"}
  ],
  "observed_boundaries": [3, 6, 9],
  "observed_indentation": [0, 0, 0]
}
```

Pass the same `lines` list to both geometry scripts. Pass
`observed_boundaries` to `analyze-stanza-geometry.js`; each number is the
one-based verse line after which the XML currently has a blank stanza
separator. Pass `observed_indentation` to
`analyze-indentation-geometry.js`; it must contain the XML leading-space count
for every verse line. These comparison fields make the reports flag both
missing and unsupported XML markup.

The stanza geometry analyzer estimates normal top-to-top line pitch separately
on each page, using the work-level median only when a page has fewer than two
measurable gaps. Distances no greater than `1.25` times normal pitch are treated
as continuous verse, distances of at least `1.4` times normal pitch are
proposed as stanza boundaries, and intermediate distances remain explicit
ambiguous candidates. An existing XML boundary is called strongly unsupported
only at `1.1` times normal pitch or less; the range from `1.1` to `1.4` remains
manual rather than manufacturing certainty. Physical OCR wraps are counted in
the pitch calculation. The analyzer never infers a boundary across a page
break. The output includes all measured gaps, suggested boundaries, suggested
stanza lengths and XML comparison candidates.

The indentation geometry analyzer estimates a normal left edge and character
advance separately on each page. Displacements of at most one character are
aligned; displacements of at least `1.5` characters are indentation candidates;
intermediate displacements remain explicit ambiguous candidates. It reports
both printed indents missing from XML and XML indents unsupported by the print.
It does not automatically choose an exact number of XML spaces. If OCR omits
leading punctuation or letters, the preprocessor marks that line unreliable
for horizontal measurement; the analyzer must report uncertainty instead of a
strong indentation claim. A page on which every XML verse line is indented is
likewise reported as unanchored rather than compared with an invented zero
baseline.

Both analyzers estimate page rotation from the within-line OCR word boxes and
mathematically rotate the coordinates back to a level page before measuring.
If word geometry is insufficient, they use a robust estimate from line-start
drift. Rotation is reported per page with its estimation basis. The supported
automatic range is up to 10 degrees in either direction; larger estimates must
be treated as a layout or OCR failure and the page must be deskewed or
reprocessed. Regression tests must cover both positive and negative rotation,
not only already level pages.

Thresholds may be overridden in scratch JSON for diagnostic experiments, but
never tune them merely to make one expected poem pass. Keep the defaults unless
tests from several visually reviewed pages demonstrate a systematic need.
Inspect low-confidence OCR boxes, page skew, mixed columns and decorative
initials before accepting a geometric result. Preserve both JSON reports in
scratch review data and disposition every candidate before the visual gate.

### Mandatory visual stanza and indentation gate

Machine analysis is only a candidate generator. Before a PDF work may be
called proofread or complete, inspect the page image for **every** poetry block
in the work at a legible size and compare its complete final XML body with the
printed layout. This is a whole-work gate, not a spot check and not a review of
only the poem that most recently failed.

For every poem, record in scratch working data at least:

- `text_id` and all printed/facsimile pages;
- the visually observed stanza lengths in order;
- the visually observed leading-space pattern for each stanza or irregular
  block;
- the final analyzer status and candidate count;
- the disposition of every candidate against the page image;
- the reviewer who performed the visual comparison.

Except for spacing around centered non-verse lines and before signatures and
source credits (section 12), treat each blank line in `<poetry>` as an editorial
claim that the print has a visible stanza boundary. Verify every stanza-separating
XML blank line against the page image, and verify conversely that every visible stanza
boundary is represented in XML. Count the verse lines between boundaries and
compare those counts with the visual record. Do not infer a boundary from OCR
whitespace, OCR text blocks, line coordinates, rhyme, metre or a preferred
regular form alone. For boundaries concealed by a page break, follow the
combined-evidence assessment in section 9 rather than requiring a visible gap.

Inspect indentation independently of stanza boundaries. OCR commonly turns an
indented line into a separate text block; a recurring failure pattern is a
printed three-line stanza becoming XML fragments of `2 + 1`, with the third
line's indentation also lost. Compare the horizontal start of every line with
the other lines in its printed stanza and encode supported indentation with
leading spaces. A blank line before an indented verse is not a substitute for
the indentation.

Do not infer indentation from line length, centering, surrounding whitespace
or visual impression alone. Kalliope verse indentation always represents a
printed displacement of more than one normal character advance. A displacement
of one character advance or less is never indentation and must be treated as
scan, antialiasing, glyph-overhang or measurement noise.

If a line start is even slightly ambiguous, measure its left-edge x-coordinate
in the page image and compare it with the other verse lines in the same printed
block. Estimate the normal character advance from several ordinary lowercase
words on the same page; do not use a narrow punctuation mark, a decorative
initial or a single glyph as the unit. Encode an indent only when the measured
displacement clearly exceeds one normal character advance and is confirmed in
the page image. Record the coordinates, estimated character advance and
decision in the visual structure record. OCR bounding boxes may assist this
measurement but must be checked against the image because punctuation and
decorative initials can distort them.

After this visual pass, run `analyze-whole-work.js` on the complete final XML
and inspect the report for **all** poems. Never filter the report to one named
text and treat that as a work-level pass. Every stanza, indentation and wrapper
candidate must be fixed or recorded in the findings register with direct
facsimile evidence. `no_candidates`, `insufficient_evidence`,
`no_stable_pattern` and passing repository tests do not replace the visual
comparison.

Any later change to poetry whitespace, leading spaces, verse lines or page
markers invalidates the affected poem's visual structure record. Reopen all of
its pages, regenerate the whole-work report, and confirm that no unresolved
candidate remains anywhere in the work. Do not add `korrektur2`, a proofreading
attestation or `status="complete"` until every poem has a completed visual
record and the complete report has been dispositioned.

## 10. Preserve indentation using spaces

Indentation is part of the text's visual and poetic structure.

Represent indentation using leading spaces according to the current Kalliope
implementation.

Do not copy OCR indentation blindly. OCR frequently creates false indentation
around:

- drop capitals
- ornaments
- short lines
- damaged margins
- unusual glyphs
- centred headings

Determine indentation visually from the facsimile.

Compare recurring indentation profiles across several stanzas when useful. For
example:

```text
First line
    Second line
Third line
    Fourth line
```

Preserve genuine irregular indentation when it is visibly present.

For repeated same-length stanzas, compare corresponding line positions across
all stanzas. Inspect isolated disagreements as carefully as multi-line shifts;
several scattered one-line errors may otherwise evade a run-based analysis.

## 11. Represent prose correctly

Treat prose according to prose structure rather than verse structure.

Visually check every prose paragraph against the facsimile. Preserve the
printed paragraph boundaries, first-line indentation and extra vertical space
between paragraphs. Assess the indent of each paragraph separately, including
an unindented first paragraph after a heading. A new paragraph with a
first-line indent does not by itself justify a blank line. Insert a blank line
only where the facsimile shows extra vertical space; never apply a default
blank line between paragraphs or replace an indent with one.

Encode each continuous paragraph on one XML line and use leading spaces for
first-line indentation supported by the facsimile. Rejoin physical print-line
wraps within the paragraph. A page break within a continuing paragraph must
not create a new paragraph or extra vertical space; preserve its exact `<pb>`
position. OCR line breaks, block segmentation and whitespace are not evidence
of paragraph structure.

Check all prose paragraphs in both facsimile proofreading passes and record
structural findings in the existing findings register. Poetry stanza and
indentation analyses do not establish that prose has been reviewed.

Preserve:

- paragraph boundaries
- headings
- quotations
- footnotes
- relevant typographic distinctions

Do not convert prose into poetry merely because OCR produces short physical
lines.

Every relevant prose introduction, preface, afterword or similar section must
be represented as its own text entry according to the Kalliope XML format.

Prose must never be silently omitted.

## 12. Handle mottoes, quotations and non-verse lines

Represent mottoes and quotations semantically according to the current XML
format.

A motto is normally a quotation, not a subtitle.

### Mandatory visual review of every `<nonum>` line

Before final proofreading, list every occurrence in the finished XML, for
example with `rg -n '<nonum\b' WORK.xml`. Check each line and its neighbours
against the page image, including lines immediately after a `<pb>`. Also look
for headings and signatures still counted as verse. Record the checks in the
page inventory's typography disposition, including spacing decisions.

Check alignment, weight, letterspacing and vertical space independently.
Keep `<nonum>` outermost, alignment inside it and emphasis on the printed words.
For a bold, letterspaced heading separated from the surrounding verse, use:

```xml
Sidste vers før overskriften.

<pb n="62" facs="069.jpg"/><nonum><center><b><w>Recitativ.</w></b></center></nonum>

Første vers efter overskriften.
```

Check both sides of each block. Keep adjacent headings together when the
print does. Avoid extra blank lines at the edges of `<poetry>` and keep the
page marker attached to the first content on the page. Do not infer styling
from a repeated label alone. Recheck verse numbering, stanza boundaries and
page transitions after editing.

For centered non-verse lines in poems, use `<nonum><center>…</center></nonum>`.
Compare each line with the facsimile. Inside `<center>`, use `<b>` for bold
type, `<small>` for smaller type, `<w>` for letterspacing and `<i>` for italics.
Combine these tags where the print combines styles. Use blank XML lines to
reproduce visible gaps before, between or after headings, speaker names,
stage directions and tune indications. Keep closely set lines together.
This spacing does not mark a stanza boundary.

For example, a bold chapter heading with a smaller subtitle and a gap before
the first verse looks like this:

```xml
<nonum><center><b>Første Capitel.</b></center></nonum>
<nonum><center><small>Min Fødsel.</small></center></nonum>

Hvorfra jeg kom, da jeg blev til,
```

Always separate a closing author or translator signature (Danish:
forfattersignatur) or source credit (kildeangivelse) from the poem or prose
with one blank XML line. Apply the same spacing to attributions in mottoes.
For a signature or credit spanning several lines, insert the blank line before
the first line of the block and keep its continuation lines together. Preserve
the wording, alignment and typographic markup. This is an editorial spacing
convention even when the print has no extra space; it does not mark a stanza
boundary. During the final review, inspect the ending of every included poem
for this spacing, including signatures without `<right>` markup.

Do not let:

- mottoes
- attributions
- signatures
- dates
- section headings
- stanza numbers
- ornaments
- separators

become ordinary numbered verse lines merely because OCR placed them inside the
text block.

Inspect comparable corpus examples when the correct representation is unclear.

## 13. Place notes and footnotes correctly

Mark notes and footnotes added by Kalliope with `editorial="true"`, including
source-text identifications and translation references. Preserve any existing
`type` attribute. Do not mark notes transcribed from the source or notes of
unknown provenance. Follow `docs/xml-work-format.md` for the XML syntax.

Distinguish among:

- notes applying to the entire work
- notes applying to one poem or prose text
- footnotes attached to a particular word, line or passage

A note concerning the whole poem belongs in the text header using the current
note structure.

A footnote attached to a particular place in the text must be inserted at that
place using the Kalliope XML structure. Do not collect footnotes at the end
merely because OCR extracted them there.

Transcribe every source footnote verbatim from the facsimile. Preserve its
wording, historical spelling, capitalization and punctuation. The
`<footnote>` element contains only the printed footnote text, not the printed
marker. Never prepend the referenced word, an inferred subject, `betyder` or
any other editorial clarification. For example, when the source text marks
`Ajl` and the complete printed footnote reads `andet end Gjæld.`, encode only
`<footnote>andet end Gjæld.</footnote>`.

Proofread every footnote and note marker directly against the facsimile. Do not
reuse a paraphrase or expanded wording from OCR, provisional metadata or a
previous transcription without checking it against the printed note.

Preserve the association between each marker and its note.

## 14. Document unresolved questions in the PR handoff

Do not hide uncertainty behind a plausible guess.

Try first to resolve a doubtful place by:

1. inspecting the facsimile at higher magnification
2. comparing fresh OCR passes
3. examining the surrounding page and repeated letterforms
4. checking another copy or scan of the same physical edition when available
5. checking relevant corpus examples or bibliographic evidence

When a rare question still cannot be resolved responsibly, document it in the
PR handoff with the precise XML location, printed page, facsimile page and
required follow-up. Do not insert an XML `TODO:` note for information that can
stay in the PR handoff. Add an editorial note to a work only when it contributes
relevant information for the reader, following
[the editorial-note rule](../add-kalliope-work/SKILL.md#redaktionelle-noter-og-pr-overlevering).

Continue processing the rest of the publication after recording a local
uncertainty. Do not stop the entire import for an isolated doubt that can be
reviewed manually later. Apply the missing-page procedure above to affected texts.

Do not use the handoff as a substitute for ordinary research or proofreading.

## 15. Extract dates and other textual metadata

Actively inspect every text for metadata embedded in the printed source.

Follow the current repository rules for full dates. Preserve the diplomatic date
in the transcription and add the normalized metadata date without altering the
printed text.

Determine whether a date represents, for example:

- writing
- performance
- event
- publication

Only record a date at the precision supported by the current XML rules.

Also inspect for:

- alternate titles
- subtitles
- author signatures
- location statements
- translator statements
- source-language information
- original-work information
- variant information
- relationships to named persons or texts

## 16. Resolve persons through the existing corpus

Resolve named authors, translators, editors and other persons through the
JSONL corpus following `AGENTS.md` and `docs/corpus-dataset.md`; inspect
specific XML when necessary. Do not create duplicates for name variants.
Use `$add-kalliope-person` only when a person needs creation or enrichment.
When preparing the PR after text import, reconcile text wishes following
[the person skill's work registration](../add-kalliope-person/references/works.md)
against an up-to-date JSONL corpus. Run the report once for the PR's changes,
not after every build.

## 17. Investigate translations and originals

Use `$add-translation-original` as soon as a possible translation or
adaptation is discovered, even if the original is unknown. Follow its
per-text inventory, second search for unresolved texts and final accounting.

When a text appears to be translated, adapted or based on another work,
actively investigate:

- the original author
- the original title or first line
- the original language
- the exact source text when identifiable
- an existing Kalliope person
- an existing Kalliope representation of the original
- the appropriate relationship supported by the XML model

Search Kalliope first.

Use reliable external sources when the corpus does not contain enough
information.

Do not state a translation relationship or original title without adequate
evidence.

When the original author is known but the precise original cannot be found, use
the existing Kalliope mechanism for an unknown original where applicable.

Document remaining uncertainty requiring manual editorial review in the PR
handoff, rather than adding a work note about the task.

## 18. Detect variants and duplicates

Once the source-based draft has its texts, authors and first lines, run:

```sh
node tools/find-variant-candidates.js fdirs/<poet>/<work>.xml
```

The work file is mandatory. The tool searches only for pairs involving that
work, under each text's effective author, including anthology occurrences.
For anonymous contributions also review the separate cross-author matches
on identical normalized first lines. Check full texts and sources before
changing attribution or variant links.
It reads the XML directly and the existing JSONL corpus without a static build.
See `docs/corpus-dataset.md` for the search rules and dataset limitations;
`--json` produces a machine-readable report. Do not run a global corpus audit.
Read and assess the candidate texts, establish safe relations under the XML
model, and document unresolved matches and data problems. Running the script
alone does not complete variant review. Repeat it if first lines or authors
change. Substantially rewritten openings may require the checks below.

Compare each imported text with the existing corpus using, as appropriate:

- normalized title
- first line
- last line
- author
- year
- stanza count
- text length
- distinctive phrases
- textual similarity

Use normalization only for searching and comparison. Do not normalize the
published transcription.

Perform this comparison against the source-based draft; do not create that
draft by copying the matched occurrence. When a match is found, treat every
shared structural feature—including indentation—as a candidate requiring
independent confirmation in the current facsimile, not as evidence that the
feature belongs to both occurrences.

Determine whether the new occurrence is:

- a distinct text
- the same text in another physical publication
- an identical text occurrence
- a variant
- a revision
- a translation
- an adaptation
- an unresolved possible match

Follow the current Kalliope model and documentation when representing the
relationship.

Do not silently replace an existing occurrence with the new source.

## 19. Perform two separate full proofreading phases

Generation of plausible XML is not completion.

After the initial XML exists, perform the producer's systematic proofreading
pass and then the independent review described above, following
`docs/facsimile-korrektur.md`.

Use `docs/facsimile-korrektur.md` as the complete proofreading checklist. In
this skill, the mandatory outcomes are: every relevant page is read directly
against the XML, every discrepancy is resolved against the facsimile, and the
side inventory, structural analyses, notes, typography and page-break audit are
all reconciled with the final file.

Both passes must cover the complete relevant page range. The independent pass
must be read-only, and reviewer findings must be rechecked after the editor's
changes.

As part of that pass, reopen the first source page of every included text and
compare every `suptitle`, `title`, `subtitle` and nested `line` value with the
printed heading. Check exact wording, spelling, inflection, punctuation, order
and division into fields. This is a separate editorial check; XML validation,
the page inventory and a correct table of contents do not prove that heading
metadata is source-faithful.

OCR comparison is a supplement to, not a replacement for, direct visual
proofreading.

## 20. Verify completeness

Before considering the work complete, account for every relevant page and
textual component.

Explicitly verify that:

- every relevant poem is included
- every relevant prose text is included
- every prose paragraph's boundaries, first-line indentation and inter-paragraph
  spacing were visually checked against the facsimile
- introductions are included
- prefaces are included
- afterwords are included
- relevant dedications are included
- relevant mottoes are included
- every closing author/translator signature and source credit is separated
  from the text by one blank XML line, including multiline signature blocks
- relevant editorial notes are included
- footnotes have not been dropped
- no continuation over a page boundary is missing
- every internal source-page transition has exactly one correctly placed `<pb>`
- every `<pb>` has the correct non-empty `facs` filename
- Arabic `pb/@n` values and numeric `pb/@facs` filenames never decrease in
  document order, while gaps are allowed
- `<workhead>` contains `<pagebreaks/>`, even when there are no `<pb>` elements
- no heading or numbered section has disappeared
- every printed heading line on each text's first source page is represented
  without concatenation, reordering, paraphrase or grammatical normalization
- every `<suptitle>`, `<title>`, `<subtitle>` and nested `<line>` has been
  checked directly against that source page
- source order is preserved
- advertisements are excluded
- the table of contents is excluded as a text
- title-page metadata is complete
- the title page has been saved as `p1`
- title-page image QA passed according to `docs/titelbladsbilleder.md`, or an
  unresolved exceptional source problem is explicitly documented
- a genuine graphic front cover, when present, has been saved as `p2`
- `p1` and `p2` have not been swapped to match PDF order

Completeness is as important as character accuracy.

## 21. Run machine-assisted quality checks

After proofreading, run the current repository checks for OCR candidates and
common transcription problems.

Follow the commands and procedures in `docs/facsimile-korrektur.md`.

As a current baseline, include the relevant forms of:

```shell
npm run report-ocr-candidates
node .agents/skills/pdf-to-kalliope/scripts/audit-ocr-candidates.js WORK.xml INVENTORY.jsonl
node .agents/skills/pdf-to-kalliope/scripts/audit-pagebreaks.js WORK.xml INVENTORY.jsonl
node .agents/skills/pdf-to-kalliope/scripts/analyze-whole-work.js WORK.xml TSV_DIRECTORY
node .agents/skills/pdf-to-kalliope/scripts/findings-register.js validate FINDINGS.jsonl
xmllint --noout path/to/work.xml
npm test -- --runInBand --runTestsByPath __tests__/corpus/pagebreaks.test.js
git diff --check
npm test -- --runInBand
```

Repository documentation and package scripts may evolve; use the current
documented commands rather than preserving an obsolete command from this skill.

Also perform targeted checks for:

- duplicate neighbouring lines
- digits inside words
- suspicious punctuation inside words
- trailing whitespace
- lost or duplicated headings
- broken numbering sequences
- unexpected stanza lengths
- missing first lines
- invalid or duplicate IDs
- invalid person and text references
- incorrect page ranges
- missing, duplicate or misplaced `<pb>` markers compared with the page inventory
- a `<pb>` with a missing or incorrect `facs` filename
- a work missing `<pagebreaks/>` after complete page-break review
- missing mandatory metadata
- unsupported XML attributes
- wrong image filenames or paths
- missing or unsuccessful title-page QA
- untracked generated files

A candidate report identifies places to inspect; it does not authorize automatic
correction without checking the facsimile.

Do not suppress or bypass a failing test simply to obtain a green build.

## 22. Inspect the final diff and clean the workspace

Before presenting the change:

- remove temporary OCR outputs
- remove rendered pages not intended for the repository
- remove temporary crops
- remove comparison reports
- remove scratch manifests unless the repository requires them
- run `git status --short`
- inspect the complete diff
- confirm that only intended files are changed
- confirm that no source PDF or scratch file has accidentally been added
- confirm that both JPEG filenames and XML references agree
- confirm that every `pb/@facs` names the intended facsimile page image

Delete scratch material only through a precise, verified path. Never use a broad
or ambiguous deletion command.

## 23. Review checkpoint before commit and push

Follow `AGENTS.md`.

READY requires complete independent inventory coverage, no `open` or `fixed`
findings, completed visual structure records for every poetry block, a
disposition for every candidate in the unfiltered whole-work report, all five
candidate-review categories and recorded passing tests. The typography review
must inspect every relevant facsimile page for italics, letterspacing and other
source emphasis, and compare each occurrence with `<i>`, `<w>` or the other
appropriate XML markup. A zero-candidate typography review is valid only after
that page-by-page visual pass; plain OCR is not evidence that no emphasis is
present. Every page-inventory row must therefore have
`"typography_status":"reviewed"` and a non-empty `typography_disposition`
that records the observed and encoded emphasis, or explicitly records that the
page contains none. Put
a small JSON file in scratch space with `producer`, `tests`,
`candidate_reviews`, `visual_structure_reviews` and `reviewer_ranges`, then create the frozen checkpoint
outside the worktree.
The category counts are summaries, not proof that individual candidates were
reviewed. Run `analyze-whole-work.js` on the final XML with the TSV directory and
save its complete JSON output. For every `poems[*].candidates[*].candidate_id`
in that report, add exactly one finding with the same `candidate_id`, a final
status, a concrete disposition and direct facsimile evidence. Record a rejected
false positive too; do not omit it. After any XML change, rerun the analysis and
reconcile the new candidate IDs. The checkpoint checks the report against the
current XML and refuses missing OCR geometry or unaccounted candidates.
Add one `visual_structure_reviews` record per poetry block, including the text
ID, one-based block index, stanza lengths read from the facsimile, all facsimile
pages inspected, the independent reviewer and a specific disposition. The
checkpoint compares the visually confirmed lengths with the final XML even
when the analyzers emitted no candidates.
Each range has a stable `reviewer`, `facsimile_from` and `facsimile_to`; ranges
must not overlap, must cover the complete inventory and must agree with each
inventory row's reviewer. For example:

```json
{
  "producer": "producer-model-session",
  "tests": [{"command": "npm test -- --runInBand", "status": "passed"}],
  "candidate_reviews": [
    {"kind": "ocr", "reviewer": "reviewer-model-session", "status": "reviewed", "candidate_count": 12, "reviewed_count": 12},
    {"kind": "page", "reviewer": "reviewer-model-session", "status": "reviewed", "candidate_count": 4, "reviewed_count": 4},
    {"kind": "stanza", "reviewer": "reviewer-model-session", "status": "reviewed", "candidate_count": 31, "reviewed_count": 31},
    {"kind": "indentation", "reviewer": "reviewer-model-session", "status": "reviewed", "candidate_count": 49, "reviewed_count": 49},
    {"kind": "typography", "reviewer": "reviewer-model-session", "status": "reviewed", "candidate_count": 18, "reviewed_count": 18}
  ],
  "visual_structure_reviews": [
    {"text_id": "example1900010101", "block_index": 1, "status": "reviewed", "reviewer": "reviewer-model-session", "visual_stanza_lengths": [4, 4], "facsimiles": ["055.jpg"], "disposition": "Begge firelinjede strofer og mellemrummet er kontrolleret på facsimilet."}
  ],
  "reviewer_ranges": [
    {"reviewer": "reviewer-model-session", "facsimile_from": "000.jpg", "facsimile_to": "099.jpg"}
  ]
}
```

Create and verify the checkpoint with:

```shell
node .agents/skills/pdf-to-kalliope/scripts/review-checkpoint.js create \
  /tmp/<work>-checkpoint.json /tmp/<work>-findings.jsonl \
  /tmp/<work>-pages.jsonl /tmp/<work>-review.json \
  fdirs/<poet>/<work>.xml /tmp/<work>-structure.json SOURCE.pdf SCRATCH
node .agents/skills/pdf-to-kalliope/scripts/review-checkpoint.js verify \
  /tmp/<work>-checkpoint.json
```

The checkpoint records HEAD, a diff hash, changed files and their hashes,
tests, candidate reviews, finding counts and hash, inventory coverage and hash,
and reviewer page ranges. Any later file or diff change invalidates this
scratch checkpoint; rerun the applicable audits and create a new checkpoint.
This does not invalidate the published XML attestation. The checkpoint refuses
READY when the producer reviewed a completion page, a finding is `open` or
`fixed`, a candidate category is incomplete, a page remains unreviewed or a
recorded test has not passed.

Prepare and validate the complete change, then present it to the user before
committing or pushing.

Report concisely:

- publication imported
- poet/author ID and work ID
- source and pages processed
- number of internal `<pb>` markers, confirmation of their `facs` filenames and
  presence of `<pagebreaks/>`
- number of poems
- number and kinds of prose or paratext entries
- confirmation that every prose paragraph's boundaries, first-line indentation
  and inter-paragraph spacing were visually checked against the facsimile
- confirmation that every poem's stanza boundaries and indentation were
  visually checked against all of its facsimile pages
- total stanza and indentation candidates from the unfiltered whole-work
  report and confirmation that all were dispositioned
- total typography findings, including italics and letterspacing, and
  confirmation that every relevant page was visually checked
- title-page image created
- title-page geometry and crop QA status
- whether a graphic front cover was created
- referenced persons resolved
- translations and originals identified
- validation and tests run
- remaining questions documented in the PR handoff
- exact files intended for the commit

Follow `AGENTS.md` and the user’s existing authorization for commit, amend and
push. This skill adds no separate requirement for user review or approval.

## 24. Create the GitHub pull request

When the work is ready and commit/push are authorized:

1. Generate the complete facsimile directory from the source PDF with the
   repository's facsimile tool.
2. Synchronize it with `./tools/sync-facsimiler.sh`.
3. Run `npm run check-facsimiles` and verify that the public `000.jpg` for the
   new `source/@facsimile` returns successfully. Do this before opening the PR;
   CI checks the public server, not merely the local PDF or image directory.
4. Create or use an appropriate branch following `AGENTS.md`.
5. Commit the complete intended change.
6. Push the branch.
7. Create the GitHub pull request.
8. Follow all repository conventions for the branch, title and description.

The PR title and description must be in Danish.

The PR description must state concretely:

- which physical publication was transcribed
- which facsimile or PDF was used
- which pages were processed
- how internal page boundaries, `pb/@facs` filenames and `<pagebreaks/>` were
  verified
- what poems, prose and paratext were included
- which material was intentionally excluded
- how fresh OCR and direct proofreading were performed
- how verse structure and indentation were checked
- how prose paragraph boundaries, first-line indentation and inter-paragraph
  spacing were checked against the facsimile
- which title-page and cover assets were added
- how the title-page geometry and crop were checked
- which persons, translations and originals were resolved
- which validation and tests were run
- any remaining questions documented in the PR handoff

Every PR originating from a GitHub issue must include `Fixes #123` with the
actual issue number in its description from creation, including draft PRs and
stopped imports. This applies regardless of whether the issue or work is a
draft, awaiting action or otherwise incomplete. Preserve the reference when
updating the PR description.

Do not wait for GitHub CI unless the user explicitly asks for that.

The complete pull request is the final deliverable.

## Definition of done

For an import with no publishable independent text, completion of the handoff
means a draft PR documenting the gap and the preserved incomplete work, as
specified above. The import itself remains blocked.

For a complete import, all applicable items below must be true:

- [ ] `AGENTS.md`, the style guide and relevant special documentation were read.
- [ ] The complete PDF was inventoried.
- [ ] Every PDF page was classified or otherwise accounted for.
- [ ] Every correction sheet was identified in the reviewed page inventory,
      registered in `<workhead>`, applied in the text and accompanied by typed
      footnotes; no sheet was created as a text entry. If none exists,
      `<workhead>` explicitly records `status="none"`.
- [ ] The JSONL page inventory covers every relevant printed page and every row
      is marked reviewed against the facsimile by someone other than the
      producer.
- [ ] The findings JSONL register preserves every finding and has no `open` or
      `fixed` status.
- [ ] The PDF's existing OCR layer was not trusted as the transcription source.
- [ ] The primary OCR model was selected by verified CER for this PDF.
- [ ] OCR working images were rendered at 300 DPI.
- [ ] The generated facsimile was synchronized to the Kalliope server and
      `npm run check-facsimiles` passed against the public `000.jpg`.
- [ ] Fresh OCR was produced from page images with at least two meaningfully
      different passes or strategies.
- [ ] No text body was seeded from another edition or variant; existing
      occurrences were used only after the source-based draft existed, for
      comparison and relation detection.
- [ ] Every relevant page was checked directly against the facsimile.
- [ ] Every poetry block has a visual structure record covering its complete
      page range, observed stanza lengths and observed indentation.
- [ ] Every stanza-separating XML blank line in `<poetry>` was verified as a
      visible printed stanza boundary, and every visible printed stanza boundary
      is represented in XML; boundaries concealed by a page break were assessed
      as specified in section 9. Editorial spacing before signatures and source
      credits follows section 12.
- [ ] Every `<nonum>` line and its surroundings were checked against the
      facsimile for alignment, bold type, letterspacing and blank lines on
      both sides. The page inventory records the result (section 12).
- [ ] Every verse line's horizontal position was visually checked; indented
      lines were not converted to stanza breaks or flattened by OCR.
- [ ] Every relevant page was visually checked for italic, letterspaced and
      otherwise emphasized text, and each occurrence is represented with
      `<i>`, `<w>` or the appropriate XML markup.
- [ ] The final whole-work structure report was reviewed without filtering to
      selected poems, and every stanza, indentation and wrapper candidate was
      dispositioned against the facsimile.
- [ ] The first source page of every included text was checked separately for
      its complete printed heading structure.
- [ ] Every `<suptitle>`, `<title>`, `<subtitle>` and nested `<line>` preserves
      the source wording, spelling, inflection, punctuation, order and field
      hierarchy without an invented or normalized catalogue title.
- [ ] Every internal source-page transition in an included body has exactly one
      precisely placed `<pb>`.
- [ ] Every `<pb>` has a non-empty `facs` containing the correct facsimile page
      filename; `n`, when present, is the printed page label.
- [ ] Every `<pb>` prefixes the first text or inline element on its new source
      page on the same serialized XML line, and the page-break test passes.
- [ ] Arabic `pb/@n` values and numeric `pb/@facs` filenames never decrease in
      document order; gaps are allowed.
- [ ] `<workhead>` contains `<pagebreaks/>`, including when no included text
      crosses a page boundary and the work consequently has no `<pb>`.
- [ ] Every relevant poem was included.
- [ ] Every relevant prose text was included as its own text entry.
- [ ] Ved et udvalg af lyrik eller lyrik og noveller beskriver den redaktionelle
      værknote, hvilke bidrag der er medtaget, og sideoversigten dækker hele
      publikationen.
- [ ] Tidsskriftsafsnit står under deres trykte numre med kontrolleret afsnitsantal og gensidige føljetonlinks; oversættelser er knyttet til oversætteren.
- [ ] Every prose paragraph's boundaries, first-line indentation and
      inter-paragraph spacing were visually checked in both proofreading
      passes; paragraph spacing follows the facsimile, with the signature/source
      credit spacing specified in section 12, and no indent was replaced by a
      blank line.
- [ ] Physical print-line wraps and page breaks within continuing prose
      paragraphs did not introduce false paragraph boundaries or spacing.
- [ ] Relevant introductions, prefaces, afterwords and mottoes were included;
      dedication leaves were transcribed as work-level notes, not separate texts.
- [ ] Advertisements were excluded.
- [ ] The table of contents was excluded as a text.
- [ ] The title page was transcribed into the work header using readable
      capitalization rather than mechanical all-caps.
- [ ] The title page was extracted as
      `public/images/<poet-id>/<work-id>-p1.jpg`.
- [ ] The title-page source was classified, the page was processed with
      `$prepare-kalliope-titlepage`, and its final QA status is `pass`.
- [ ] A genuine separate graphic front cover, when present, was extracted as
      `public/images/<poet-id>/<work-id>-p2.jpg`.
- [ ] Each additional scanned work-page graphic, including `p2`, passed the
      same geometry checks and visual inspection before promotion.
- [ ] `p1` is the title page and `p2` is the optional front cover regardless of
      their order in the PDF.
- [ ] The XML references the correct image basenames and current image types.
- [ ] Work-level and text-level metadata were actively completed.
- [ ] Referenced poets, translators and other persons were resolved against the
      corpus where possible.
- [ ] Translations and adaptations were investigated for originals.
- [ ] Work-scoped variant candidates were reviewed, safe relations established,
      and unresolved matches documented; existing texts were checked for duplicates.
- [ ] Verse lines match the printed source.
- [ ] Physical line wraps were rejoined to their correct verse lines.
- [ ] Stanza boundaries match the printed source.
- [ ] The bundled stanza analysis was run for every poem, rerun after stanza
      changes, and every candidate was resolved against the facsimile.
- [ ] The bundled indentation analysis was run for every poem with leading
      spaces preserved, rerun after indentation changes, and every candidate
      was resolved against the facsimile.
- [ ] Stanza-boundary candidates were resolved before the final indentation
      analysis, and the analysis input was regenerated from that reviewed
      structure.
- [ ] Every `no_stable_pattern` result was recorded and dispositioned against
      the facsimile rather than accepted as a pass.
- [ ] Indentation was verified visually and represented with spaces.
- [ ] Headings, mottoes, numbers and decorations are not ordinary verse lines.
- [ ] Footnotes are placed at the text locations to which they belong.
- [ ] Every source footnote is transcribed verbatim from the facsimile without
      its marker or any added referenced word or editorial explanation.
- [ ] Notes applying to a whole poem are placed in the text header.
- [ ] Full dates and other discoverable metadata were extracted according to
      current rules.
- [ ] Genuine unresolved questions are documented precisely in the PR handoff;
      operational handoff notes are absent from the work XML.
- [ ] The complete XML validates.
- [ ] OCR candidate checks were reviewed.
- [ ] OCR, page, stanza, indentation and typography candidate totals equal
      their reviewed totals, and the reviewer differs from the producer.
- [ ] The semantic page audit and side-aware historical OCR profile were run on
      the final XML.
- [ ] The whole-work wrapper analyzed every poetry block and all candidates
      were dispositioned.
- [ ] A frozen review checkpoint was created and still verifies unchanged.
- [ ] Every included text has `korrektur1,korrektur2,kilde,side`, the work is
      `complete`, and `<workhead>` contains the independent model attestation.
- [ ] The complete repository test suite passes.
- [ ] `git diff --check` passes.
- [ ] Temporary OCR and scratch files were removed.
- [ ] The final diff contains only intended files.
- [ ] The change was committed, pushed and submitted as a
      complete GitHub pull request.

## Billeder

Når opgaven omfatter kunstbilleder, illustrationer eller kunstneriske forsider,
brug [fælles billedarbejde](../add-kalliope-picture/SKILL.md)
(`$add-kalliope-picture`). Titelbladsbehandling følger fortsat
`$prepare-kalliope-titlepage`.
