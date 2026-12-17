how we got here
Built an idempotent single-shot generator for linux-skydive-audit-explainer, a Three.js, D3.js, and Material UI explainer auditing Skydive alternatives with per-repo Linux code snippets, macOS-to-Linux mappings, and Linux component recommendations for existing features.

where we are
Includes a React + Vite + Three.js + D3.js + @mui/material application with an explicit rubric-based audit model (no fabricated benchmark scores), a subprocess.Popen build/bundle/preview runner in scripts/telemetry_runner.py, a GitHub Actions Pages workflow, and gh / gh api provisioning, issue inspection, and HTTP status polling.

how to use
1. Run: bash ship_linux_skydive_explainer.sh [--public|--private] [--local-only] [--no-open]
2. Local install + build + bundle check: python3 scripts/telemetry_runner.py verify
3. Local preview server: python3 scripts/telemetry_runner.py preview 4173
