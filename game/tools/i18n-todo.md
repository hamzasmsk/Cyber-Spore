# Texts that wait for a translation

Nothing waits: every text of 1.1.0 stands in all eight languages (23 December 2026). The owner sees a new text in Turkish first; until the
owner says yes, it is noted here, and then it goes into `features/i18n.js` (Turkish to English) and `features/lang/*.js` (English to es, pt,
de, fr, id, ru).

How to look for what is missing:
- `node tools/tests/langs.js`: every language holds the same texts, slots and numbers.
- `node tools/tests/i18nscan.js`: walks the pages and prints every sentence that is still Turkish.
- `node tools/tests/cut.js de ru`: words that do not fit where they stand.

Good to know:
- A slot that takes a NAME is `{s}`; `{0}` takes numbers only, so a name in it is never matched.
- French keeps its space before `! ? : ;` unbroken (`\u00a0`).
- The words of the store pictures are in `TXT` (tools/store_frame.js), those of the cover in `WORDS` (tools/build_feature.py).
