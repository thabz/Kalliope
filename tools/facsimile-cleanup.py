#!/usr/bin/env python3
"""Plan/apply removal of superseded thumbnails, gated by verified new outputs."""
import hashlib
import json
import os
from pathlib import Path
import re
import stat
import sys

WIDTHS = (250, 500, 800)
LEGACY = re.compile(r'^(\d{3,})-w(100|150|200|250|300|400|500|600|800)\.(jpg|webp)$')


def fingerprint(filename):
    info = os.lstat(filename)
    if not stat.S_ISREG(info.st_mode):
        raise ValueError('Not a regular file: ' + str(filename))
    return [info.st_dev, info.st_ino, info.st_size, info.st_mtime_ns]


def safe_path(root, relative):
    parts = Path(relative).parts
    if Path(relative).is_absolute() or '..' in parts:
        raise ValueError('Unsafe relative path: ' + relative)
    filename = root / relative
    if filename.parent.name == '.AppleDouble' and filename.parent.is_symlink():
        raise ValueError('Symbolic metadata directory: ' + relative)
    if os.path.commonpath([str(root), str(filename.parent.resolve())]) != str(root):
        raise ValueError('Path leaves the facsimile directory: ' + relative)
    return filename


def validate_candidate(row):
    parts = Path(row['path']).parts
    if (len(parts) not in (4, 5) or parts[2] != 't' or
            (len(parts) == 5 and parts[3] != '.AppleDouble')):
        raise ValueError('Not a thumbnail deletion path: ' + row['path'])
    match = LEGACY.fullmatch(parts[-1])
    if match is None:
        raise ValueError('Unrecognized thumbnail: ' + row['path'])
    page, width, ext = match.groups()
    if ext == 'jpg' and int(width) in WIDTHS:
        raise ValueError('Cannot delete a retained thumbnail: ' + row['path'])
    target_width = next(w for w in WIDTHS if w >= int(width))
    expected = '/'.join(parts[:2]) + '/t/' + page + '-w' + str(target_width) + '.jpg'
    if row['target'] != expected:
        raise ValueError('Wrong replacement: ' + row['path'])


def plan(root, index_file, manifest):
    verified = {row['path']: row for row in json.load(open(index_file))}
    targets = {}
    count = total = metadata = 0
    digest = hashlib.sha256()
    manifest.parent.mkdir(parents=True, exist_ok=True)
    with open(manifest, 'xb') as output:
        for poet in os.scandir(root):
            if poet.name.startswith('.') or not poet.is_dir(follow_symlinks=False):
                continue
            for work in os.scandir(poet.path):
                if work.name.startswith('.') or not work.is_dir(follow_symlinks=False):
                    continue
                thumb_dir = Path(work.path) / 't'
                if not thumb_dir.is_dir() or thumb_dir.is_symlink():
                    continue
                for item in os.scandir(thumb_dir):
                    match = LEGACY.fullmatch(item.name)
                    if match is None or not item.is_file(follow_symlinks=False):
                        continue
                    page, width, ext = match.groups()
                    if ext == 'jpg' and int(width) in WIDTHS:
                        continue
                    prefix = poet.name + '/' + work.name
                    source = prefix + '/' + page + '.jpg'
                    if source not in verified:
                        continue  # Unreviewed sources and unrelated names are preserved.
                    if fingerprint(root / source)[2] != verified[source]['bytes']:
                        raise ValueError('Source no longer matches verified output: ' + source)
                    target_width = next(w for w in WIDTHS if w >= int(width))
                    target = prefix + '/t/' + page + '-w' + str(target_width) + '.jpg'
                    if target not in targets:
                        expected = verified[target]
                        actual = fingerprint(root / target)
                        if actual[2] != expected['bytes']:
                            raise ValueError('Target no longer matches verified output: ' + target)
                        targets[target] = {'stat': actual, 'hash': expected['hash']}
                    for filename in (Path(item.path), thumb_dir / '.AppleDouble' / item.name):
                        if filename.parent.name == '.AppleDouble' and filename.parent.is_symlink():
                            continue
                        if not filename.exists() or filename.is_symlink():
                            continue
                        info = fingerprint(filename)
                        relative = filename.relative_to(root).as_posix()
                        row = {'path': relative, 'stat': info, 'target': target}
                        line = (json.dumps(row, separators=(',', ':')) + '\n').encode()
                        output.write(line)
                        digest.update(line)
                        count += 1
                        total += info[2]
                        if filename.parent.name == '.AppleDouble':
                            metadata += 1
    summary = {'root': str(root), 'count': count, 'bytes': total, 'metadata_files': metadata,
               'sha256': digest.hexdigest(), 'targets': targets}
    with open(str(manifest) + '.summary.json', 'x') as output:
        json.dump(summary, output, separators=(',', ':'))
    print(json.dumps({key: value for key, value in summary.items() if key != 'targets'}))


def apply(root, manifest):
    summary = json.load(open(str(manifest) + '.summary.json'))
    if summary['root'] != str(root):
        raise ValueError('Wrong destination root')
    # Complete preflight before deleting even the first file.
    for relative, expected in summary['targets'].items():
        if fingerprint(safe_path(root, relative)) != expected['stat']:
            raise ValueError('Replacement changed: ' + relative)
    digest = hashlib.sha256()
    count = 0
    with open(manifest, 'rb') as source:
        for line in source:
            digest.update(line)
            row = json.loads(line)
            validate_candidate(row)
            if fingerprint(safe_path(root, row['path'])) != row['stat']:
                raise ValueError('Deletion candidate changed: ' + row['path'])
            if row['target'] not in summary['targets']:
                raise ValueError('Unverified replacement')
            count += 1
    if count != summary['count'] or digest.hexdigest() != summary['sha256']:
        raise ValueError('Deletion manifest changed')
    removed = freed = 0
    with open(manifest) as source:
        for line in source:
            row = json.loads(line)
            validate_candidate(row)
            filename = safe_path(root, row['path'])
            if fingerprint(filename) != row['stat']:
                raise ValueError('Deletion candidate changed during apply: ' + row['path'])
            target = safe_path(root, row['target'])
            if fingerprint(target) != summary['targets'][row['target']]['stat']:
                raise ValueError('Replacement changed during apply: ' + row['target'])
            os.unlink(filename)
            removed += 1
            freed += row['stat'][2]
            if removed % 100000 == 0:
                print(json.dumps({'removed': removed, 'bytes': freed}), flush=True)
    print(json.dumps({'removed': removed, 'bytes': freed, 'manifest_sha256': summary['sha256']}))


if __name__ == '__main__':
    action = sys.argv[1]
    root = Path(sys.argv[2]).resolve()
    manifest = Path(sys.argv[-1]).resolve()
    if os.path.commonpath([str(root), str(manifest)]) == str(root):
        raise ValueError('Keep the deletion manifest outside the public directory')
    if action == 'plan' and len(sys.argv) == 5:
        plan(root, sys.argv[3], manifest)
    elif action == 'apply' and len(sys.argv) == 4:
        apply(root, manifest)
    else:
        raise ValueError('Usage: facsimile-cleanup.py plan ROOT VERIFIED_OUTPUTS_JSON MANIFEST | apply ROOT MANIFEST')
