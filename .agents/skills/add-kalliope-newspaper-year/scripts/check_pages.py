"""Afstem en lokal sidejournal mod den uafhængige nummerliste."""

import argparse
import csv
from pathlib import Path


def rows(filename, fields):
    with filename.open(encoding="utf-8-sig", newline="") as stream:
        reader = csv.reader(stream, delimiter="\t", strict=True)
        if next(reader, None) != fields.split():
            raise ValueError(f"{filename}: forventede kolonner {fields}")
        for row in reader:
            if len(row) != len(fields.split()) or any(not v.strip() for v in row):
                raise ValueError(f"{filename}:{reader.line_num}: manglende eller ekstra felt")
            yield [v.strip() for v in row]


def check(numbers, journal):
    expected = set()
    for key, source, first, last in rows(numbers, "del kilde fra til"):
        start, end = int(first), int(last)
        if not 1 <= start <= end:
            raise ValueError(f"{key}: ugyldigt interval")
        for page in range(start, end + 1):
            item = (key, page)
            if item in expected:
                raise ValueError(f"{key}: overlap på side {page}")
            expected.add(item)
    if not expected:
        raise ValueError("Tom nummerliste")
    seen = set()
    pending = []
    for key, page, result in rows(journal, "del side resultat"):
        item = (key, int(page))
        if item not in expected or item in seen:
            raise ValueError(f"{key}: ukendt eller gentaget side {page}")
        seen.add(item)
        if result == "åben":
            pending.append(item)
        elif result != "ingen" and not (result.startswith("fund=") and result[5:].strip()):
            raise ValueError(f"{key}: ukendt resultat på side {page}")
    missing = sorted(expected - seen)
    print(f"{len(expected)} sider, {len(missing)} mangler, {len(pending)} åbne")
    for label, items in [("mangler", missing), ("åben", sorted(pending))]:
        for key, page in items[:10]:
            print(f"{label}\t{key}\t{page}")
    return int(bool(missing or pending))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("numbers", type=Path)
    parser.add_argument("journal", type=Path)
    args = parser.parse_args()
    try:
        parser.exit(check(args.numbers, args.journal))
    except (OSError, ValueError, csv.Error) as error:
        parser.error(str(error))
