#!/usr/bin/env python3
"""Remove Orca worktrees whose work is finished.

Dry run by default: prints a verdict for every workspace. Pass --apply with the
approved worktree IDs to remove those still marked SAFE. Removal goes through `orca worktree rm --delete-branch`
without --force, so Git itself refuses a dirty tree and Orca only deletes a
branch it can prove is merged.

A worktree is SAFE when all of these hold:
  - it is a linked Git worktree (never a repo's main checkout or a plain folder)
  - no live terminal or agent is attached
  - `git status` is empty: no modified and no untracked files
  - its work is preserved: its PR is merged, or HEAD is already in the default
    branch, or every commit is patch-identical to one there, or HEAD exists on
    the remote
  - it holds no git-ignored files other than build and cache output

Python 3.9, standard library only. Needs `orca`, `git`, and `gh` for PR state.
"""
import argparse
import collections
import json
import os
import shutil
import subprocess
import sys

JUNK = ("node_modules", ".venv", "venv", "__pycache__", ".codegraph", "dist", "build", ".pytest_cache",
        ".ruff_cache", ".mypy_cache", ".next", ".turbo", ".DS_Store", ".playwright-mcp", ".vercel",
        "coverage", ".coverage", ".eggs", ".tox", ".cache", "target", "_out", "scheduled_tasks.lock",
        # Brainstorm folders are never committed, so they are disposable, and test and
        # build output regenerates.
        ".superpowers", "test-results", "playwright-report", ".gradle", ".open-next", ".bundle-check",
        ".build")
JUNK_SUFFIXES = (".egg-info", ".pyc", ".tsbuildinfo")
# Extra ignorable path prefixes come from `cleanup_ignored_paths` (a list of strings) in
# ~/.claude/orchestrator-handoff/config.json, for fetched or generated files a project keeps
# only in its main checkout.
CONFIG = os.path.join(os.path.expanduser("~"), ".claude", "orchestrator-handoff", "config.json")


def load_ignored_paths():
    try:
        with open(CONFIG) as f:
            paths = json.load(f).get("cleanup_ignored_paths", [])
        return tuple(p for p in paths if isinstance(p, str) and p)
    except (OSError, ValueError, AttributeError):
        return ()


JUNK_PATHS = load_ignored_paths()


def find_orca():
    for cand in (os.environ.get("ORCA_CLI_COMMAND"), shutil.which("orca"),
                 "/Applications/Orca.app/Contents/Resources/bin/orca"):
        if cand and os.path.exists(cand):
            return cand
    sys.exit("orca CLI not found")


def sh(cmd, cwd=None):
    p = subprocess.run(cmd, capture_output=True, text=True, cwd=cwd)
    return p.returncode, p.stdout.strip()


def git(path, *a):
    return sh(["git", "-C", path, *a])


def workspaces():
    rc, out = sh([find_orca(), "worktree", "ps", "--json"])
    return json.loads(out)["result"]["worktrees"]


_prs = {}


def pr_for(main_path, branch):
    if main_path not in _prs:
        rc, out = sh(["gh", "pr", "list", "--state", "all", "--limit", "500",
                      "--json", "number,state,headRefName,headRefOid"], cwd=main_path)
        try:
            _prs[main_path] = json.loads(out)
        except ValueError:
            _prs[main_path] = []
    hits = [p for p in _prs[main_path] if p["headRefName"] == branch]
    return max(hits, key=lambda p: p["number"]) if hits else None


def is_junk(path):
    parts = [p for p in path.strip("/").split("/") if p]
    if any(path.startswith(j) for j in JUNK_PATHS):
        return True
    return any(p in JUNK or p.endswith(JUNK_SUFFIXES) for p in parts)


def has_live_session(worktree):
    return worktree.get("liveTerminalCount") or any(
        agent.get("hasLivePty") for agent in worktree.get("agents") or []
    )


