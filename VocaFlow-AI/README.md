# 🎙️ VocaFlow AI — Production Multi-Tenant AI Receptionist SaaS

> **Never Miss a Customer Call Again.** 24/7 Intelligent AI Voice Receptionist Platform for appointment-based small and medium businesses (Clinics, Med Spas, Dental Offices, Salons, Law Firms, Real Estate, Home Services).

---

## 🌟 Executive Summary

**VocaFlow AI** is a multi-tenant voice AI platform that gives every business a dedicated, human-like voice receptionist capable of:
- 📞 **Answering inbound calls in 1 ring 24/7** with zero wait time.
- 🗓️ **Real-time calendar appointment booking, rescheduling & cancellations** (2-way sync with Google Calendar & Outlook).
- 💬 **Business-specific FAQ answering** powered by dynamic RAG semantic knowledge base search.
- 🎯 **Capturing high-intent customer leads** directly into an automated CRM pipeline.
- 🚨 **Emergency and crisis detection** with immediate live call transfer to on-call doctors or managers.
- 📱 **Automated SMS dispatching** (Instant confirmation, 24h reminders, 2h reminders).
- 📊 **Financial ROI & Revenue Attribution Analytics** showing exact recovered revenue from saved calls.

---

## 🏢 13 Built-In Industry Presets
1. **Dental Clinics** (Tooth pain emergency triage, cleaning bookings, insurance PPO handling)
2. **Medical Clinics** (Sick visit intake, annual physicals, prescription refill policies)
3. **Med Spas & Aesthetics** (Botox, fillers, RF microneedling, consultation deposits)
4. **Hair Salons** (Balayage, styling appointments, cancellation policy guardrails)
5. **Barbershops** (Fades, beard sculpts, walk-in vs appointment scheduling)
6. **Law Firms** (Personal injury case intake, corporate contract reviews, attorney-client privilege)
7. **Real Estate Agencies** (Property tour bookings, home seller valuations, buyer roadmaps)
8. **HVAC Services** (Emergency AC/furnace diagnostic dispatch, seasonal tune-ups)
9. **Plumbing Services** (Leak detection, hydro-jetting, water heater repairs)
10. **Roofing Companies** (Free drone roof inspections, hail storm insurance claims)
11. **Cleaning Services** (Deep cleanings, move-in/move-out turnover bookings)
12. **Auto Repair Shops** (Check engine diagnostics, brake replacements, oil service)
13. **Veterinary Hospitals** (Pet wellness exams, core vaccinations, emergency referrals)

---

## 🏗️ Technical Architecture & Key Modules

| Module | File | Description |
| :--- | :--- | :--- |
| **FastAPI Backend** | `server.py` | Multi-tenant REST APIs, voice streaming, telephony webhooks, and billing endpoints. |
| **Conversational Brain & TTS** | `ai_engine.py` | Dynamic system prompt generator, intent classifier, RAG knowledge retrieval, and Edge-TTS voice synthesizer. |
| **Data Models** | `models.py` | Pydantic v2 data schemas matching production PostgreSQL tables. |
| **Multi-Tenant Store** | `database.py` | In-memory relational store seeded with 13 realistic industry businesses, call transcripts, and CRM leads. |
| **Calendar Engine** | `calendar_engine.py` | Real-time availability checking, slot conflict prevention, and schedule management. |
| **Telephony Gateway** | `telephony.py` | Twilio TwiML compliant incoming call handler, speech gathering, and call transfer. |
| **SMS Notification Engine** | `sms_engine.py` | Automated booking confirmations, 24h/2h reminders, and manual broadcast composer. |
| **Single Page Application** | `public/index.html` | High-performance SPA with Landing Page, Onboarding, Dashboard, and Super Admin. |
| **Design System** | `public/style.css` | Glassmorphic, dark-mode SaaS UI with audio waveforms, Kanban pipeline, and responsive tables. |
| **Client Controller** | `public/app.js` | Full application state manager, Web Audio & Web Speech API integration, and Chart.js dashboards. |
| **Database Schema** | `schema.sql` | Production PostgreSQL schema with pgvector HNSW indexing and tenant isolation. |

---

## 🚀 Quick Start & Local Run

### 1. Requirements
- Python 3.10+
- Modern Web Browser (Chrome, Edge, Firefox, Safari)

### 2. Start the Server
```bash
python server.py
```
Or run `start_app.bat`.

### 3. Open the Application
Navigate to:
```
http://127.0.0.1:8000/
```

---

## 💻 SaaS User Roles

### 👑 Super Admin (`/admin`)
- Monitor total platform MRR, total minutes processed, and system health.
- Create, inspect, suspend, or upgrade tenant business accounts.
- 1-click impersonation login to assist any business owner.

### 💼 Business Owner (`/dashboard`)
- 12-Step Guided Onboarding Wizard.
- Customize AI Receptionist name, tone (Professional, Friendly, Warm, Casual, Luxury, Medical), and voice.
- Manage live calls, turn-by-turn spoken transcripts, and audio recordings.
- Manage Appointments & 2-way Google/Outlook Calendar sync.
- Track leads in the visual Kanban CRM pipeline.
- Upload FAQs, service menus, and policy documents to the RAG knowledge base.
- View financial ROI analytics (Recovered Revenue, Missed Calls Saved, Conversion Rate).
- Upgrade subscription plan (Starter $49, Growth $149, Pro $299).

### 👥 Staff View
- Inspect assigned appointments, upcoming client visits, and customer contact info.

---

## 🔒 Security & Guardrails
- **Zero Hallucination Policy**: AI is constrained to verified business hours, active catalog pricing, and ingested knowledge chunks.
- **Tenant Isolation**: Every query and mutation is strictly scoped to `business_id`.
- **Emergency Escalation**: Immediate transfer to live staff when critical keywords are detected.
- **Privacy First**: Sensitive caller credentials and payment data are never exposed in prompt contexts.
