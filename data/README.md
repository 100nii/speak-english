# 100NI Word Deck data — source and licence

The Word Deck contains exactly **10,000 English words** with Hindi meanings,
split into `words-01.json` … `words-10.json` (1,000 words each, lazy-loaded).
`lookup-<letter>.json` files hold the same words keyed by first letter for the
select-a-word Meaning lookup. Entry format: `[word, hindiMeaning, partOfSpeech, example]`.

## Sources

1. **Hindi meanings, parts of speech and example sentences** come from the
   **FreeDict English–Hindi dictionary (eng-hin), version 1.6**, which is
   based on the **Anusaaraka English-Hindi Dictionary v2.0** from the
   Language Technologies Research Centre, **IIIT Hyderabad**, and its
   volunteer contributors (funded by Satyam Computers), converted to TEI by
   the FreeDict project.
   - Download: https://download.freedict.org/dictionaries/eng-hin/1.6/freedict-eng-hin-1.6.src.tar.xz
   - Licence: **GNU General Public License, version 2 or later (GPL-2+)**.
     The dictionary data in this folder is redistributed under GPL-2+;
     the full licence text is at https://www.gnu.org/licenses/old-licenses/gpl-2.0.html
     and the editable source is the TEI file in the tarball above.
   - Changes made: selected 10,000 useful headwords, merged multiple senses
     into one short Hindi meaning line, normalised part-of-speech labels,
     cleaned spacing/punctuation, removed junk/offensive entries.
2. **Word ordering** (common/useful first) uses frequency ranks from
   **wordfreq** by Robyn Speer (https://github.com/rspeer/wordfreq);
   its data is **CC BY-SA 4.0**. Only the ordering is derived from it.
3. The **first 103 words** are the original hand-written 100NI deck,
   kept first and unchanged so existing learner progress carries over.

Rebuild with: `python3 scripts/build-word-deck.py /path/to/eng-hin.tei`
(requires `pip install wordfreq`).
