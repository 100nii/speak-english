#!/usr/bin/env python3
"""Build the 100NI Word Deck data chunks.

Sources (see data/README.md for full attribution):
  * Hindi meanings / POS / examples: FreeDict eng-hin 1.6 TEI file
    (Anusaaraka English-Hindi Dictionary, IIIT Hyderabad), GPL-2+.
    Download: https://download.freedict.org/dictionaries/eng-hin/1.6/freedict-eng-hin-1.6.src.tar.xz
  * Frequency ordering only: wordfreq (pip install wordfreq), data CC BY-SA 4.0.
  * The original 103 hand-written 100NI deck words stay first, unchanged.

Usage: python3 scripts/build-word-deck.py /path/to/eng-hin.tei
Writes data/words-01.json .. words-10.json, data/lookup-<letter>.json
and data/words-manifest.json. Target: exactly 10,000 words.
"""
import json
import re
import sys
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TARGET = 10000
CHUNK = 1000
OFFENSIVE = {
    "fuck", "fucking", "shit", "bitch", "bastard", "damn", "dick", "pussy",
    "cock", "whore", "slut", "nigger", "rape", "porn", "sex", "sexy",
    "suicide", "kill", "murder", "bomb", "terrorist",
}
POS_MAP = {
    "N": "noun", "Adj": "adjective", "V": "verb", "VT": "verb", "VI": "verb",
    "VTI": "verb", "Adv": "adverb", "Adv.": "adverb", "Prep": "preposition",
    "Pron": "pronoun", "Conj": "conjunction", "Det": "determiner",
    "Interj": "interjection", "AuxV": "verb", "MV": "verb", "Part": "particle",
    "PhrV": "phrasal verb", "Rel Pron": "pronoun", "Interro": "pronoun",
    "Refl Pron": "pronoun", "N/Det": "noun", "N/Adj": "noun",
}


def clean_hindi(text):
    text = re.sub(r"\s+", " ", text.replace("~", " ")).strip(" .")
    text = re.sub(r"\{[^}]*\}", "", text).strip()
    return text


def parse_tei(path):
    data = Path(path).read_text(encoding="utf-8")
    by_word = defaultdict(list)
    for entry in re.findall(r"<entry>(.*?)</entry>", data, re.S):
        m = re.search(r"<orth>([^<]+)</orth>", entry)
        if not m:
            continue
        word = m.group(1).strip().lower()
        if not re.fullmatch(r"[a-z][a-z-]*", word) or len(word) > 20:
            continue
        pos_m = re.search(r"<pos>([^<]+)</pos>", entry)
        pos = POS_MAP.get(pos_m.group(1).strip(), "") if pos_m else ""
        if not pos:
            continue
        hindi = []
        for t in re.findall(r'<cit type="trans">\s*<quote>([^<]+)</quote>', entry):
            t = clean_hindi(t)
            if re.search(r"[\u0900-\u097f]", t) and t not in hindi and len(t) <= 60:
                hindi.append(t)
        if not hindi:
            continue
        example = ""
        for x in re.findall(r'<cit type="example">\s*<quote>([^<]+)</quote>', entry):
            x = re.sub(r"\s+([.,!?;:])", r"\1", re.sub(r"\s+", " ", x.strip()))
            if 10 <= len(x) <= 110 and word in x.lower() and not re.search(r"[\u0900-\u097f]", x):
                example = x
                break
        by_word[word].append((pos, hindi, example))
    merged = {}
    for word, senses in by_word.items():
        meanings, poses, example = [], [], ""
        for pos, hindi, ex in senses:
            if hindi[0] not in meanings:
                meanings.append(hindi[0])
            if pos not in poses:
                poses.append(pos)
            if not example and ex:
                example = ex
        merged[word] = [word, " / ".join(meanings[:3]), " / ".join(poses[:2]), example]
    return merged


def existing_deck():
    js = (ROOT / "upgrade-3.js").read_text(encoding="utf-8")
    m = re.search(r"const VOCAB = (\[\[.*?\]\]);", js, re.S)
    rows = json.loads(m.group(1))
    return [[w, hi, "", ex] for w, hi, ex in rows]


def main():
    if len(sys.argv) < 2:
        sys.exit("usage: build-word-deck.py /path/to/eng-hin.tei")
    from wordfreq import top_n_list

    dictionary = parse_tei(sys.argv[1])
    deck, seen = [], set()
    for row in existing_deck():
        deck.append(row)
        seen.add(row[0])
    for word in top_n_list("en", 60000):
        if len(deck) >= TARGET:
            break
        if word in seen or word in OFFENSIVE or word not in dictionary:
            continue
        if len(word) < 2 and word not in ("a", "i"):
            continue
        deck.append(dictionary[word])
        seen.add(word)
    assert len(deck) == TARGET, f"only {len(deck)} words"
    assert len(seen) == TARGET

    out = ROOT / "data"
    out.mkdir(exist_ok=True)
    chunks = []
    for i in range(0, TARGET, CHUNK):
        name = f"words-{i // CHUNK + 1:02d}.json"
        payload = json.dumps(deck[i:i + CHUNK], ensure_ascii=False, separators=(",", ":"))
        (out / name).write_text(payload, encoding="utf-8")
        chunks.append({"file": name, "count": len(deck[i:i + CHUNK]), "bytes": len(payload.encode())})
    lookup = defaultdict(dict)
    for word, hindi, pos, _ex in deck:
        lookup[word[0]][word] = [hindi, pos]
    for letter, mapping in sorted(lookup.items()):
        payload = json.dumps(mapping, ensure_ascii=False, separators=(",", ":"))
        (out / f"lookup-{letter}.json").write_text(payload, encoding="utf-8")
    manifest = {"total": TARGET, "chunkSize": CHUNK, "batchSize": 100,
                "unlockStarted": 80, "chunks": chunks}
    (out / "words-manifest.json").write_text(json.dumps(manifest, indent=1), encoding="utf-8")
    print("words", len(deck), "first", deck[103], "last", deck[-1])
    print("chunk bytes", [c["bytes"] for c in chunks])


if __name__ == "__main__":
    main()
