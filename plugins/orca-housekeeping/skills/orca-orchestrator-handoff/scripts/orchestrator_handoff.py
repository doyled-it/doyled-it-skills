#!/usr/bin/env python3
"""Move a long-running Orca orchestrator session onto a fresh, small context.

The old session writes a handoff document, a new session is launched in the same
Orca workspace to read it and take over the orchestration runs, and the old
session is shut down once the new one confirms it has taken over.

Commands:
  status                      show each registered orchestrator and its context size
  check                       exit 0 if a handoff is due, 1 if not (for schedulers)
  precheck                    like check, but also starts the detached handoff when one
                              is due, and always exits 1 (for an Orca automation precheck
                              that should never launch an agent)
  handoff <name>... | --all   hand off now (waits for the session to go idle)
  auto                        hand off every orchestrator that is due
  add <name> <worktree-id>    register an orchestrator
  remove <name>               unregister one

Python 3.9, standard library only. Needs the `orca` CLI and a running Orca.
"""
import argparse
import datetime as dt
import fcntl
import glob
import json
import os
import re
import shutil
import subprocess
import sys
import time

HOME = os.path.expanduser("~")
STATE_DIR = os.path.join(HOME, ".claude", "orchestrator-handoff")
CONFIG = os.path.join(STATE_DIR, "config.json")
STATE = os.path.join(STATE_DIR, "state.json")
LOG = os.path.join(STATE_DIR, "log.jsonl")
DOC_ROOT = os.path.join(HOME, ".claude", "handoffs")
DEFAULTS = {"threshold_tokens": 250000, "cooldown_minutes": 180, "orchestrators": []}

ESC_DOWN, ESC_UP = "\x1b[B", "\x1b[A"
# "shell" is an idle prompt with a background shell command still running.
READY = ("idle", "shell")


class HandoffError(Exception):
    pass


def say(msg):
    print(f"[{dt.datetime.now():%H:%M:%S}] {msg}", flush=True)


def find_orca():
    for cand in (os.environ.get("ORCA_CLI_COMMAND"), shutil.which("orca"),
                 "/Applications/Orca.app/Contents/Resources/bin/orca", "/usr/local/bin/orca"):
        if cand and os.path.exists(cand):
            return cand
    raise HandoffError("orca CLI not found")


def orca(*args, timeout=120, check=True):
    """Run an orca command with --json and return its `result`."""
    p = subprocess.run([find_orca(), *args, "--json"], capture_output=True, text=True, timeout=timeout)
    try:
        d = json.loads(p.stdout)
    except ValueError:
        d = {"ok": False, "error": {"code": "bad_output", "message": (p.stdout + p.stderr)[:400]}}
    if not d.get("ok"):
        if check:
            err = d.get("error") or {}
            raise HandoffError(f"orca {' '.join(args[:3])}: {err.get('code')}: {str(err.get('message'))[:300]}")
        return d
    return d.get("result") if check else d


def load_json(path, default):
    try:
        with open(path) as f:
            text = f.read()
    except OSError:
        return default
    try:
        # raw_decode reads the first JSON value and ignores what follows: Claude
        # Code can leave a stray tail (such as "}") when it rewrites a session file.
        return json.JSONDecoder().raw_decode(text.lstrip())[0]
    except ValueError:
        return default


def save_json(path, data):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    tmp = path + ".tmp"
    with open(tmp, "w") as f:
        json.dump(data, f, indent=1)
    os.replace(tmp, path)


def load_config():
    cfg = dict(DEFAULTS)
    cfg.update(load_json(CONFIG, {}))
    return cfg


def log_event(**kw):
    os.makedirs(STATE_DIR, exist_ok=True)
    kw["at"] = dt.datetime.now().isoformat(timespec="seconds")
    with open(LOG, "a") as f:
        f.write(json.dumps(kw) + "\n")


def pid_alive(pid):
    try:
        os.kill(pid, 0)
        return True
    except OSError:
        return False


