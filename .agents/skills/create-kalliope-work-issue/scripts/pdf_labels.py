"""Opdatér PDF-labels for de kontrollerede kilder i ét issue."""

import argparse
import json
import subprocess

LABELS = {
    "mangler": {"Mangler PDF"},
    "uafklaret": set(),
    "fundet": {"Har PDF"},
    "mangelfuld": {"Har PDF", "Mangelfuld PDF"},
    "valideret": {"Har PDF", "Valideret PDF", "Stop tokenspild"},
}
MANAGED = set().union(*LABELS.values())


def label_args(status, current):
    desired = LABELS[status]
    args = []
    for option, labels in (
        ("--add-label", desired - current),
        ("--remove-label", (current & MANAGED) - desired),
    ):
        for label in sorted(labels):
            args.extend([option, label])
    return args


def update(repo, number, status):
    target = [str(number), "--repo", repo]
    result = subprocess.check_output(
        ["gh", "issue", "view", *target, "--json", "body,labels,state"], text=True
    )
    issue = json.loads(result)
    if issue["state"] != "OPEN":
        raise SystemExit("Issuet er lukket.")
    if status == "mangler" and "Forgæves kildesøgning" not in issue["body"]:
        raise SystemExit("Dokumentér først forgæves kildesøgning i beskrivelsen.")
    current = {label["name"] for label in issue["labels"]}
    args = label_args(status, current)
    if args:
        subprocess.run(["gh", "issue", "edit", *target, *args], check=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("repo", help="ejer/repository")
    parser.add_argument("number", type=int)
    parser.add_argument("status", choices=LABELS)
    options = parser.parse_args()
    update(options.repo, options.number, options.status)
