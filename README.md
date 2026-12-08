# OnboardX - Digital eKYC Onboarding for Installment Financing

[![pages build and deployment](https://github.com/ahmdelsayed/onboardx/actions/workflows/pages/pages-build-deployment/badge.svg)](https://github.com/ahmdelsayed/onboardx/actions/workflows/pages/pages-build-deployment)
[![HTML5](https://img.shields.io/badge/HTML5-E34F26?logo=html5&logoColor=white)](https://ahmdelsayed.github.io/onboardx/)
[![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=black)](https://ahmdelsayed.github.io/onboardx/)
[![n8n](https://img.shields.io/badge/n8n_workflow-EA4B71?logo=n8n&logoColor=white)](workflow/onboardx-workflow.json)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?logo=postgresql&logoColor=white)](workflow/architecture.svg)

**Opening an installment account should take seconds, not a trip to a branch.** OnboardX turns eKYC into one digital journey: the customer snaps their national ID and a selfie, the pipeline reads, validates and screens everything in about 25 seconds, a human reviewer makes the call, and the customer signs a generated contract on the spot. Automation does the legwork. The decision stays human.

[![Live site](https://img.shields.io/badge/Live_Site-Open_OnboardX-2ea44f?style=for-the-badge&logo=githubpages&logoColor=white)](https://ahmdelsayed.github.io/onboardx/)
[![Sanitized workflow export](https://img.shields.io/badge/Workflow_JSON-Sanitized_Export-EA4B71?style=for-the-badge&logo=n8n&logoColor=white)](workflow/onboardx-workflow.json)
[![Documentation](https://img.shields.io/badge/Documentation-PDF-d32f2f?style=for-the-badge&logo=adobeacrobatreader&logoColor=white)](OnboardX-Documentation.pdf)

Add `?demo=1` to any page to explore with clearly-marked sample data, no backend needed.

![A quick tour of the live site](screenshots/site-tour.gif)

---

## 🧭 How it works

| Layer | What it is |
|---|---|
| **Front end** (this repo, `docs/`) | A static site on GitHub Pages, served straight from this repo. Arabic and English, three roles (customer, employee, manager), plain HTML/CSS/JS - no framework, no build step. |
| **Backend** ([n8n Cloud](https://medo5555.app.n8n.cloud)) | One workflow, "OnboardX - Complete System (all-in-one)": 323 nodes and 53 sticky notes, exposed as webhooks (`/webhook/ox-*`) that serve as the site's entire API. |
| **Data** | Neon Postgres is the system of record: applications, event log, staff accounts, sessions. Google Sheets and Drive carry the manager-facing copies, kept in sync from it. |

One journey, end to end: the customer captures their ID (front and back) and a selfie, then picks an installment plan. OCR reads the card (OCR.space, Arabic), an AI model extracts the fields (Groq, gpt-oss-120b), and the workflow runs national-ID validation, a duplicate check, a face match (Face++), sanctions screening against a fictional test-sample list (no official sync) and a confidence score. **A human reviewer then decides** - the system never auto-approves - and the customer signs the contract right on the site.

## 🏗️ System architecture

![Architecture: static site on GitHub Pages, one n8n workflow, managed services around it](workflow/architecture.svg)

Every site action that needs data is one HTTPS call to an `ox-*` webhook. The workflow is the whole backend: it reads the ID card, stores the application, drives the review desk, answers the support assistant and sends the emails. There is no other server to run.

## ⚙️ The workflow (n8n)

The whole system on one canvas - 323 nodes:

![Full workflow canvas, 323 nodes](screenshots/canvas-full.png)

The intake pipeline up close: the webhook receives the application, the ID photos go to OCR, the AI model pulls clean fields out of the OCR text, duplicates are checked, and the application lands in Postgres and in the manager's sheet:

![Intake pipeline on the canvas: webhook, OCR, field extraction, duplicate check, save](screenshots/canvas-intake.png)

## ⏱️ The application journey, measured

![Pipeline timing, one measured run](workflow/pipeline-timing.svg)

Every number in that diagram comes from **one real measured run** (Nov 30): 24.9 seconds from document upload to a ready contract. The design target for the full automated path is under 30 seconds.

## 🖼️ A look around

| Role sign-in | Customer catalog and application |
|---|---|
| ![Sign-in page](screenshots/site-login.png) | ![Customer catalog and application](screenshots/site-app.png) |

| Staff review desk |
|---|
| ![Review desk with a demo case](screenshots/site-review.png) |

![OnboardX project overview: the problem, the four-step flow, the architecture, the stack and the delivery timeline](screenshots/overview-infographic.png)

*The one-page summary prepared for DEPI: the problem, the four-step flow, the architecture and stack, the delivery timeline and what comes next.*

## 🔌 APIs and services, in detail

Each service below says **what it is**, **which step uses it**, **what goes in** and **what comes out**.

### OCR.space - reading the ID card
- **What it is:** a hosted OCR (optical character recognition) API with Arabic support.
- **Which step:** step 2 of intake, "Read the ID card", right after the customer uploads their photos.
- **Goes in:** the ID photos (front and back).
- **Comes out:** the raw text on the card: name lines, the 14-digit national number, address and birth-date fields. Noisy, unformatted text that the next step cleans up.

### Groq (gpt-oss-120b) - understanding text and talking to visitors
- **What it is:** a fast hosted large-language-model API running the open gpt-oss-120b model.
- **Which steps:** (a) step 2.4 of intake, turning noisy OCR text into clean, structured ID fields; (b) the on-site support assistant, where it classifies the visitor's question, masks personal data and drafts the reply through specialist agents.
- **Goes in:** for intake, the raw OCR text plus a strict extraction prompt. For the assistant, the visitor's message after PII masking and a prompt-injection guard.
- **Comes out:** structured ID fields (full name, national number, birth date, address) ready for validation, or a scoped, safe assistant answer - or a ticket for a human.

### Face++ Compare - selfie vs ID portrait
- **What it is:** a face-comparison API that scores how similar two faces are.
- **Which step:** the face-check step of intake, comparing the customer's selfie against the portrait printed on the ID.
- **Goes in:** two images, the selfie and the ID portrait.
- **Comes out:** a confidence score, stored as face_similarity. Below 0.5 the case is FLAGGED, below 0.7 BORDERLINE, otherwise VERIFIED. Borderline and unavailable cases always go to a human; nothing is auto-rejected.
- **Status, honestly:** connected and live. The measured run shows the compare step taking about 2.4 seconds. If the service were ever unreachable, the workflow would report UNAVAILABLE and send the case to human review; nothing is faked. Liveness and document authenticity are not covered by this API and are reported as "not checked", never as passed.

### Neon Postgres - the system of record
- **What it is:** a serverless Postgres database.
- **Which steps:** nearly all of them. Intake saves the application; the duplicate check queries past applications by national ID; login issues and validates staff sessions; the review desk reads and updates cases; every decision lands in an event log.
- **Goes in:** SQL queries from the workflow nodes.
- **Comes out:** rows: applications, sessions, staff accounts and the audit log the whole system trusts.

### Google Sheets - the manager's review queue
- **What it is:** the Google Sheets API (OAuth2), writing to a color-coded sheet the manager actually opens.
- **Which step:** after an application is saved, and again whenever its status changes.
- **Goes in:** the case row: name, national number, score, status, links.
- **Comes out:** a live, colored queue the manager works from without ever touching the database.

### Google Drive - the per-case file archive
- **What it is:** the Google Drive API (OAuth2).
- **Which step:** after intake, and when a case is reviewed.
- **Goes in:** the ID photos, the selfie and the generated documents for the case.
- **Comes out:** a per-case folder of evidence, linked from the review desk so the reviewer sees the originals.

### SMTP - email notifications
- **What it is:** plain email sending through a configured SMTP account.
- **Which steps:** the final decision, and compliance holds. Node 8.3 emails the applicant once a decision exists: approved (with the contract-signing link and plan details), under review (with a tracking link and a one-business-day promise), or rejected. Node 8.5 emails the merchant, but only when a merchant address was provided. On a compliance hold, node 7.8 emails the human officer Approve/Reject links, and the click resumes the run.
- **Goes in:** the applicant's (and merchant's) address plus a message written from the decision itself. Every message ends with a visible "[AI] automated message" disclosure line.
- **Comes out:** the decision email in the applicant's inbox, with every send logged to the event log as sent, failed or no address.

## 🛠️ Languages and tech

![HTML5](https://img.shields.io/badge/HTML5-E34F26?logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=black)
![n8n](https://img.shields.io/badge/n8n-EA4B71?logo=n8n&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?logo=postgresql&logoColor=white)
![GitHub Pages](https://img.shields.io/badge/GitHub_Pages-222222?logo=githubpages&logoColor=white)

The whole front end is plain HTML/CSS/JS with no framework. The backend is one n8n workflow with JavaScript Code nodes and SQL for every database operation, hosted on n8n Cloud; the site is served by GitHub Pages.

## 📁 Repository layout

```
docs/         the live site (GitHub Pages serves this folder)
workflow/     the n8n workflow export (sanitized) + diagrams
screenshots/  images used in this README
```

## 👥 Team

OnboardX was designed and built as a graduation project by a five-person team:

- Ahmed ELsayed Ali Abdelaal
- Shenouda Romany Zekry Bekhit
- Malak Khaled Selim Abdelhamid
- Basmala Talal Ahmed Mohamed
- Maryam Hany Desouky Ahmed