def proc_info(pid):
    """Orca identifiers from the process environment, plus model and effort flags."""
    p = subprocess.run(["ps", "eww", "-o", "command=", "-p", str(pid)], capture_output=True, text=True)
    out = p.stdout
    env = dict(re.findall(r"(?:^|\s)(ORCA_(?:PANE_KEY|TERMINAL_HANDLE|WORKTREE_ID))=(\S+)", out))
    args = subprocess.run(["ps", "-o", "args=", "-p", str(pid)], capture_output=True, text=True).stdout
    model = re.search(r"--model (\S+)", args)
    effort = re.search(r"--effort (\S+)", args)
    return {"pane": env.get("ORCA_PANE_KEY"), "handle": env.get("ORCA_TERMINAL_HANDLE"),
            "worktree": env.get("ORCA_WORKTREE_ID"),
            "model": model.group(1) if model else None, "effort": effort.group(1) if effort else None}


def transcript_path(cwd, session_id):
    slug = re.sub(r"[^A-Za-z0-9]", "-", cwd)
    return os.path.join(HOME, ".claude", "projects", slug, session_id + ".jsonl")


def context_tokens(path):
    """Context size = the input side of the last main-thread assistant message."""
    best = (0, None)
    try:
        with open(path, "rb") as f:
            f.seek(0, 2)
            size = f.tell()
            f.seek(max(0, size - 6_000_000))
            for line in f.read().decode("utf-8", "ignore").splitlines():
                if '"usage"' not in line:
                    continue
                try:
                    o = json.loads(line)
                except ValueError:
                    continue
                if o.get("type") != "assistant" or o.get("isSidechain"):
                    continue
                msg = o.get("message") or {}
                u = msg.get("usage") or {}
                t = (u.get("input_tokens", 0) + u.get("cache_read_input_tokens", 0)
                     + u.get("cache_creation_input_tokens", 0))
                if t:
                    best = (t, msg.get("model"))
    except OSError:
        pass
    return best


def live_sessions():
    out = []
    for f in glob.glob(os.path.join(HOME, ".claude", "sessions", "*.json")):
        d = load_json(f, None)
        if not d or not pid_alive(d.get("pid", -1)):
            continue
        d.update(proc_info(d["pid"]))
        out.append(d)
    return out


def session_status(pid):
    d = load_json(os.path.join(HOME, ".claude", "sessions", f"{pid}.json"), {})
    return d.get("status"), d.get("waitingFor")


def resolve(orch, state, session_id=None):
    """Find the orchestrator's live session and its current terminal handle."""
    wt = orch["worktree"]
    path = wt.split("::")[1]
    sessions = live_sessions()
    cands = [s for s in sessions if s.get("worktree") == wt]
    if not cands:  # sessions started before Orca exported its identifiers
        cands = [s for s in sessions if not s.get("worktree") and s.get("cwd") == path]
    want = session_id or (state.get(orch["name"]) or {}).get("session_id")
    pick = [s for s in cands if s["sessionId"] == want] if want else []
    if not pick:
        if len(cands) > 1:
            ids = ", ".join(
                f"{s['sessionId']} ({context_tokens(transcript_path(s['cwd'], s['sessionId']))[0] // 1000}k tokens)"
                for s in cands)
            raise HandoffError(f"{orch['name']}: several Claude sessions in this workspace: {ids}. "
                               f"Pass --session <session id> to choose.")
        pick = cands
    if not pick:
        raise HandoffError(f"{orch['name']}: no live Claude session in {wt}")
    s = pick[0]
    tpath = transcript_path(s["cwd"], s["sessionId"])
    tokens, tmodel = context_tokens(tpath)
    handle = None
    terms = orca("terminal", "list", "--worktree", "id:" + wt)["terminals"]
    for t in terms:
        if s.get("pane") and f"{t['tabId']}:{t['leafId']}" == s["pane"]:
            handle = t["handle"]
    if not handle:
        agent_terms = [t for t in terms if t.get("agentIdentity") == "claude"]
        if len(agent_terms) == 1:
            handle = agent_terms[0]["handle"]
    return {"name": orch["name"], "worktree": wt, "path": path, "pid": s["pid"],
            "session_id": s["sessionId"], "status": s.get("status"), "waiting_for": s.get("waitingFor"),
            # The transcript shows the model in use; the launch flag goes stale after /model.
            "handle": handle, "tokens": tokens, "model": tmodel or s.get("model"),
            "effort": s.get("effort"), "transcript": tpath}


