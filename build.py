"""Materialize an archived thermal script set outside the game."""
import argparse
import hashlib
import json
from pathlib import Path
import subprocess
import zipfile

root = Path(__file__).resolve().parent
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("beta1", type=Path)
parser.add_argument("--tag", help="Archived beta tag in this Git clone")
parser.add_argument("--out", type=Path, default=Path("out/scripts"))
args = parser.parse_args()
if args.tag and args.tag not in (root / "ARCHIVE.md").read_text().replace("`", "").split():
    parser.error("Use a beta tag listed in ARCHIVE.md")
if args.tag and not args.tag.startswith("beta-"):
    parser.error("Expected a beta tag")


def read(name):
    if args.tag:
        return subprocess.check_output(["git", "show", f"refs/tags/{args.tag}:{name}"], cwd=root)
    return (root / name).read_bytes()


def check(data, expected, name):
    if hashlib.sha256(data).hexdigest() != expected:
        raise SystemExit(f"Checksum mismatch for {name}. Check your Beta 1 archive and project files.")


files = {}
with zipfile.ZipFile(args.beta1) as base:
    for name, info in json.loads(read("changes.json")).items():
        if "base" in info:
            source = base.read("scripts/" + name)
            check(source, info["base"], name)
            lines = source.splitlines(True)
            for start, end, replacement in reversed(info["edits"]):
                lines[start:end] = [replacement.encode()]
            content = b"".join(lines)
        else:
            content = read("src/" + name)
        check(content, info["sha256"], name)
        files[name] = content

args.out.mkdir(parents=True, exist_ok=False)
for name, content in files.items():
    path = args.out / name
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(content)
print(f"Verified {len(files)} files in {args.out}")
