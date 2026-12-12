"""Runs the bad-word filter on the downloaded corpora and counts the comments it refuses.

    python scripts/measure_moderation.py                 counts per file
    python scripts/measure_moderation.py --top 40        and the most frequent refused parts
    python scripts/measure_moderation.py --show 30 --seed 1     and a random sample of refused and accepted lines

The texts are real public comments: read them on your screen, never copy them into the repository
(not in tests, not in the lists, not in a PR). This is a rough estimate, not a measure: no native speaker
has read the results, and the corpora have no labels for bad words.
"""

import argparse
import random
import re
import sys
import time
from collections import Counter
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app.moderation import check_comment  # noqa: E402

DEFAULT_FOLDER = Path(__file__).resolve().parent.parent / "data" / "tunisian" / "corpus"
LABEL = re.compile(r"^%?[-+]?\d;")  # TUNIZI lines start with a label such as "1;"


def read(path: Path) -> list[str]:
    lines = path.read_text(encoding="utf-8", errors="replace").splitlines()
    return [LABEL.sub("", line).strip() for line in lines if line.strip()]


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--folder", type=Path, default=DEFAULT_FOLDER)
    parser.add_argument("--top", type=int, default=0, help="show the most frequent refused parts")
    parser.add_argument("--show", type=int, default=0, help="show this many refused and this many accepted lines")
    parser.add_argument("--seed", type=int, default=0)
    parser.add_argument("--only", default="", help="only the files whose name contains this text")
    args = parser.parse_args()

    files = [path for path in sorted(args.folder.glob("*.txt")) if args.only in path.name]
    if not files:
        sys.exit(f"No corpus in {args.folder}. Run: python backend/scripts/fetch_tunisian_corpus.py download")
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    rng = random.Random(args.seed)
    parts: Counter = Counter()
    print(f"{'file':38} {'lines':>7} {'refused':>8} {'share':>7}")
    for path in files:
        lines = read(path)
        refused, accepted = [], []
        started = time.perf_counter()
        for line in lines:
            verdict = check_comment(line)
            if verdict.accepted:
                accepted.append(line)
            else:
                refused.append((line, verdict))
                parts.update(f"{r.category}: {r.text.lower()}" for r in verdict.refusals)
        seconds = time.perf_counter() - started
        print(f"{path.name:38} {len(lines):7} {len(refused):8} {100 * len(refused) / max(len(lines), 1):6.2f}%  ({seconds:.1f} s)")
        if args.show:
            print("  refused:")
            for line, verdict in rng.sample(refused, min(args.show, len(refused))):
                print("   ", [r.text for r in verdict.refusals], "<-", line[:160])
            print("  accepted:")
            for line in rng.sample(accepted, min(args.show, len(accepted))):
                print("   ", line[:160])
    if args.top:
        print("\nMost frequent refused parts:")
        for part, count in parts.most_common(args.top):
            print(f"{count:6}  {part}")


if __name__ == "__main__":
    main()