def handoff_running(name):
    try:
        with open(os.path.join(STATE_DIR, f"{name}.lock"), "a") as f:
            fcntl.flock(f, fcntl.LOCK_EX | fcntl.LOCK_NB)
        return False
    except OSError:
        return True


def is_due(r, cfg, state):
    if r["tokens"] < cfg["threshold_tokens"]:
        return False, "under threshold"
    if handoff_running(r["name"]):
        return False, "handoff running"
    hold = (state.get(r["name"]) or {}).get("hold_until")
    if hold and time.time() < hold:
        return False, "on hold until " + time.strftime("%H:%M", time.localtime(hold))
    if r["status"] not in READY:
        return False, f"session is {r['status']}"
    last = (state.get(r["name"]) or {}).get("handed_off_at")
    if last and time.time() - last < cfg["cooldown_minutes"] * 60:
        return False, "in cooldown"
    return True, "due"


def screen(handle):
    r = orca("terminal", "read", "--terminal", handle, "--screen")
    return "\n".join(r["terminal"]["tail"])


def send_keys(handle, text):
    orca("terminal", "send", "--terminal", handle, "--text", text)


def answer_resume_dialog(handle):
    """Claude asks before re-reading a long idle conversation. Choose Resume."""
    if "Resume this conversation?" not in screen(handle):
        return False
    send_keys(handle, ESC_DOWN)
    time.sleep(0.8)
    send_keys(handle, ESC_UP)
    time.sleep(0.8)
    if not re.search(r"❯\s+Resume", screen(handle)):
        raise HandoffError("could not select Resume in the resume dialog")
    send_keys(handle, "\r")
    say("  answered the 'Resume this conversation?' dialog with Resume")
    return True


def confirm_exit_dialog(handle):
    """On /exit, Claude asks what to do with background commands. Stop them:
    the handoff document lists them and the new session has restarted them."""
    text = screen(handle)
    if "Background work is running" not in text:
        return False
    if not re.search(r"❯\s+1\. Exit and stop tasks", text):
        return False
    send_keys(handle, "\r")
    return True


def send_prompt(handle, text):
    d = orca("terminal", "send", "--terminal", handle, "--text", text, "--enter",
             "--wait-submit", "20", check=False)
    if d.get("ok"):
        return
    code = (d.get("error") or {}).get("code")
    if code != "agent_prompt_blocked":
        raise HandoffError(f"send failed: {code}: {str((d.get('error') or {}).get('message'))[:200]}")
    # Orca thinks a menu is open. Type and submit as two separate inputs.
    send_keys(handle, text)
    time.sleep(1.0)
    orca("terminal", "send", "--terminal", handle, "--enter")


def wait_idle(pid, minutes, what):
    deadline = time.time() + minutes * 60
    while True:
        status, waiting = session_status(pid)
        if status in READY:
            return
        if not pid_alive(pid):
            raise HandoffError(f"{what}: process {pid} exited")
        if time.time() > deadline:
            raise HandoffError(f"{what}: still {status} ({waiting}) after {minutes} min")
        time.sleep(5)


