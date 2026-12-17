how we got here
Built a single-shot generator for linux-skydive-audit-explainer, a Three.js, D3.js, and Material UI explainer comparing open-source Skydive alternatives and their Linux component substitutes with >2s stall telemetry and GitHub Pages automation.

where we are
Includes a React + Vite + Three.js + D3.js + @mui/material application, a subprocess.Popen build/preview runner in scripts/telemetry_runner.py, a GitHub Actions Pages workflow, and gh / gh api provisioning and status monitoring.

how to use
1. Run: bash ship_linux_skydive_explainer.sh [--public|--private] [--local-only] [--no-open]
2. Local install + build check: python3 scripts/telemetry_runner.py verify
3. Local preview server: python3 scripts/telemetry_runner.py preview 4173