def assess(w):
    path = w["path"]
    r = {"id": w["worktreeId"], "repo": w["repo"], "name": w.get("displayName") or "", "path": path}
    if w.get("isMainWorktree"):
        return dict(r, verdict="KEEP", why="main checkout")
    if w["worktreeId"].count("::") > 1 or not os.path.isdir(path) or git(path, "rev-parse", "--git-dir")[0]:
        return dict(r, verdict="KEEP", why="not a linked Git worktree")
    if has_live_session(w):
        return dict(r, verdict="KEEP", why="live terminal or agent")
    rc, status = git(path, "status", "--porcelain", "--ignored", "--untracked-files=all")
    if rc:
        return dict(r, verdict="REVIEW", why="could not check git status")
    lines = [l for l in status.splitlines() if l]
    if any(not l.startswith(("??", "!!")) for l in lines):
        return dict(r, verdict="REVIEW", why="modified files")
    if any(l.startswith("??") for l in lines):
        return dict(r, verdict="REVIEW", why="untracked files")
    kept = [l[3:] for l in lines if l.startswith("!!") and not is_junk(l[3:])]

    _, branch = git(path, "rev-parse", "--abbrev-ref", "HEAD")
    _, head = git(path, "rev-parse", "HEAD")
    rc, default = git(path, "symbolic-ref", "--short", "refs/remotes/origin/HEAD")
    default = default if rc == 0 else "origin/main"
    _, common = git(path, "rev-parse", "--path-format=absolute", "--git-common-dir")
    main_path = os.path.dirname(common) if common.endswith("/.git") else common
    pr = pr_for(main_path, branch)
    r["branch"] = branch

    if not (pr and pr["state"] == "OPEN") and not kept \
            and git(path, "merge-base", "--is-ancestor", "HEAD", default)[0] == 0:
        return dict(r, verdict="SAFE", why="already in " + default)
    if pr and pr["state"] == "OPEN":
        return dict(r, verdict="KEEP", why=f"PR #{pr['number']} is open")
    if kept:
        return dict(r, verdict="REVIEW", why="ignored files worth a look: " + ", ".join(kept[:3]))
    if pr and pr["state"] == "MERGED" and pr["headRefOid"] == head:
        return dict(r, verdict="SAFE", why=f"PR #{pr['number']} merged")
    _, cherry = git(path, "cherry", default, "HEAD")
    if cherry and all(l.startswith("-") for l in cherry.splitlines()):
        return dict(r, verdict="SAFE", why="every commit is already in " + default)
    _, remote = git(path, "branch", "-r", "--contains", "HEAD")
    if pr and pr["state"] == "MERGED" and remote:
        return dict(r, verdict="SAFE", why=f"PR #{pr['number']} merged; HEAD is on the remote")
    if remote:
        return dict(r, verdict="REVIEW", why="pushed, but no merged PR")
    return dict(r, verdict="REVIEW", why="has commits that exist only here")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--apply", action="store_true", help="remove approved worktrees that are still SAFE")
    ap.add_argument("--worktree-id", action="append", default=[],
                    help="an approved ID from the dry run; repeat for each worktree")
    ap.add_argument("--json", action="store_true", help="print the assessment as JSON")
    args = ap.parse_args()
    if args.apply and not args.worktree_id:
        ap.error("--apply requires at least one approved --worktree-id from the dry run")
    approved = set(args.worktree_id)

    rows = [assess(w) for w in workspaces()]
    if args.json:
        print(json.dumps(rows, indent=1))
    else:
        counts = collections.Counter(r["verdict"] for r in rows)
        print("  ".join(f"{k}: {v}" for k, v in sorted(counts.items())))
        for r in sorted(rows, key=lambda r: (r["verdict"], r["repo"], r["name"])):
            if r["verdict"] == "KEEP" and r["why"] in ("main checkout", "not a linked Git worktree"):
                continue
            print(f"  {r['verdict']:<7} {r['repo']:<18} {r['name'][:34]:<34} {r['why']}")
    if not args.apply:
        if not args.json:
            print("\nDry run. Use --json to see worktree IDs for review and approval.")
        return 0

    idle_ids = {worktree["worktreeId"] for worktree in workspaces()
                if not has_live_session(worktree)}
    removed = failed = 0
    for r in rows:
        if r["verdict"] != "SAFE" or r["id"] not in approved or r["id"] not in idle_ids:
            continue
        rc, out = sh([find_orca(), "worktree", "rm", "--worktree", "id:" + r["id"], "--delete-branch", "--json"])
        try:
            ok = json.loads(out).get("ok")
        except ValueError:
            ok = False
        if ok:
            removed += 1
        else:
            failed += 1
            print(f"  FAILED {r['repo']} / {r['name']}: {out[:300]}")
    print(f"\nRemoved {removed}, failed {failed}.")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
