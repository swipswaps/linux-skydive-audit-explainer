"""Runs commands via subprocess.Popen and emits verbatim telemetry on stalls >2s.
Never uses subprocess.run."""

from pathlib import Path
import subprocess
import sys
import threading
import time


def run_monitored(cmd: list[str], cwd: Path, stall_sec: float = 2.0) -> int:
    proc = subprocess.Popen(
        cmd,
        cwd=str(cwd),
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        text=True,
        bufsize=1,
    )
    last_ts = time.monotonic()
    start_ts = time.monotonic()
    last_line = "<no output yet>"
    lock = threading.Lock()
    stop_flag = threading.Event()

    def reader() -> None:
        nonlocal last_ts, last_line
        if proc.stdout is None:
            return
        for line in proc.stdout:
            sys.stdout.write(line)
            sys.stdout.flush()
            with lock:
                last_ts = time.monotonic()
                clean = line.rstrip("\r\n")
                if clean:
                    last_line = clean

    def watcher() -> None:
        while not stop_flag.is_set() and proc.poll() is None:
            time.sleep(stall_sec)
            if stop_flag.is_set() or proc.poll() is not None:
                break
            now = time.monotonic()
            with lock:
                idle = now - last_ts
                total = now - start_ts
                line_snap = last_line
            if idle >= stall_sec:
                sys.stderr.write(
                    f"[STALL >2s] cmd={' '.join(cmd)} pid={proc.pid} "
                    f"total={total:.1f}s idle={idle:.1f}s last_line={line_snap}\n"
                )
                sys.stderr.flush()

    t_r = threading.Thread(target=reader, daemon=True)
    t_w = threading.Thread(target=watcher, daemon=True)
    t_r.start()
    t_w.start()

    rc = proc.wait()
    stop_flag.set()
    t_r.join(timeout=2.0)
    t_w.join(timeout=2.0)
    return rc


def main() -> int:
    root = Path(__file__).resolve().parent.parent
    mode = sys.argv[1] if len(sys.argv) > 1 else "verify"

    if mode in ("install", "verify"):
        if not (root / "node_modules").is_dir():
            rc_i = run_monitored(["npm", "install", "--no-audit", "--no-fund"], root)
            if rc_i != 0:
                sys.stderr.write(f"[ERROR] npm install failed with status {rc_i}\n")
                return 3

    if mode in ("build", "verify"):
        rc_b = run_monitored(["npm", "run", "build"], root)
        if rc_b != 0:
            sys.stderr.write(f"[ERROR] npm run build failed with status {rc_b}\n")
            return 3
        idx = root / "dist" / "index.html"
        assets = root / "dist" / "assets"
        if not idx.is_file() or not assets.is_dir():
            sys.stderr.write("[ERROR] Missing dist/index.html or dist/assets/\n")
            return 3
        js_files = list(assets.glob("*.js"))
        if not js_files:
            sys.stderr.write("[ERROR] Missing compiled JS bundle in dist/assets/\n")
            return 3
        sys.stdout.write(f"[VERIFIED] Built {idx} and {assets} ({len(js_files)} JS bundle(s))\n")
        return 0

    if mode == "preview":
        port = sys.argv[2] if len(sys.argv) > 2 else "4173"
        rc_p = run_monitored(["npm", "run", "preview", "--", "--port", port, "--host", "127.0.0.1"], root)
        if rc_p != 0:
            sys.stderr.write(f"[ERROR] npm run preview exited with status {rc_p}\n")
            return 3
        return 0

    sys.stderr.write(f"[ERROR] Unknown mode: {mode}\n")
    return 2


if __name__ == "__main__":
    raise SystemExit(main())
