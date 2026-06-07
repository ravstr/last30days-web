---
name: last30days-skill engine setup
description: The last30days Python engine is vendored into the api-server; no pip install needed
---

The `mvanhorn/last30days-skill` repo has zero runtime Python dependencies (only dev deps for pytest). Clone it once into `artifacts/api-server/vendor/last30days-skill/`.

- Main script: `skills/last30days/scripts/last30days.py`
- Free sources (no API keys): reddit, hackernews, polymarket, github
- Invocation: `python3 last30days.py --emit=md --search=reddit,hackernews,polymarket,github --quick <topic>`
- Python 3.12 is available via `python3` (installed via installProgrammingLanguage)
- Spawn with `cwd: SKILL_DIR` and `PYTHONPATH: SKILL_DIR` to resolve internal lib imports

**Why:** The engine needs no external services to run a basic quick scan on the four free sources.

**How to apply:** The vendor clone is at `artifacts/api-server/vendor/last30days-skill/`. Re-clone if missing.
