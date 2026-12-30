"""Tests for Orca housekeeping cleanup, precheck, and handoff.

Standard library only. Every run uses a temporary HOME, never starts the real
handoff and never calls the orca CLI.
"""
import contextlib
import importlib.util
import io
import os
import subprocess
import sys
import tempfile
import unittest
from unittest import mock

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
PLUGIN = os.path.join(ROOT, "plugins", "orca-housekeeping")
SCRIPT = os.path.join(PLUGIN, "skills", "orca-housekeeping", "scripts", "orchestrator_handoff.py")


def load_module(home):
    """Import the script fresh with HOME pointing at a temporary directory."""
    old = os.environ.get("HOME")
    os.environ["HOME"] = home
    try:
        spec = importlib.util.spec_from_file_location("orchestrator_handoff_under_test", SCRIPT)
        mod = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(mod)
        return mod
    finally:
        if old is None:
            del os.environ["HOME"]
        else:
            os.environ["HOME"] = old


def run_main(mod, *argv):
    out = io.StringIO()
    with mock.patch.object(sys, "argv", ["orchestrator_handoff.py", *argv]), contextlib.redirect_stdout(out):
        try:
            code = mod.main()
        except SystemExit as e:
            code = e.code
    return code, out.getvalue()


class PrecheckTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.home = self.tmp.name

    def test_nothing_due_exits_1_with_one_line(self):
        p = subprocess.run([sys.executable, SCRIPT, "precheck"], capture_output=True, text=True,
                           env={**os.environ, "HOME": self.home})
        self.assertEqual(p.returncode, 1, p.stderr)
        self.assertEqual(p.stdout.strip(), "nothing due")
        self.assertEqual(len(p.stdout.strip().splitlines()), 1)

    def test_due_starts_detached_job_and_still_exits_1(self):
        mod = load_module(self.home)
        os.makedirs(mod.STATE_DIR, exist_ok=True)
        with mock.patch.object(mod, "due_list", return_value=[{"name": "alpha"}, {"name": "beta"}]), \
                mock.patch.object(mod.subprocess, "Popen") as popen:
            code, out = run_main(mod, "precheck")
        self.assertEqual(code, 1)
        self.assertEqual(out.strip(), "started handoff for alpha, beta")
        popen.assert_called_once()
        cmd = popen.call_args[0][0]
        self.assertEqual(cmd[-1], "auto")
        self.assertTrue(popen.call_args[1].get("start_new_session"))
        self.assertTrue(os.path.exists(os.path.join(mod.STATE_DIR, "auto.out")))

    def test_auto_detach_still_exits_0(self):
        mod = load_module(self.home)
        os.makedirs(mod.STATE_DIR, exist_ok=True)
        with mock.patch.object(mod, "due_list", return_value=[{"name": "alpha"}]), \
                mock.patch.object(mod.subprocess, "Popen"):
            code, out = run_main(mod, "auto", "--detach")
        self.assertEqual(code, 0)
        self.assertIn("Started handoff for: alpha", out)


CLEANUP = os.path.join(PLUGIN, "skills", "orca-housekeeping", "scripts", "cleanup_worktrees.py")


def load_cleanup(home):
    old = os.environ.get("HOME")
    os.environ["HOME"] = home
    try:
        spec = importlib.util.spec_from_file_location("cleanup_under_test", CLEANUP)
        mod = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(mod)
        return mod
    finally:
        if old is None:
            del os.environ["HOME"]
        else:
            os.environ["HOME"] = old


class HandoffPickupTest(unittest.TestCase):
    def test_only_positive_pickup_allows_retirement(self):
        with tempfile.TemporaryDirectory() as home:
            mod = load_module(home)
            marker = os.path.join(home, "pickup")
            self.assertFalse(mod.pickup_confirmed(marker))
            for contents in ("", "missing a run", "ready\nmissing a run", "ready           still missing a run"):
                with open(marker, "w") as output:
                    output.write(contents)
                self.assertFalse(mod.pickup_confirmed(marker))
            with open(marker, "w") as output:
                output.write("ready\n")
            self.assertTrue(mod.pickup_confirmed(marker))

    def test_handoff_keeps_the_configured_model(self):
        with tempfile.TemporaryDirectory() as home:
            mod = load_module(home)
            old = {"handle": "old", "tokens": 260000, "session_id": "previous",
                   "pid": 1, "model": "sonnet", "status": "idle",
                   "worktree": "workspace", "transcript": "old.jsonl", "effort": None}

            def write_document(_handle, prompt):
                path = prompt.split("Write it to ", 1)[1].split(" (", 1)[0]
                with open(path, "w") as output:
                    output.write("Handoff evidence. " * 100)

            with (
                mock.patch.object(mod, "resolve", return_value=old),
                mock.patch.object(mod, "wait_idle"),
                mock.patch.object(mod, "session_status", return_value=("idle", "")),
                mock.patch.object(mod, "send_prompt", side_effect=write_document),
                mock.patch.object(mod, "live_sessions", return_value=[]),
                mock.patch.object(mod, "pickup_confirmed", return_value=True, create=True),
                mock.patch.object(mod, "orca", return_value={}) as orca,
                mock.patch.object(mod, "log_event"),
                mock.patch.object(mod.time, "sleep"),
                mock.patch.object(mod.time, "time", side_effect=[0, 0, 2000, 2000]),
                contextlib.redirect_stdout(io.StringIO()),
            ):
                mod.handoff({"name": "demo", "model": "fable"}, {}, {}, keep_old=True)
            args = orca.call_args_list[0].args
            self.assertEqual(args[args.index("--model") + 1], "fable")


