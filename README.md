# OnboardX - Digital eKYC Onboarding for Installment Financing

**The idea, in one line:** turn opening an installment account from paper and queues into a digital journey that takes seconds, while the **final decision always stays with a human**. The customer uploads their national ID and a selfie from their phone, the system reads and checks everything automatically, a human reviewer approves or rejects, and only then does the customer e-sign a generated contract.

**Live site:** https://ahmdelsayed.github.io/onboardx/
(Add `?demo=1` to any page to explore with clearly-marked sample data, no backend needed.)

![OnboardX landing page](screenshots/site-landing.png)

---

## How it works

| Layer | What it is |
|---|---|
| **Front end** (this repo, `docs/`) | Static site on GitHub Pages. Arabic/English, three roles: customer, employee, manager. Plain HTML/CSS/JS, no framework, no build step. |
| **Backend** ([n8n Cloud](https://medo5555.app.n8n.cloud)) | One workflow, "OnboardX - Complete System (all-in-one)" - 323 nodes + 53 sticky notes - exposed as webhooks (`/webhook/ox-*`) that act as the site's entire API. |
| **Data** | Neon Postgres is the system of record (applications, event log, staff accounts, sessions). Google Sheets and Drive are manager-facing copies updated from it. |

The application journey: the customer captures their ID (front/back) and a selfie and picks an installment plan. OCR reads the card (OCR.space, Arabic), an AI model extracts the fields (Groq, gpt-oss-120b), and the workflow runs national-ID validation, a duplicate check, a face match (Face++), sanctions screening (UN + Egyptian list), and a confidence score. **A human reviewer then makes the decision** (the system never auto-approves), and the customer signs the contract on the site.

## System architecture

![Architecture: static site on GitHub Pages, one n8n workflow, managed services around it](workflow/architecture.svg)

Every click on the site that needs data becomes one HTTPS call to an `ox-*` webhook on the n8n workflow. The workflow is the whole backend: it reads the ID card, stores the application, drives the review desk, answers the support assistant, and sends emails. There is no other server.

## The workflow (n8n)

The full map, 323 nodes in one canvas:

![Full workflow canvas, 323 nodes](screenshots/canvas-full.png)

Close-up of the intake pipeline: the webhook receives the application, the ID photos go to OCR, the AI model pulls clean fields out of the OCR text, the record is checked for duplicates, and the application is saved to Postgres and mirrored to the manager's sheet:

![Intake pipeline on the canvas: webhook, OCR, field extraction, duplicate check, save](screenshots/canvas-intake.png)

Importable, sanitized copy of the full workflow (no secrets): [workflow/onboardx-workflow.json](workflow/onboardx-workflow.json)

## Application journey, measured

![Pipeline timing, one measured run](workflow/pipeline-timing.svg)

Timings in the diagram are from **one real measured run** (Nov 30): 24.9 seconds from document upload to a ready contract. The design target for the full automated path is under 30 seconds.

## More of the site

| Role sign-in | Customer catalog and application |
|---|---|
| ![Sign-in page](screenshots/site-login.png) | ![Customer catalog and application](screenshots/site-app.png) |

| Staff review desk |
|---|
| ![Review desk with a demo case](screenshots/site-review.png) |

## APIs and services, in detail

Each service below says **what it is**, **which step uses it**, **what goes in**, and **what comes out**.

### OCR.space - reading the ID card
- **What it is:** a hosted OCR (optical character recognition) API with Arabic support.
- **Which step:** step 2 of the intake pipeline, "Read the ID card", right after the customer uploads photos.
- **Goes in:** the ID photos (front and back) as uploaded by the customer.
- **Comes out:** raw text found on the card: name lines, the 14-digit national number, address, birth date fields. Noisy, unformatted text that the next step cleans.

### Groq (gpt-oss-120b) - understanding the text and talking to visitors
- **What it is:** a fast hosted large-language-model API running the open gpt-oss-120b model.
- **Which steps:** (a) step 2.4 of intake, "AI Model for the ID fields", where it turns the noisy OCR text into clean, structured fields; (b) the on-site support assistant, where it classifies the visitor's question, masks personal data, and drafts the reply through specialist agents.
- **Goes in:** for intake, the raw OCR text plus a strict extraction prompt. For the assistant, the visitor's message after PII masking and a prompt-injection guard.
- **Comes out:** for intake, structured ID fields (full name, national number, birth date, address) ready for validation. For the assistant, a scoped, safe answer or a ticket for a human.

### Face++ Compare - selfie vs ID portrait
- **What it is:** a face-comparison API that scores how similar two faces are.
- **Which step:** the face-check step of intake, comparing the customer's selfie against the portrait printed on the ID.
- **Goes in:** two images, the selfie and the ID portrait.
- **Comes out:** a confidence score, stored as face_similarity. Below 0.5 the case is FLAGGED, below 0.7 BORDERLINE, otherwise VERIFIED. Borderline and unavailable cases always go to a human; nothing is auto-rejected.
- **Status, honestly:** connected and live. The measured run shows the compare step taking about 2.4 seconds. If the service were ever unreachable, the workflow would report UNAVAILABLE and send the case to human review; nothing is faked. Liveness and document authenticity are not covered by this API and are reported as "not checked", never as passed.

### Neon Postgres - the system of record
- **What it is:** a serverless Postgres database.
- **Which steps:** nearly all of them. Intake saves the application; the duplicate check queries past applications by national ID; login issues and validates staff sessions here; the review desk reads and updates cases; every decision is written to an event log.
- **Goes in:** SQL queries from the workflow nodes.
- **Comes out:** rows: applications, sessions, staff accounts, and the audit log the whole system trusts.

### Google Sheets - the manager's review queue
- **What it is:** the Google Sheets API (OAuth2), writing to a color-coded sheet the manager actually opens.
- **Which step:** after an application is saved, and again whenever its status changes.
- **Goes in:** the case row: name, national number, score, status, links.
- **Comes out:** a live, colored queue the manager works from without touching the database.

### Google Drive - the per-case file archive
- **What it is:** the Google Drive API (OAuth2).
- **Which step:** after intake, and when a case is reviewed.
- **Goes in:** the ID photos, the selfie, and generated documents for the case.
- **Comes out:** a per-case folder of files, linked from the review desk so the reviewer sees the original evidence.

### SMTP - email notifications
- **What it is:** plain email sending.
- **Which step:** status changes the customer should hear about (received, approved, rejected, contract ready).
- **Goes in:** the customer's email address and a templated message.
- **Comes out:** an email in the customer's inbox.

## Languages and tech

- **HTML / CSS / JavaScript** - the whole front end, no framework
- **n8n** - the workflow (JSON) with **JavaScript** Code nodes
- **SQL (PostgreSQL)** - all database operations
- **GitHub Pages** - front-end hosting

## Repository layout

```
docs/         the live site (GitHub Pages serves this folder)
workflow/     the n8n workflow export (sanitized) + diagrams
screenshots/  images used in this README
```

## Team

OnboardX was designed and built as a graduation project by a five-person team:

1. Ahmed ELsayed Ali Abdelaal
2. Shenouda Romany Zekry Bekhit
3. Malak Khaled Selim Abdelhamid
4. Basmala Talal Ahmed Mohamed
5. Maryam Hany Desouky Ahmed