HANDOFF_REQUEST = """\
Your context has grown to about {k}k tokens, which makes every turn expensive. A fresh session is about to take over as orchestrator for this workspace, and it starts with nothing but a handoff document that you write now. Write it to {doc} (create the folder if needed). After this turn you will be shut down, so anything the next session needs has to be in that document or in files it points to.

The reader is a new Claude session with the same tools, skills, CLAUDE.md and memory folder as you, and none of this conversation. Write for that reader: full sentences, exact paths, IDs and commands, and no shorthand you coined here. Aim for what it needs to continue correctly, not a history of what happened. Link to plans, issues, PRs and report files instead of restating them.

Cover these, skipping any that are empty:
- Goal: what the user is trying to get done, and what done looks like.
- State: what is finished, what is in progress, what has not started. For anything in progress, say exactly where it stands.
- Orca coordination: run `orca orchestration run-current` and `orca orchestration worker-list --json`, then record every run ID you coordinate and every live or pending worker with its dispatch ID, workspace, task, and what you expect back from it. Note any orchestration message you have not answered. If you coordinate no runs, say so.
- Things that end with this session: background commands, monitors, timers or scheduled wakeups you started, and what each was waiting for, so the next session can restart them.
- Waiting on the user: every open question, approval or decision, with the options and what you recommended.
- Standing instructions the user gave in this conversation that are not already in CLAUDE.md or memory, such as how merges are approved or how they want reports.
- Next steps, in order, each concrete enough to start on.
- Traps: things that looked right and were wrong, flaky checks, facts you had to verify, anything you would warn a colleague about.
- Pointers: plan and spec files, issue and PR links, report files, key paths.

Save anything durable to memory as you normally would. Don't start new work or new workers in this turn. When the document is written, reply with one line giving its path."""

PICKUP = """\
You are taking over as the orchestrator for this workspace. The previous orchestrator session's context had grown to about {k}k tokens, which made every turn expensive, so it wrote a handoff document and is being retired. You start fresh, with that document as your source of truth.

1. Read the handoff document: {doc}. The previous conversation is still on disk at {transcript} in case the document lacks a detail. It is very large, so search it with grep for a specific term; do not read it through.
2. Take over coordination. Load the orchestration guide with `orca skills get orchestration`. For the run the document lists, run `orca orchestration run-use --id <run_id>` from this terminal, then confirm with `orca orchestration run-current` and `orca orchestration worker-list --json`. `run-use` keeps only the run it names, so if the document lists several runs with live or pending work, read `orca skills get orchestration --reference references/coordinator-loop.md` before binding. Workers keep running during the switch, and their reports will now come to you. If the document says there are no runs, skip this step.
3. Restart anything the document lists as ending with the old session, such as background waits, monitors or timers.
4. Once you have bound every required run and restarted the required background work, write exactly `ready` to {marker}. Leave the marker unwritten and report the blocker if you cannot confirm takeover. The script waits for this acknowledgment before it retires the old session.
5. Give the user a short status: where things stand, what is running, and what needs their decision. Then continue from the document's next steps. Don't repeat work it records as done, and leave anything it marks as waiting for the user until they answer."""


def pickup_confirmed(marker):
    try:
        with open(marker, encoding="utf-8") as source:
            return source.read(16) in ("ready", "ready\n")
    except (OSError, UnicodeError):
        return False


def handoff(orch, cfg, state, wait_idle_min=30, session_id=None, keep_old=False):
    name = orch["name"]
    os.makedirs(STATE_DIR, exist_ok=True)
    with open(os.path.join(STATE_DIR, f"{name}.lock"), "w") as lock:
        try:
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except OSError as error:
            raise HandoffError(f"{name}: another handoff is already running") from error
        return perform_handoff(orch, state, wait_idle_min, session_id, keep_old)