class CleanupIgnoredPathsTest(unittest.TestCase):
    def test_no_project_specific_defaults(self):
        with tempfile.TemporaryDirectory() as home:
            mod = load_cleanup(home)
            self.assertFalse(mod.is_junk("app/app/libs/x.so"))
            self.assertTrue(mod.is_junk("node_modules/x"))
        with open(CLEANUP) as f:
            self.assertNotIn("sotto", f.read().lower())

    def test_config_list_adds_ignorable_prefixes(self):
        with tempfile.TemporaryDirectory() as home:
            d = os.path.join(home, ".claude", "orchestrator-handoff")
            os.makedirs(d)
            with open(os.path.join(d, "config.json"), "w") as f:
                f.write('{"cleanup_ignored_paths": ["vendor/blobs/"]}')
            mod = load_cleanup(home)
            self.assertTrue(mod.is_junk("vendor/blobs/a.bin"))
            self.assertFalse(mod.is_junk("vendor/src/a.c"))

    def test_bad_config_is_ignored(self):
        with tempfile.TemporaryDirectory() as home:
            d = os.path.join(home, ".claude", "orchestrator-handoff")
            os.makedirs(d)
            with open(os.path.join(d, "config.json"), "w") as f:
                f.write("not json")
            mod = load_cleanup(home)
            self.assertFalse(mod.is_junk("vendor/blobs/a.bin"))


class CleanupApplyTest(unittest.TestCase):
    def test_apply_requires_an_approved_id(self):
        with tempfile.TemporaryDirectory() as home:
            mod = load_cleanup(home)
            with mock.patch.object(mod, "workspaces") as workspaces:
                with contextlib.redirect_stderr(io.StringIO()):
                    code, _ = run_main(mod, "--apply")
            self.assertEqual(code, 2)
            workspaces.assert_not_called()

    def test_apply_only_removes_approved_worktrees_that_are_still_safe(self):
        with tempfile.TemporaryDirectory() as home:
            mod = load_cleanup(home)
            approved = {"worktreeId": "approved", "liveTerminalCount": 0}
            newly_safe = {"worktreeId": "newly-safe", "liveTerminalCount": 0}
            newly_busy = {"worktreeId": "busy", "agents": [{"hasLivePty": True}]}
            disappeared = {"worktreeId": "disappeared"}
            first_scan = [approved, newly_safe, newly_busy, disappeared]
            final_scan = [approved, newly_safe, newly_busy]

            def assess(worktree):
                return {"id": worktree["worktreeId"], "repo": "demo", "name": "",
                        "verdict": "SAFE", "why": "already merged"}

            with (
                mock.patch.object(mod, "workspaces", side_effect=[first_scan, final_scan]),
                mock.patch.object(mod, "assess", side_effect=assess),
                mock.patch.object(mod, "find_orca", return_value="orca"),
                mock.patch.object(mod, "sh", return_value=(0, '{"ok":true}')) as sh,
            ):
                code, _ = run_main(mod, "--apply", "--worktree-id", "approved",
                                   "--worktree-id", "busy", "--worktree-id",
                                   "disappeared")
            self.assertEqual(code, 0)
            sh.assert_called_once_with(["orca", "worktree", "rm", "--worktree",
                                       "id:approved", "--delete-branch", "--json"])


    def test_status_failure_holds_back_worktree(self):
        with tempfile.TemporaryDirectory() as home:
            mod = load_cleanup(home)
            with mock.patch.object(mod, "git", side_effect=[(0, ".git"), (128, "")]) as git:
                row = mod.assess({"path": home, "worktreeId": "unknown", "repo": "demo"})
            self.assertEqual(row["verdict"], "REVIEW")
            git.assert_called_with(home, "status", "--porcelain", "--ignored",
                                   "--untracked-files=all")


class LoadJsonTest(unittest.TestCase):
    def test_trailing_garbage_after_object_still_loads(self):
        # Claude Code can rewrite a session file in place and leave the tail of
        # the longer old copy behind, e.g. a stray "}". The session is still live.
        with tempfile.TemporaryDirectory() as home:
            mod = load_module(home)
            p = os.path.join(home, "s.json")
            with open(p, "w") as f:
                f.write('{"pid": 1, "sessionId": "abc"}}')
            self.assertEqual(mod.load_json(p, None), {"pid": 1, "sessionId": "abc"})

    def test_unparseable_file_returns_default(self):
        with tempfile.TemporaryDirectory() as home:
            mod = load_module(home)
            p = os.path.join(home, "s.json")
            with open(p, "w") as f:
                f.write("not json")
            self.assertIsNone(mod.load_json(p, None))


if __name__ == "__main__":
    unittest.main()
