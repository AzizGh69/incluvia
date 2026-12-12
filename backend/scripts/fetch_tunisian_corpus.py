"""Download public Tunisian text corpora and count how often words appear in them.

Sources:
- TSAC, Tunisian Sentiment Analysis Corpus (LGPL-3.0): https://github.com/fbougares/TSAC
- TUNIZI, 3,000 arabizi comments (no licence declared, local tests only):
  https://github.com/chaymafourati/TUNIZI-Sentiment-Analysis-Tunisian-Arabizi-Dataset
- linagora/linto-dataset-text-ar-tn (Apache-2.0), start of three subsets, and all of T-HSAB (abusive speech):
  https://huggingface.co/datasets/linagora/linto-dataset-text-ar-tn

The texts are real public comments and stay out of Git.

    python backend/scripts/fetch_tunisian_corpus.py download
    python backend/scripts/fetch_tunisian_corpus.py count barcha برشا
"""
import json
import re
import sys
import time
import urllib.error
import urllib.request
from collections import Counter
from pathlib import Path

FOLDER = Path(__file__).resolve().parents[1] / "data" / "tunisian" / "corpus"
TSAC = "https://raw.githubusercontent.com/fbougares/TSAC/master/{}.txt"
TUNIZI = (
    "https://raw.githubusercontent.com/chaymafourati/"
    "TUNIZI-Sentiment-Analysis-Tunisian-Arabizi-Dataset/master/TUNIZI-Dataset.txt"
)
LINTO = (
    "https://datasets-server.huggingface.co/rows?dataset=linagora%2Flinto-dataset-text-ar-tn"
    "&config={}&split=train&offset={}&length=100"
)
# Subset name and how many rows to download
LINTO_SUBSETS = {"Tweet_TN": 3000, "TunSwitchTunisiaOnly": 3000, "Derja_tunsi": 3000, "T-HSAB": 6100}
WORD = re.compile(r"[^\W_]+")


def fetch(url: str, attempts: int = 6) -> bytes:
    request = urllib.request.Request(url, headers={"User-Agent": "corpus-fetcher"})
    for attempt in range(attempts):
        try:
            with urllib.request.urlopen(request, timeout=60) as response:
                return response.read()
        except urllib.error.HTTPError as error:
            if error.code not in (429, 500, 502, 503) or attempt == attempts - 1:
                raise
            time.sleep(10 * (attempt + 1))
    raise RuntimeError(url)


def download() -> None:
    FOLDER.mkdir(parents=True, exist_ok=True)
    for name in ("train_pos", "train_neg", "test_pos", "test_neg"):
        target = FOLDER / f"tsac_{name}.txt"
        if not target.exists():
            target.write_bytes(fetch(TSAC.format(name)))
        print(target.name, flush=True)
    target = FOLDER / "tunizi.txt"
    if not target.exists():
        target.write_bytes(fetch(TUNIZI))
    print(target.name, flush=True)
    for subset, row_count in LINTO_SUBSETS.items():
        target = FOLDER / f"linto_{subset}.txt"
        if not target.exists():
            lines = []
            for offset in range(0, row_count, 100):
                rows = json.loads(fetch(LINTO.format(subset, offset)))["rows"]
                lines += [" ".join((row["row"].get("text") or "").split()) for row in rows]
                time.sleep(1.5)
                if len(rows) < 100:
                    break
            target.write_text("\n".join(lines), encoding="utf-8")
        print(target.name, flush=True)


def count() -> Counter:
    words = Counter()
    for file in FOLDER.glob("*.txt"):
        words.update(w.lower() for w in WORD.findall(file.read_text(encoding="utf-8", errors="ignore")))
    return words


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    if sys.argv[1:] == ["download"]:
        download()
    elif sys.argv[1:2] == ["count"]:
        words = count()
        print(f"{words.total()} words in the corpus")
        for word in sys.argv[2:]:
            print(f"{word}\t{words[word.lower()]}")
    else:
        sys.exit(__doc__)
