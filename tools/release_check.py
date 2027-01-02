"""Review the exact staged or proposed Git diff without echoing sensitive matches."""
import argparse
import re
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PATTERNS = {
    "conflict": r"^(?:<{7}|>{7}|={7}|\|{7})(?:\s|$)",
    "private path": r"(?i)(?:file:[/]+|[a-z]:[\\/](?:users|projects|documents and settings)[\\/]|/(?:home|Users)/[^/\s]+/|(?:^|[^\w])_local[\\/])",
    "email": r"(?i)[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}",
    "phone": r"(?<!\d)(?:\+1[-. ]?)?(?:\(\d{3}\)|\d{3})[-. ]\d{3}[-. ]\d{4}(?!\d)",
    "credential": r"(?i)(?:github_pat_|gh[pousr]_|sk-(?:proj-)?|AKIA)[a-z0-9_-]{16,}|-----BEGIN [A-Z ]*PRIVATE KEY-----|https?://[^/\s:]+:[^/\s]+@",
}
RULES = {name: re.compile(pattern) for name, pattern in PATTERNS.items()}


def git(*args):
    return subprocess.check_output(["git", *args], cwd=ROOT)


def screen(line):
    return [name for name, pattern in RULES.items() if pattern.search(line)]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--staged", action="store_true")
    mode.add_argument("--base")
    opt = parser.parse_args()
    if git("ls-files", "-u"):
        raise SystemExit("Resolve unmerged files first.")
    if opt.staged:
        args = ["--cached"]
    else:
        base = git("rev-parse", "--verify", "--end-of-options", opt.base + "^{commit}").decode().strip()
        if git("merge-base", base, "HEAD").decode().strip() != base:
            raise SystemExit("Base has advanced or diverged. Reconcile before review.")
        args = [base, "HEAD"]
    git("diff", "--check", *args, "--")
    files = git("diff", "--no-renames", "--name-only", "-z", *args, "--").decode().split("\0")[:-1]
    if not files:
        raise SystemExit("Empty diff. Check the selected scope.")
    findings = 0
    for path in files:
        parts = Path(path).parts
        if screen(path) or any(p.lower() in {"_local", "_output", ".codex-attachments", ".env", ".claude", ".codex"} or
                               p.lower().startswith(".env.") or p.lower().endswith((".pem", ".key", ".pfx")) for p in parts):
            print("Review sensitive filename in diff, item", files.index(path)+1)
            findings += 1
            continue
        diff = git("--literal-pathspecs", "diff", "--no-ext-diff", "--no-textconv", "--no-renames", "--unified=0", *args, "--", path)
        for line in diff.decode("utf8", "replace").splitlines():
            if line.startswith("Binary files "):
                print("Manual content and metadata review required:", path)
            if line.startswith("+") and not line.startswith("+++ b/"):
                for name in screen(line[1:]):
                    print("Inspect", name, "in", path)
                    findings += 1
    if findings:
        raise SystemExit(f"Review {findings} potential issues before pushing.")
    print(f"Checked {len(files)} changed paths and added text. Inspect artwork, archives, personal data and author metadata separately.")


if __name__ == "__main__":
    main()
