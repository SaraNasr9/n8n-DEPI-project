# Clinic Booking & Patient Follow-up System

DEPI graduation project. A clinic website with an AI chat assistant. n8n automations handle booking, Google Calendar sync, e-mail confirmations, 24 h / 2 h reminders, confirmation requests, post-visit feedback and a weekly manager summary.

**Architecture:** `Website → n8n Webhooks → PostgreSQL`. There is no separate backend.

## Folders
| Folder | Contents |
|---|---|
| `01_Docs/` | `01_Project_Overview.md` · `02_n8n_Workflow_Design.md` (every workflow, node by node, with diagrams) · `03_Frontend_and_Webhook_Integration.md` · `diagrams/` (Mermaid source + SVG) |
| `02_Database/` | SQL files `00`–`05`: roles/databases, schema, business functions, permissions, demo data, tests |
| `03_n8n_Workflows/` | 22 importable workflow JSON files + `credentials/credentials.template.json` + `README.md` (import order & configuration) |
| `04_Frontend/` | Website (HTML/CSS/JS) + `dev-server.js` for local use |
| `05_Testing/` | `Testing_Guide.md`, `Test_Cases.xlsx`, test scripts, last results, screenshots |
| `06_Deployment/` | `docker-compose.yml`, `Caddyfile`, `db-init.sh`, `.env.example`, `Implementation_and_Deployment_Guide.md` |

## Quick start (local)
```bash
cd 06_Deployment && cp .env.example .env    # fill in passwords
docker compose up -d
# open http://localhost:5678 -> create owner -> import credentials & workflows (03_n8n_Workflows/README.md)
# open http://localhost:8080
```
Full steps: `06_Deployment/Implementation_and_Deployment_Guide.md`.

## Verification status
| Part | Status |
|---|---|
| SQL (schema, functions, permissions, seed) | ✅ Executed: database tests passed, race test = 1 booking / 9 rejected |
| 22 n8n workflows | ✅ Imported into n8n 2.49.8, published, executed via webhooks: **59/59** API tests passed |
| Website | ✅ **12/12** headless-Chrome tests passed |
| SMTP e-mail | ✅ local mail catcher · ⏳ real provider not yet tested |
| Google Calendar | ✅ retry / dead-letter path · ⏳ success path needs your OAuth credential |
| AI chat | ✅ wiring tested with a scripted LLM · ⏳ real model answers to be tested (TC-LLM-*) |
| Docker Compose / Caddy / VPS | ⏳ written, not executed here (`db-init.sh` tested on a fresh PostgreSQL) |

## Demo accounts (change before sharing)
- Staff: `staff@clinic.local` / `STAFF_PASSWORD` from `.env`
- Patient: `patient@clinic.local` / `PatientDemo#2026`

All clinic data is fictional.