def perform_handoff(orch, state, wait_idle_min, session_id, keep_old):
    name = orch["name"]
    old = resolve(orch, state, session_id)
    if not old["handle"]:
        raise HandoffError(f"{name}: could not find the session's Orca terminal")
    k = round(old["tokens"] / 1000)
    say(f"{name}: session {old['session_id']} (pid {old['pid']}), about {k}k tokens, {old['model']}")

    if old["status"] == "waiting":
        if not answer_resume_dialog(old["handle"]):
            raise HandoffError(f"{name}: the session has a dialog open ({old['waiting_for']}). "
                               f"Close it first; read the screen with `orca terminal read --screen`.")
        time.sleep(3)
    say(f"{name}: waiting for the old session to be idle")
    wait_idle(old["pid"], wait_idle_min, f"{name} old session")

    stamp = dt.datetime.now().strftime("%Y%m%d-%H%M%S-%f")
    doc_dir = os.path.join(DOC_ROOT, name)
    os.makedirs(doc_dir, exist_ok=True)
    doc = os.path.join(doc_dir, f"{stamp}.md")
    marker = doc + ".picked-up"

    # 1. The old session writes the handoff document.
    say(f"{name}: asking the old session for a handoff document at {doc}")
    send_prompt(old["handle"], HANDOFF_REQUEST.format(k=k, doc=doc))
    time.sleep(8)
    deadline = time.time() + 25 * 60
    while True:
        status, waiting = session_status(old["pid"])
        if status == "waiting" and answer_resume_dialog(old["handle"]):
            time.sleep(5)
            continue
        if status in READY and os.path.exists(doc) and os.path.getsize(doc) > 600:
            break
        if not pid_alive(old["pid"]):
            raise HandoffError(f"{name}: old session exited before writing the document")
        if time.time() > deadline:
            raise HandoffError(f"{name}: no handoff document after 25 min (session is {status}, {waiting}). "
                               f"The old session is still running; nothing else was changed.")
        time.sleep(6)
    say(f"{name}: handoff document written ({os.path.getsize(doc)} bytes)")

    # 2. Launch the fresh session in the same workspace.
    before = {s["pid"] for s in live_sessions()}
    cmd = ["agent", "launch", "--agent", "claude", "--worktree", "id:" + old["worktree"],
           "--prompt", PICKUP.format(k=k, doc=doc, transcript=old["transcript"], marker=marker)]
    # A model set in the config wins over whatever the old session ran on.
    model = orch.get("model") or old["model"]
    if model:
        cmd += ["--model", model]
        if model != old["model"]:
            say(f"{name}: new session will run on {model} (old one was on {old['model']})")
        if old["effort"]:
            cmd += ["--effort", old["effort"]]
    res = orca(*cmd, timeout=180)
    log_event(event="launch", name=name, raw=json.dumps(res)[:1500])
    launch = res.get("launch") or res
    outcome = launch.get("outcome") or {}
    say(f"{name}: launched new session ({outcome.get('kind')}, {outcome.get('handle')}), "
        f"prompt {((launch.get('prompt') or {}).get('outcome'))}")

    # 3. Wait for the new session to confirm it has taken over.
    new = None
    deadline = time.time() + 25 * 60
    while not pickup_confirmed(marker):
        if new is None:
            fresh = [s for s in live_sessions() if s["pid"] not in before and s.get("worktree") == old["worktree"]]
            if fresh:
                new = fresh[0]
                say(f"{name}: new session {new['sessionId']} (pid {new['pid']})")
        if time.time() > deadline:
            raise HandoffError(f"{name}: the new session did not confirm takeover within 25 min. "
                               f"Both sessions are still running. Check the new one, then retire the old "
                               f"one by hand with /exit. Document: {doc}")
        time.sleep(6)
    say(f"{name}: new session confirmed takeover")
    if new is None:
        fresh = [s for s in live_sessions() if s["pid"] not in before and s.get("worktree") == old["worktree"]]
        new = fresh[0] if fresh else {}

    # 4. Retire the old session. It stays resumable with `claude --resume <id>`.
    retired = False
    if not keep_old:
        try:
            wait_idle(old["pid"], 10, f"{name} old session")
            send_keys(old["handle"], "/exit")
            time.sleep(1.5)
            orca("terminal", "send", "--terminal", old["handle"], "--enter")
            for i in range(30):
                if not pid_alive(old["pid"]):
                    break
                time.sleep(1.5)
                if i == 3 and confirm_exit_dialog(old["handle"]):
                    say(f"{name}: confirmed 'Exit and stop tasks' for the old session's background work")
            if pid_alive(old["pid"]):
                say(f"{name}: WARNING old session (pid {old['pid']}) did not exit; left running")
            else:
                orca("terminal", "close", "--terminal", old["handle"], check=False)
                retired = True
                say(f"{name}: old session retired and its tab closed")
        except HandoffError as e:
            say(f"{name}: WARNING could not retire the old session: {e}")

    state[name] = {"session_id": new.get("sessionId"), "handed_off_at": time.time(),
                   "doc": doc, "previous_session_id": old["session_id"]}
    save_json(STATE, state)
    log_event(event="handoff", name=name, old_session=old["session_id"], old_tokens=old["tokens"],
              new_session=new.get("sessionId"), doc=doc, retired_old=retired)
    orca("worktree", "set", "--worktree", "id:" + old["worktree"], "--comment",
         f"Fresh orchestrator since {dt.datetime.now():%b %d %H:%M} (was {k}k tokens)", check=False)
    return {"name": name, "doc": doc, "old_session": old["session_id"],
            "new_session": new.get("sessionId"), "retired_old": retired, "old_tokens": old["tokens"]}


