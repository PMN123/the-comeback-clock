"""Combine the audited aggregates and score timelines for the static website."""

import argparse
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path, help="Destination data.js in the website directory")
    args = parser.parse_args()
    data = json.loads((ROOT / "comeback.json").read_text())
    data["timelines"] = json.loads((ROOT / "timeline.json").read_text())
    payload = json.dumps(data, ensure_ascii=False, separators=(",", ":"))
    args.output.write_text("const comebackData = " + payload + ";\n")


if __name__ == "__main__":
    main()
