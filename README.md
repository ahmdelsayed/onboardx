# OnboardX - Digital eKYC Onboarding for Installment Financing

**The idea, in one line:** turn opening an installment account from paper and queues into a digital journey that takes seconds - while the **final decision always stays with a human**. The customer uploads their national ID and a selfie from their phone, the system verifies everything automatically, a human reviewer approves or rejects, and only then does the customer e-sign a generated contract.

**Live site:** https://ahmdelsayed.github.io/onboardx/
(Add `?demo=1` to any page to explore with clearly-marked sample data, no backend needed.)

![Landing page, dark mode](screenshots/site-landing-dark.png)

---

## How it works

| Layer | What it is |
|---|---|
| **Front end** (this repo, `docs/`) | Static site on GitHub Pages. Arabic/English, light/dark, three roles: customer, employee, manager. Plain HTML/CSS/JS, no framework. |
| **Backend** ([n8n Cloud](https://medo5555.app.n8n.cloud)) | One workflow, "OnboardX - Complete System (all-in-one)" - 323 nodes + 53 sticky notes - exposed as webhooks (`/webhook/ox-*`) that act as the site's entire API. |
| **Data** | Neon Postgres is the system of record (applications, event log, staff accounts, sessions). Google Sheets and Drive are manager-facing copies updated from it. |

The application journey: the customer captures their ID (front/back) and a selfie and picks an installment plan → OCR reads the card (OCR.space, Arabic) and AI extracts the fields (Groq, gpt-oss-120b) → national-ID validation, duplicate check, face match (Face++), sanctions screening (UN + Egyptian list), and a confidence score → **a human reviewer makes the decision** (never auto-approved) → the customer signs the contract on the site.

## The workflow (n8n, dark canvas)

![Full workflow canvas, 323 nodes, dark theme](screenshots/canvas-full.png)

Close-up - the AI support-assistant cluster (scope classifier, PII mask + prompt-injection guard, three specialist agents, reply parser, ticket state):

![AI assistant cluster, dark theme](screenshots/canvas-assistant.png)

Importable, sanitized copy of the full workflow (no secrets): [workflow/onboardx-workflow.json](workflow/onboardx-workflow.json)

## Application journey, measured

![Pipeline timing, one measured run](workflow/pipeline-timing.svg)

Timings in the diagram are from **one real measured run** (Nov 30): 24.9 seconds from document upload to a ready contract. The design target for the full automated path is under 30 seconds.

## More of the site (dark mode)

| Role sign-in | Customer catalog and application |
|---|---|
| ![Sign-in, dark mode](screenshots/site-login-dark.png) | ![Customer application, dark mode](screenshots/site-app-dark.png) |

## APIs and services

| Service | Used for |
|---|---|
| **OCR.space** | Reading the Egyptian national ID card (both sides), Arabic |
| **Groq** (gpt-oss-120b) | Smart field extraction, the chat assistant, the support-agent router |
| **Face++ Compare** | Selfie vs ID-portrait similarity |
| **Neon Postgres** | System of record |
| **Google Sheets + Drive (OAuth2)** | Colored manager sheet + per-case file archive |
| **SMTP** | Email notifications |

## Languages and tech

- **HTML / CSS / JavaScript** - the whole front end, no framework
- **n8n** - the workflow (JSON) with **JavaScript** Code nodes
- **SQL (PostgreSQL)** - all database operations
- **GitHub Pages** - front-end hosting

## Roles

- **Customer:** product catalog, installment calculator, ID + selfie capture, application tracking, contract signing.
- **Employee:** review desk - approve/reject with a reason, print the contract.
- **Manager:** everything the employee has, plus analytics, system status, architecture, security, and API docs pages.

## Security and privacy

- **No auto-approval, ever:** every case goes to the review desk with a system recommendation only.
- Real staff sign-in (username + hashed password + server-side session).
- PII masking on public pages and logs; full national ID only where the business needs it (contract, manager sheet).
- Prompt-injection protection and scope guardrails in the AI assistant.
- Duplicate national-ID blocking and sanctions screening.

## Repository layout

```
├── docs/           ← the entire website (GitHub Pages source)
│   ├── index.html       landing / presentation
│   ├── login.html       sign-in and role picker
│   ├── app.html         customer: catalog and application
│   ├── track.html / status.html / contract.html
│   ├── review.html / review-case.html / cases.html   review desk
│   ├── showroom.html / analytics.html                manager dashboards
│   ├── tour.html / architecture.html / security.html / docs.html
│   └── assets/
├── workflow/
│   ├── onboardx-workflow.json   importable, sanitized workflow export
│   └── pipeline-timing.svg      measured journey timings
├── screenshots/      ← live captures used in this README
└── README.md
```

---

Built as a DEPI graduation project (automation track), Egypt, 2026.