def notify(text):
    subprocess.run(["osascript", "-e",
                    f'display notification {json.dumps(text)} with title "Orchestrator handoff"'],
                   capture_output=True)


def cmd_status(cfg, state):
    if not cfg["orchestrators"]:
        print("No orchestrators registered. Use: add <name> <worktree-id>")
        return 0
    print(f"threshold {cfg['threshold_tokens'] // 1000}k tokens, cooldown {cfg['cooldown_minutes']} min")
    for o in cfg["orchestrators"]:
        try:
            r = resolve(o, state)
            due, why = is_due(r, cfg, state)
            nxt = f"  next: {o['model']}" if o.get("model") and o["model"] != r["model"] else ""
            print(f"  {o['name']:<12} {r['tokens'] // 1000:>4}k  {r['status'] or '?':<8} "
                  f"{(r['model'] or '?'):<18} {'DUE' if due else why:<16} session {r['session_id']}{nxt}")
        except HandoffError as e:
            print(f"  {o['name']:<12} {e}")
    return 0


def due_list(cfg, state):
    out = []
    for o in cfg["orchestrators"]:
        try:
            r = resolve(o, state)
        except HandoffError:
            continue
        if is_due(r, cfg, state)[0]:
            out.append(o)
    return out


def start_detached(targets):
    """Start `auto` in a detached background process; return the progress file path."""
    os.makedirs(STATE_DIR, exist_ok=True)
    out_path = os.path.join(STATE_DIR, "auto.out")
    with open(out_path, "a") as out:
        subprocess.Popen([sys.executable, os.path.abspath(__file__), "auto"],
                         stdout=out, stderr=subprocess.STDOUT, start_new_session=True)
    return out_path


