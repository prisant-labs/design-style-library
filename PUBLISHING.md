# From a design idea to a published lesson

[Visual release notes](releases.html) · [Catalog reference](catalog/README.md) · [Contributing](CONTRIBUTING.md) · [Markdown history](CHANGELOG.md)

A **style** is a recognizable approach to a design problem. A **guide** teaches a specific interpretation. A **study** explores a question. A **proposal** asks whether the library should cover it.

![Silver letters with dark and bright bands forming the word POOL](assets/covers/chrome-type.webp)

In [Chrome typography](index.html#style/chrome-type), a letter looks reflective because of abrupt changes in tone. Asking whether to cover metallic letters is a proposal. Testing one highlight against another is a study. The explanation, examples and exercise together form the guide. More experiments can improve that same guide.

## What to count

| Term | Count one when | Look here |
| --- | --- | --- |
| Subject | A named topic has a defined scope. A style, movement, technique, object or invented setting can all be subjects. | [Illustrated directory](catalog/gallery.md) |
| Proposal | Someone records a question, the nearest existing lesson and a possible test. | Editorial backlog during development |
| Candidate | A proposal has an owner, intended output and a next check. It keeps its original identity as it moves through review. | Same backlog row |
| Study | An authored experiment isolates a choice, ideally with a matched alternative. Several studies can serve a guide. | The experiment and its evidence during review |
| Design guide | One stable catalog key identifies an authored lesson. It includes original work, guidance, a pitfall, an exercise and references. | [Guide records](catalog/guides.json) |
| Example | One use of a guide demonstrates a decision. Multiple examples can belong to that guide. | [Teaching examples](catalog/examples.json) |
| Interface study | A working interaction demonstrates a task, a state change and a return path. Count it separately from design guides. | [Interfaces](interfaces/index.html) |
| Component guide | The library documents its own interface components and starter files. | [Interface guide and starter kit](style-guide/index.html) |
| Comparison | Two records share a specific question and controls for comparing them. | [Guide comparisons](catalog/pairs.json) |
| Release | A version identifies the exact verified revision served to readers. | [Changelog](CHANGELOG.md) and corresponding Git tag |

A slideout and a full profile are two views of the same record. A collection groups records. An alias, search term, translation, palette or download adds no new guide. Count released guide keys and interface entries separately. Keep a historical tally of proposals apart from the current queue.

## Editorial path

```mermaid
flowchart TD
    A[Record a question] --> B{Already taught?}
    B -->|Yes| C[Extend a guide or combine proposals]
    B -->|No| D[Assign a candidate]
    C --> E[Build a matched study]
    D --> E
    E --> F{Independent review}
    F -->|Revise| E
    F -->|Hold| G[Record reason and next test]
    G --> D
    F -->|Accept for development| H[Author the guide or interface study]
    H --> I{Evidence and editorial approval}
    I -->|Missing| G
    I -->|Complete| J[Check the release candidate]
    J --> K[Merge and verify Pages]
    K --> L[Tag the verified revision]
    L --> M[Maintain sources, routes and saved work]
    M -->|Correction| B
```

1. **Propose and compare.** Search aliases, neighboring guides and sources. Write the question a reader will be able to answer. Prefer extending an existing lesson when the exercise and decision are the same.
2. **Study.** Hold the task and content constant. Change one feature. Record the source, rights, original interpretation, expected difference and a way the test could fail.
3. **Review.** Ask a second reader to describe the difference before showing the explanation. Distinguish automated checks, rendered inspection, independent critique, physical trials and visitor evidence. Record missing evidence explicitly. Acceptance for development authorizes more work. Publication requires a separate decision.
4. **Author and check.** Follow the [catalog rules](catalog/README.md). Check artwork, examples, exports, source credit, accessible names, focus, phone layout, saved work, offline behavior and old links. Use actual size, distance or handling trials before making physical claims.
5. **Publish and maintain.** Follow the [release checklist](#release-checklist). Retest changed examples, downloads and affected routes after corrections. Keep source links current. Preserve old keys and saved state through an alias or migration when a name changes. Document a correction in a new edition. If a release breaks access, restore the last working behavior through a reviewed revert.

## Release checklist

- Group reader-visible work into coherent releases. Give each shipped batch one annotated Git tag in the form `vYYYY.MM.DD`. Use `.1`, `.2` and so on for additional releases that day. Use the same identifier for both histories. Keep internal-only changes out of the reader history.
- Draft under Unreleased in [CHANGELOG.md](CHANGELOG.md). Before merging, move the batch into a dated section above the previous version. Follow the first edition's format. Give it a title and one short summary. For each item use a level-three heading, a descriptive Markdown image, one paragraph and a local Markdown link to a working example. Separate blocks with blank lines. Use a credited, public, bundled visual. Avoid private screenshots and personal data.
- Run `node build.js` to regenerate the offline HTML and entry pages. The release builder checks version order, dates, files and structure. Run `python tests/release_notes.py` and `python tests/verify.py`. Review the rendered page and its example links at desktop and phone sizes.
- Inspect the staged diff, file list, author metadata, artwork, filenames, archive contents and download metadata for personal information, credentials and unintended material. Run `git diff --cached --check` and `python tools/release_check.py --staged` before committing. Scan again with `python tools/release_check.py --base origin/main` on the proposed branch. Inspect flagged lines privately. Automated scans are only one check.
- Check the base revision, conflicting changes, open reviews, permissions and required checks. Use a reviewed pull request. Record the undo revision. Keep reports, drafts, session logs and unapproved studies outside the public tree.
- After merge, match the deployed revision to the reviewed content. Confirm the footer, visual notes, examples, downloads and affected user journeys on Pages. Create the annotated tag on that verified commit with release authorization. Verify the remote tag resolves to it. Never move a published tag. If deployment or checks fail, hold the tag and fix or revert through review.