def cmd_precheck(cfg, state):
    """Decide like `check`, start the detached job when due, and always exit 1."""
    try:
        targets = due_list(cfg, state)
        if not targets:
            print("nothing due")
        else:
            start_detached(targets)
            print(f"started handoff for {', '.join(o['name'] for o in targets)}")
    except Exception as e:  # never let a failure look like "launch an agent"
        print(f"precheck failed: {str(e)[:200]}")
    return 1


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    sub.add_parser("status")
    sub.add_parser("check")
    sub.add_parser("precheck", help="check, start the detached handoff when due, always exit 1")
    au = sub.add_parser("auto")
    au.add_argument("--detach", action="store_true",
                    help="start the handoffs in the background and return at once")
    h = sub.add_parser("handoff")
    h.add_argument("names", nargs="*")
    h.add_argument("--all", action="store_true")
    h.add_argument("--session", help="session id, when a workspace has several Claude sessions")
    h.add_argument("--wait-idle", type=int, default=30, help="minutes to wait for the session to go idle")
    h.add_argument("--keep-old", action="store_true", help="leave the old session running")
    a = sub.add_parser("add")
    a.add_argument("name")
    a.add_argument("worktree")
    r = sub.add_parser("remove")
    r.add_argument("name")
    mo = sub.add_parser("model", help="model the next fresh session of an orchestrator starts on")
    mo.add_argument("name")
    mo.add_argument("model", help="a model id, or 'same' to keep whatever the old session runs on")
    mo.add_argument("--now", action="store_true",
                    help="also switch the running session with /model once it is between turns")
    mo.add_argument("--wait-idle", type=int, default=60, help="minutes to wait for the session to go idle")
    ho = sub.add_parser("hold", help="keep the monitor from handing a session off for a while")
    ho.add_argument("name")
    ho.add_argument("minutes", type=int, help="0 lifts the hold")
    args = ap.parse_args()

    cfg, state = load_config(), load_json(STATE, {})
    if args.cmd == "status":
        return cmd_status(cfg, state)
    if args.cmd == "check":
        return 0 if due_list(cfg, state) else 1
    if args.cmd == "precheck":
        return cmd_precheck(cfg, state)
    if args.cmd == "add":
        cfg["orchestrators"] = [o for o in cfg["orchestrators"] if o["name"] != args.name]
        cfg["orchestrators"].append({"name": args.name, "worktree": args.worktree.replace("id:", "", 1)})
        save_json(CONFIG, cfg)
        return cmd_status(cfg, state)
    if args.cmd == "remove":
        cfg["orchestrators"] = [o for o in cfg["orchestrators"] if o["name"] != args.name]
        save_json(CONFIG, cfg)
        return 0
    if args.cmd == "model":
        hit = [o for o in cfg["orchestrators"] if o["name"] == args.name]
        if not hit:
            print(f"Unknown orchestrator: {args.name}")
            return 2
        if args.model == "same":
            hit[0].pop("model", None)
        else:
            hit[0]["model"] = args.model
        save_json(CONFIG, cfg)
        if args.now and args.model != "same":
            try:
                r = resolve(hit[0], state)
                say(f"{args.name}: waiting for the session to be between turns")
                wait_idle(r["pid"], args.wait_idle, args.name)
                send_keys(r["handle"], "/model " + args.model)
                time.sleep(1.5)
                orca("terminal", "send", "--terminal", r["handle"], "--enter")
                time.sleep(4)
                # With a warm cache Claude asks "Switch model?"; "Yes" is preselected.
                if "Switch model?" in screen(r["handle"]):
                    orca("terminal", "send", "--terminal", r["handle"], "--enter")
                    time.sleep(4)
                ok = "Set model to" in screen(r["handle"])
                say(f"{args.name}: " + ("running session switched to " + args.model if ok
                                        else "sent /model, but the screen does not confirm it; read the terminal"))
                log_event(event="model_switch", name=args.name, model=args.model, confirmed=ok)
                return 0 if ok else 2
            except HandoffError as e:
                say(f"FAILED {e}")
                return 2
        return cmd_status(cfg, state)
    if args.cmd == "hold":
        # Only the monitor honours a hold; a manual `handoff` still runs.
        if args.name not in {o["name"] for o in cfg["orchestrators"]}:
            print(f"Unknown orchestrator: {args.name}")
            return 2
        entry = dict(state.get(args.name) or {})
        if args.minutes > 0:
            entry["hold_until"] = time.time() + args.minutes * 60
        else:
            entry.pop("hold_until", None)
        state[args.name] = entry
        save_json(STATE, state)
        log_event(event="hold", name=args.name, minutes=args.minutes)
        return cmd_status(cfg, state)

    if args.cmd == "auto":
        targets, wait = due_list(cfg, state), 2
        if not targets:
            print("Nothing is due.")
            return 0
        if args.detach:
            out_path = start_detached(targets)
            print(f"Started handoff for: {', '.join(o['name'] for o in targets)}. "
                  f"Progress: {out_path}. Results: {LOG}")
            return 0
    else:
        wait = args.wait_idle
        targets = cfg["orchestrators"] if args.all else [o for o in cfg["orchestrators"] if o["name"] in args.names]
        missing = set(args.names) - {o["name"] for o in targets}
        if missing or not targets:
            print(f"Unknown or missing orchestrator name: {', '.join(missing) or '(none given)'}. "
                  f"Registered: {', '.join(o['name'] for o in cfg['orchestrators'])}")
            return 2
    failed = 0
    for o in targets:
        try:
            res = handoff(o, cfg, state, wait_idle_min=wait,
                          session_id=getattr(args, "session", None),
                          keep_old=getattr(args, "keep_old", False))
            print(json.dumps(res))
            notify(f"{o['name']}: fresh session started (was {res['old_tokens'] // 1000}k tokens)")
        except HandoffError as e:
            failed += 1
            say(f"FAILED {e}")
            log_event(event="handoff_failed", name=o["name"], error=str(e))
            notify(f"{o['name']}: handoff failed, see log")
    return 2 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
