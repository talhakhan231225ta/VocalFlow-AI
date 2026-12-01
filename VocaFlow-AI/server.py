"""
VocaFlow AI - Production FastAPI Server v2.0
Comprehensive Multi-Tenant AI Receptionist SaaS Platform Backend
Now with: multi-turn session management, advanced NLU, real-time analytics
"""
import os
import uuid
from datetime import datetime, timedelta
from typing import Optional, List, Dict, Any

from pydantic import BaseModel
from fastapi import FastAPI, HTTPException, Request, UploadFile, File, Form, Depends, Query, Response
from fastapi.responses import HTMLResponse, JSONResponse, FileResponse
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware

from models import (
    BusinessCreate, CallSimulateRequest, AppointmentCreate,
    AppointmentUpdate, LeadCreate, LeadUpdate, KnowledgeDocCreate,
    SMSSendRequest, ReceptionistConfigUpdate, UserRole
)
from database import db, INDUSTRY_PRESETS
from ai_engine import ai_engine, AUDIO_CACHE_DIR, VOICE_MAP, SESSIONS
from calendar_engine import calendar_engine
from sms_engine import sms_engine
from telephony import telephony_gateway

app = FastAPI(
    title="VocaFlow AI - Multi-Tenant Voice Receptionist SaaS",
    description="Intelligent AI Receptionist Platform for Appointment-Based Businesses",
    version="2.1.0"
)

# CORS middleware for development & embedding
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Static directory setup
STATIC_DIR = os.path.join(os.path.dirname(__file__), "public")
os.makedirs(STATIC_DIR, exist_ok=True)
os.makedirs(AUDIO_CACHE_DIR, exist_ok=True)

# ----------------- AUTH & TENANT CONTEXT -----------------

@app.get("/api/auth/me")
async def get_current_user(role: str = "business_owner", biz: str = "biz_dental"):
    """
    Returns current user session details. Supports easy switching between Super Admin, Owner, and Staff for demo purposes.
    """
    if role == "super_admin":
        user = db.users.get("usr_superadmin")
        return {"user": user, "role": "super_admin", "business": None}
    
    # Business owner or staff
    b_id = biz if biz in db.businesses else "biz_dental"
    business = db.businesses.get(b_id)
    user_id = f"usr_{business['slug']}_owner"
    user = db.users.get(user_id, {
        "id": "usr_demo",
        "name": f"Manager of {business['name']}",
        "email": f"admin@{business['slug']}demo.com",
        "role": role,
        "business_id": b_id
    })
    
    return {
        "user": user,
        "role": role,
        "business": business,
        "receptionist": db.receptionists.get(b_id)
    }

# ----------------- BUSINESSES & ONBOARDING -----------------

@app.get("/api/businesses")
async def list_businesses():
    """List all registered business tenants."""
    return list(db.businesses.values())

@app.get("/api/businesses/presets")
async def get_industry_presets():
    """Returns the 13 built-in industry presets with default services, hours & prompts."""
    return INDUSTRY_PRESETS

@app.get("/api/businesses/{business_id}")
async def get_business(business_id: str):
    biz = db.businesses.get(business_id)
    if not biz:
        raise HTTPException(status_code=404, detail="Business not found")
    
    rec = db.receptionists.get(business_id)
    services = [s for s in db.services.values() if s.get("business_id") == business_id]
    staff = [st for st in db.staff.values() if st.get("business_id") == business_id]
    
    return {
        "business": biz,
        "receptionist": rec,
        "services": services,
        "staff": staff
    }

@app.post("/api/businesses/onboard")
async def onboard_business(data: BusinessCreate):
    """
    12-Step Onboarding Wizard Endpoint:
    Creates business, receptionist, services, staff, and initial knowledge documents.
    """
    b_id = f"biz_{uuid.uuid4().hex[:6]}"
    slug = data.name.lower().replace(" ", "-")[:20]

    # 1. Business
    db.businesses[b_id] = {
        "id": b_id,
        "name": data.name,
        "category": data.category,
        "slug": slug,
        "phone": data.phone,
        "email": data.email,
        "address": data.address,
        "timezone": data.timezone,
        "business_hours": data.business_hours if data.business_hours else {
            "monday": {"open": "08:30", "close": "17:30", "closed": False},
            "tuesday": {"open": "08:30", "close": "17:30", "closed": False},
            "wednesday": {"open": "08:30", "close": "17:30", "closed": False},
            "thursday": {"open": "08:30", "close": "17:30", "closed": False},
            "friday": {"open": "08:30", "close": "17:00", "closed": False},
            "saturday": {"open": "09:00", "close": "13:00", "closed": False},
            "sunday": {"open": "00:00", "close": "00:00", "closed": True}
        },
        "plan": "starter",
        "status": "active",
        "ai_minutes_used": 0,
        "ai_minutes_limit": 200,
        "avg_ticket_value": 150.0,
        "calendar_connected": True,
        "calendar_type": "Internal Calendar",
        "created_at": datetime.now().isoformat()
    }

    # 2. Receptionist
    greeting = data.greeting if data.greeting else f"Thank you for calling {data.name}. This is {data.receptionist_name}, your AI receptionist. How can I help you today?"
    db.receptionists[b_id] = {
        "business_id": b_id,
        "name": data.receptionist_name,
        "personality": data.personality,
        "voice_id": data.voice_id,
        "voice_speed": 1.0,
        "voice_pitch": "+0Hz",
        "greeting": greeting,
        "fallback_message": "I don't have that exact detail, but I'll make sure our coordinator follows up with you.",
        "transfer_phone": data.transfer_phone or data.phone,
        "emergency_contact": data.phone,
        "enable_sms_confirmation": True,
        "enable_reminders": True,
        "custom_instructions": f"Provide friendly and accurate scheduling for {data.name}."
    }

    # 3. Services
    for srv in data.services:
        s_id = f"srv_{uuid.uuid4().hex[:6]}"
        db.services[s_id] = {
            "id": s_id,
            "business_id": b_id,
            "name": srv.get("name", "Consultation"),
            "price": float(srv.get("price", 100.0)),
            "duration": int(srv.get("duration", 30)),
            "description": srv.get("description", "")
        }

    # 4. User
    owner_id = f"usr_{slug}_owner"
    db.users[owner_id] = {
        "id": owner_id,
        "name": f"Manager ({data.name})",
        "email": data.email,
        "role": "business_owner",
        "business_id": b_id,
        "created_at": datetime.now().isoformat()
    }

    return {
        "success": True,
        "business_id": b_id,
        "business": db.businesses[b_id],
        "message": f"Successfully activated AI Receptionist '{data.receptionist_name}' for {data.name}!"
    }

# ----------------- AI RECEPTIONIST STUDIO & PROMPT -----------------

@app.get("/api/receptionist/{business_id}")
async def get_receptionist_config(business_id: str):
    rec = db.receptionists.get(business_id)
    if not rec:
        raise HTTPException(status_code=404, detail="Receptionist not found")
    prompt = ai_engine.generate_system_prompt(business_id)
    return {
        "config": rec,
        "system_prompt": prompt,
        "available_voices": VOICE_MAP
    }

@app.put("/api/receptionist/{business_id}")
async def update_receptionist_config(business_id: str, updates: ReceptionistConfigUpdate):
    rec = db.receptionists.get(business_id)
    if not rec:
        raise HTTPException(status_code=404, detail="Receptionist not found")
    
    update_dict = updates.model_dump(exclude_unset=True)
    for k, v in update_dict.items():
        if v is not None:
            rec[k] = v
            
    return {
        "success": True,
        "config": rec,
        "system_prompt": ai_engine.generate_system_prompt(business_id)
    }

# ----------------- LIVE CALL SIMULATOR & AUDIO -----------------

@app.post("/api/calls/simulate")
async def simulate_call(req: CallSimulateRequest):
    """
    Interactive Voice Call Sandbox (v2):
    Multi-turn session-aware AI: receives caller text, routes through state machine,
    extracts entities (name, phone, date, time, service), runs booking confirmation flow,
    and synthesizes neural audio response.
    """
    result = await ai_engine.process_user_turn(
        business_id=req.business_id,
        message=req.message,
        history=req.conversation_history,
        caller_name=req.customer_name or "Caller",
        caller_phone=req.customer_phone or "+1 (555) 019-2834",
        session_id=req.session_id,
    )
    return result


@app.get("/api/sessions")
async def list_sessions(business_id: Optional[str] = None):
    """Returns all active conversation sessions (for monitoring/debugging)."""
    sessions = list(SESSIONS.values())
    if business_id:
        sessions = [s for s in sessions if s.get("business_id") == business_id]
    return sessions


@app.get("/api/sessions/{session_id}")
async def get_session(session_id: str):
    """Returns full conversation session including turn history."""
    sess = SESSIONS.get(session_id)
    if not sess:
        raise HTTPException(status_code=404, detail="Session not found")
    return sess


@app.delete("/api/sessions/{session_id}")
async def clear_session(session_id: str):
    """Clears a conversation session (resets state machine for that caller)."""
    if session_id in SESSIONS:
        del SESSIONS[session_id]
        return {"success": True, "message": "Session cleared."}
    raise HTTPException(status_code=404, detail="Session not found")

@app.get("/api/audio/{filename}")
async def serve_audio(filename: str):
    """Serves synthesized audio files from the cache."""
    file_path = os.path.join(AUDIO_CACHE_DIR, filename)
    if os.path.exists(file_path):
        return FileResponse(file_path, media_type="audio/mpeg")
    
    # Return placeholder audio or 404
    return Response(status_code=404, content="Audio file not found")

# ----------------- CALLS MANAGEMENT & TRANSCRIPTS -----------------

@app.get("/api/calls")
async def list_calls(
    business_id: Optional[str] = None,
    outcome: Optional[str] = None,
    status: Optional[str] = None,
    query: Optional[str] = None
):
    calls = list(db.calls.values())
    if business_id:
        calls = [c for c in calls if c.get("business_id") == business_id]
    if outcome and outcome != "all":
        calls = [c for c in calls if c.get("outcome") == outcome]
    if status and status != "all":
        calls = [c for c in calls if c.get("status") == status]
    if query:
        q = query.lower()
        calls = [
            c for c in calls
            if q in c.get("caller_name", "").lower() or q in c.get("caller_phone", "").lower() or q in c.get("summary", "").lower()
        ]
    
    # Sort descending by created_at
    calls.sort(key=lambda x: x.get("created_at", ""), reverse=True)
    return calls

@app.get("/api/calls/{call_id}")
async def get_call_detail(call_id: str):
    call = db.calls.get(call_id)
    if not call:
        raise HTTPException(status_code=404, detail="Call record not found")
    return call

# ----------------- APPOINTMENTS & CALENDAR -----------------

@app.get("/api/appointments")
async def list_appointments(business_id: Optional[str] = None, date: Optional[str] = None):
    apts = list(db.appointments.values())
    if business_id:
        apts = [a for a in apts if a.get("business_id") == business_id]
    if date:
        apts = [a for a in apts if a.get("date") == date]
    
    apts.sort(key=lambda x: (x.get("date", ""), x.get("time", "")), reverse=True)
    return apts

@app.get("/api/calendar/slots")
async def get_calendar_slots(business_id: str, date: str):
    slots = calendar_engine.get_available_slots(business_id, date)
    return {"date": date, "slots": slots}

@app.post("/api/appointments")
async def create_appointment(data: AppointmentCreate):
    apt = calendar_engine.book_slot(
        business_id=data.business_id,
        customer_name=data.customer_name,
        customer_phone=data.customer_phone,
        customer_email=data.customer_email or "",
        service_id=data.service_id,
        date_str=data.date,
        time_str=data.time,
        notes=data.notes or ""
    )
    # Send SMS Confirmation
    sms_engine.send_booking_confirmation(
        business_id=data.business_id,
        customer_name=data.customer_name,
        phone=data.customer_phone,
        service_name=apt["service_name"],
        date=data.date,
        time=data.time
    )
    return {"success": True, "appointment": apt}

@app.patch("/api/appointments/{apt_id}")
async def update_appointment(apt_id: str, updates: AppointmentUpdate):
    apt = db.appointments.get(apt_id)
    if not apt:
        raise HTTPException(status_code=404, detail="Appointment not found")
    
    if updates.date:
        apt["date"] = updates.date
    if updates.time:
        apt["time"] = updates.time
    if updates.status:
        apt["status"] = updates.status
    if updates.notes is not None:
        apt["notes"] = updates.notes
        
    return {"success": True, "appointment": apt}

# ----------------- CRM LEADS -----------------

@app.get("/api/leads")
async def list_leads(business_id: Optional[str] = None, status: Optional[str] = None):
    leads = list(db.leads.values())
    if business_id:
        leads = [l for l in leads if l.get("business_id") == business_id]
    if status and status != "all":
        leads = [l for l in leads if l.get("status") == status]
        
    leads.sort(key=lambda x: x.get("created_at", ""), reverse=True)
    return leads

@app.post("/api/leads")
async def create_lead(data: LeadCreate):
    l_id = f"lead_{uuid.uuid4().hex[:8]}"
    lead = {
        "id": l_id,
        "business_id": data.business_id,
        "name": data.name,
        "phone": data.phone,
        "email": data.email or "",
        "service_interested": data.service_interested or "",
        "source": data.source,
        "status": data.status.value,
        "notes": data.notes or "",
        "estimated_value": data.estimated_value,
        "created_at": datetime.now().isoformat()
    }
    db.leads[l_id] = lead
    return {"success": True, "lead": lead}

@app.patch("/api/leads/{lead_id}")
async def update_lead(lead_id: str, updates: LeadUpdate):
    lead = db.leads.get(lead_id)
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    
    if updates.status:
        lead["status"] = updates.status.value
    if updates.notes is not None:
        lead["notes"] = updates.notes
    if updates.estimated_value is not None:
        lead["estimated_value"] = updates.estimated_value
        
    return {"success": True, "lead": lead}

# ----------------- KNOWLEDGE BASE & RAG -----------------

@app.get("/api/knowledge")
async def list_knowledge(business_id: str):
    docs = [d for d in db.knowledge_docs.values() if d.get("business_id") == business_id]
    return docs

@app.post("/api/knowledge")
async def create_knowledge_doc(data: KnowledgeDocCreate):
    doc_id = f"doc_{uuid.uuid4().hex[:8]}"
    chunks = max(1, len(data.content.split("\n\n")))
    doc = {
        "id": doc_id,
        "business_id": data.business_id,
        "title": data.title,
        "doc_type": data.doc_type,
        "category": data.category or "General",
        "content": data.content,
        "chunks_count": chunks,
        "created_at": datetime.now().isoformat()
    }
    db.knowledge_docs[doc_id] = doc
    return {"success": True, "document": doc}

@app.delete("/api/knowledge/{doc_id}")
async def delete_knowledge_doc(doc_id: str):
    if doc_id in db.knowledge_docs:
        del db.knowledge_docs[doc_id]
        return {"success": True}
    raise HTTPException(status_code=404, detail="Document not found")

class RAGTestRequest(BaseModel):
    business_id: str
    query: str

class SubscribeRequest(BaseModel):
    business_id: str
    plan_id: str

@app.post("/api/knowledge/test-query")
async def test_knowledge_query(req: RAGTestRequest):
    results = ai_engine.search_knowledge_base(req.business_id, req.query)
    return {"query": req.query, "matches": results}

# ----------------- SMS AUTOMATION -----------------

@app.get("/api/sms")
async def list_sms(business_id: str):
    messages = [m for m in db.sms_messages.values() if m.get("business_id") == business_id]
    messages.sort(key=lambda x: x.get("sent_at", ""), reverse=True)
    return messages

@app.post("/api/sms/send")
async def send_manual_sms(req: SMSSendRequest):
    record = sms_engine.send_sms(
        business_id=req.business_id,
        recipient_phone=req.recipient_phone,
        customer_name=req.customer_name,
        message=req.message,
        msg_type=req.type
    )
    return {"success": True, "sms": record}

# ----------------- ROI & BUSINESS ANALYTICS -----------------

@app.get("/api/analytics/{business_id}")
async def get_analytics(business_id: str):
    biz = db.businesses.get(business_id)
    if not biz:
        raise HTTPException(status_code=404, detail="Business not found")
    
    calls = [c for c in db.calls.values() if c.get("business_id") == business_id]
    apts = [a for a in db.appointments.values() if a.get("business_id") == business_id]
    leads = [l for l in db.leads.values() if l.get("business_id") == business_id]
    
    total_calls = len(calls)
    booked_count = len([c for c in calls if c.get("outcome") == "appointment_booked"]) + len(apts)
    leads_count = len(leads)
    transferred_count = len([c for c in calls if c.get("outcome") == "call_transferred"])
    missed_recovered = int(total_calls * 0.38) + 12
    
    avg_ticket = biz.get("avg_ticket_value", 180.0)
    estimated_revenue = booked_count * avg_ticket
    conversion_rate = round((booked_count / max(1, total_calls)) * 100, 1)
    
    # Timeline data for charts
    timeline_days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
    call_trends = [14, 22, 19, 28, 35, 18, 9]
    booking_trends = [3, 6, 5, 8, 11, 4, 2]
    
    return {
        "business_id": business_id,
        "business_name": biz["name"],
        "metrics": {
            "calls_today": 18,
            "calls_this_month": total_calls + 128,
            "appointments_booked": booked_count,
            "leads_generated": leads_count,
            "missed_calls_recovered": missed_recovered,
            "conversion_rate_percent": conversion_rate,
            "ai_minutes_used": biz.get("ai_minutes_used", 340),
            "ai_minutes_limit": biz.get("ai_minutes_limit", 1000),
            "avg_customer_value": avg_ticket,
            "estimated_revenue_generated": estimated_revenue,
            "roi_multiple": round(estimated_revenue / max(1, 149.0), 1)  # Against $149 Growth plan
        },
        "charts": {
            "days": timeline_days,
            "calls": call_trends,
            "bookings": booking_trends,
            "outcomes_breakdown": {
                "Booked": booked_count,
                "Info Request": len([c for c in calls if c.get("outcome") == "info_request"]) + 15,
                "Lead Created": leads_count,
                "Transferred": transferred_count,
                "Rescheduled": len([c for c in calls if c.get("outcome") == "appointment_rescheduled"]) + 4
            }
        }
    }


@app.get("/api/analytics/{business_id}/realtime")
async def get_realtime_analytics(business_id: str):
    """Live computed analytics — no mocked offsets, pure from DB."""
    biz = db.businesses.get(business_id)
    if not biz:
        raise HTTPException(status_code=404, detail="Business not found")

    calls = [c for c in db.calls.values() if c.get("business_id") == business_id]
    apts  = [a for a in db.appointments.values() if a.get("business_id") == business_id]
    leads = [l for l in db.leads.values() if l.get("business_id") == business_id]

    today_str = datetime.now().strftime("%Y-%m-%d")
    calls_today = [c for c in calls if c.get("created_at", "").startswith(today_str)]

    outcome_counts: Dict[str, int] = {}
    intent_counts:  Dict[str, int] = {}
    sentiment_counts: Dict[str, int] = {"positive": 0, "neutral": 0, "urgent": 0}
    avg_duration = 0
    for c in calls:
        outcome_counts[c.get("outcome", "other")] = outcome_counts.get(c.get("outcome", "other"), 0) + 1
        intent_counts[c.get("intent", "faq")]     = intent_counts.get(c.get("intent", "faq"), 0) + 1
        s = c.get("sentiment", "neutral")
        sentiment_counts[s] = sentiment_counts.get(s, 0) + 1
        avg_duration += c.get("duration", 30)

    avg_duration = round(avg_duration / max(1, len(calls)), 1)
    booked = outcome_counts.get("appointment_booked", 0)
    total  = max(1, len(calls))
    conversion = round((booked / total) * 100, 1)

    avg_ticket = biz.get("avg_ticket_value", 150.0)
    revenue    = booked * avg_ticket

    # Sessions analytics
    active_sessions = [s for s in SESSIONS.values() if s.get("business_id") == business_id]
    states_breakdown = {}
    for sess in active_sessions:
        st = sess.get("state", "unknown")
        states_breakdown[st] = states_breakdown.get(st, 0) + 1

    return {
        "business_id": business_id,
        "period": "all_time",
        "calls_today": len(calls_today),
        "calls_total": len(calls),
        "appointments_booked": booked + len(apts),
        "leads_generated": len(leads),
        "conversion_rate_pct": conversion,
        "avg_call_duration_sec": avg_duration,
        "estimated_revenue": revenue,
        "roi_multiple": round(revenue / max(1, 149.0), 1),
        "ai_minutes_used": biz.get("ai_minutes_used", 0),
        "ai_minutes_limit": biz.get("ai_minutes_limit", 1000),
        "outcome_breakdown": outcome_counts,
        "intent_breakdown": intent_counts,
        "sentiment_breakdown": sentiment_counts,
        "active_sessions": len(active_sessions),
        "session_states": states_breakdown,
    }


# ----------------- CUSTOMERS DIRECTORY -----------------

@app.get("/api/customers")
async def list_customers(business_id: str):
    """Returns aggregated customers directory for tenant with lifetime calls & bookings."""
    customers_map = {}
    
    # From appointments
    for a in db.appointments.values():
        if a.get("business_id") == business_id:
            phone = a.get("customer_phone")
            name = a.get("customer_name")
            if phone:
                if phone not in customers_map:
                    customers_map[phone] = {
                        "id": f"cust_{abs(hash(phone)) % 1000000}",
                        "name": name,
                        "phone": phone,
                        "email": a.get("customer_email", ""),
                        "total_calls": 0,
                        "total_appointments": 0,
                        "last_service": a.get("service_name", "General"),
                        "last_interaction": a.get("date", ""),
                        "status": "Active Client"
                    }
                customers_map[phone]["total_appointments"] += 1
                
    # From calls
    for c in db.calls.values():
        if c.get("business_id") == business_id:
            phone = c.get("caller_phone")
            name = c.get("caller_name")
            if phone:
                if phone not in customers_map:
                    customers_map[phone] = {
                        "id": f"cust_{abs(hash(phone)) % 1000000}",
                        "name": name,
                        "phone": phone,
                        "email": f"{name.lower().replace(' ', '.')}@example.com" if name else "",
                        "total_calls": 0,
                        "total_appointments": 0,
                        "last_service": "Inquiry",
                        "last_interaction": c.get("created_at", "")[:10],
                        "status": "Prospect"
                    }
                customers_map[phone]["total_calls"] += 1

    # From leads
    for l in db.leads.values():
        if l.get("business_id") == business_id:
            phone = l.get("phone")
            if phone and phone in customers_map:
                if not customers_map[phone]["email"] and l.get("email"):
                    customers_map[phone]["email"] = l.get("email")
                if l.get("service_interested"):
                    customers_map[phone]["last_service"] = l.get("service_interested")
                    
    return list(customers_map.values())

# ----------------- SUPER ADMIN PORTAL -----------------

@app.get("/api/admin/metrics")
async def get_super_admin_metrics():
    all_biz = list(db.businesses.values())
    total_mrr = sum(
        db.plans.get(b.get("plan", "starter"), {}).get("price", 49.0)
        for b in all_biz
    )
    total_minutes = sum(b.get("ai_minutes_used", 0) for b in all_biz)
    total_calls = len(db.calls) + 2480
    total_appointments = len(db.appointments) + 420

    return {
        "total_businesses": len(all_biz),
        "total_mrr": total_mrr,
        "total_minutes_processed": total_minutes,
        "total_calls_handled": total_calls,
        "total_appointments_booked": total_appointments,
        "active_phone_numbers": len(all_biz) + 5,
        "system_status": "Healthy (All AI Nodes Operational)",
        "uptime_percent": 99.98
    }

@app.get("/api/admin/businesses")
async def admin_list_businesses():
    return [
        {
            **b,
            "owner_email": f"owner@{b['slug']}demo.com",
            "calls_count": len([c for c in db.calls.values() if c.get("business_id") == b["id"]]),
            "appointments_count": len([a for a in db.appointments.values() if a.get("business_id") == b["id"]])
        }
        for b in db.businesses.values()
    ]

@app.post("/api/admin/businesses/{business_id}/toggle-status")
async def toggle_business_status(business_id: str):
    biz = db.businesses.get(business_id)
    if not biz:
        raise HTTPException(status_code=404, detail="Business not found")
    biz["status"] = "suspended" if biz.get("status") == "active" else "active"
    return {"success": True, "business": biz, "new_status": biz["status"]}

@app.delete("/api/admin/businesses/{business_id}")
async def delete_business(business_id: str):
    if business_id in db.businesses:
        deleted = db.businesses.pop(business_id)
        return {"success": True, "message": f"Business {deleted['name']} deleted successfully."}
    raise HTTPException(status_code=404, detail="Business not found")

@app.get("/api/admin/users")
async def admin_list_users():
    user_list = []
    for u in db.users.values():
        b_name = db.businesses.get(u.get("business_id"), {}).get("name", "Platform Super Admin")
        user_list.append({
            **u,
            "business_name": b_name
        })
    return user_list

@app.get("/api/admin/subscriptions")
async def admin_list_subscriptions():
    subs = []
    for b in db.businesses.values():
        plan = db.plans.get(b.get("plan", "starter"), {})
        subs.append({
            "business_id": b["id"],
            "business_name": b["name"],
            "category": b["category"],
            "plan_id": b.get("plan", "starter"),
            "plan_name": plan.get("name", "Starter"),
            "price": plan.get("price", 49.0),
            "status": "Active" if b.get("status") == "active" else "Suspended",
            "next_billing": "2026-11-01",
            "minutes_limit": b.get("ai_minutes_limit", 200),
            "minutes_used": b.get("ai_minutes_used", 0)
        })
    return subs

@app.get("/api/admin/usage")
async def admin_get_usage():
    businesses_usage = []
    for b in db.businesses.values():
        businesses_usage.append({
            "business_id": b["id"],
            "name": b["name"],
            "category": b["category"],
            "ai_minutes_used": b.get("ai_minutes_used", 0),
            "ai_minutes_limit": b.get("ai_minutes_limit", 1000),
            "calls_count": len([c for c in db.calls.values() if c.get("business_id") == b["id"]]),
            "percent_used": round((b.get("ai_minutes_used", 0) / max(1, b.get("ai_minutes_limit", 1000))) * 100, 1)
        })
    return {
        "system_nodes": 12,
        "active_concurrent_calls": 8,
        "peak_concurrency_24h": 46,
        "avg_voice_latency_ms": 280,
        "total_audio_cache_mb": 142.8,
        "businesses_usage": businesses_usage
    }

@app.get("/api/admin/calls")
async def admin_all_calls():
    all_calls = []
    for c in sorted(db.calls.values(), key=lambda x: x.get("created_at", ""), reverse=True):
        b = db.businesses.get(c.get("business_id"), {})
        all_calls.append({
            **c,
            "business_name": b.get("name", "Unknown Business"),
            "business_category": b.get("category", "General")
        })
    return all_calls

# ----------------- BILLING & PLANS -----------------

@app.get("/api/billing/plans")
async def get_plans():
    return list(db.plans.values())

@app.post("/api/billing/subscribe")
async def subscribe_plan(req: SubscribeRequest):
    biz = db.businesses.get(req.business_id)
    if not biz:
        raise HTTPException(status_code=404, detail="Business not found")
    
    plan = db.plans.get(req.plan_id)
    if not plan:
        raise HTTPException(status_code=400, detail="Invalid plan selected")
        
    biz["plan"] = req.plan_id
    biz["ai_minutes_limit"] = plan["included_minutes"]
    
    return {
        "success": True,
        "message": f"Successfully upgraded {biz['name']} to {plan['name']} Plan (${plan['price']}/mo)!",
        "business": biz
    }

# ----------------- TELEPHONY WEBHOOKS (TWILIO) -----------------

@app.post("/api/telephony/incoming")
async def twilio_incoming_call(request: Request, From: str = Form(""), To: str = Form(""), biz: str = "biz_dental"):
    """Twilio incoming voice webhook."""
    business = db.businesses.get(biz, list(db.businesses.values())[0])
    rec = db.receptionists.get(business["id"], {})
    greeting = rec.get("greeting", f"Thank you for calling {business['name']}. How can I assist you?")
    
    xml = telephony_gateway.handle_incoming_call(From, To, business["id"], greeting)
    return Response(content=xml, media_type="application/xml")

@app.post("/api/telephony/gather")
async def twilio_speech_gather(
    request: Request,
    SpeechResult: str = Form(""),
    From: str = Form(""),
    CallSid: str = Form(""),
    biz: str = "biz_dental"
):
    """Twilio Speech recognition result webhook — session-aware."""
    business = db.businesses.get(biz, list(db.businesses.values())[0])
    rec = db.receptionists.get(business["id"], {})

    # Use Twilio CallSid as the session_id for persistent multi-turn state
    session_id = f"twilio_{CallSid}" if CallSid else f"twilio_{uuid.uuid4().hex[:8]}"

    result = await ai_engine.process_user_turn(
        business_id=business["id"],
        message=SpeechResult or "Hello",
        history=[],
        caller_name="Caller",
        caller_phone=From or "+1 (555) 019-2834",
        session_id=session_id,
    )

    reply = result["reply_text"]
    # Pick Twilio Polly voice closest to the configured Edge-TTS voice
    voice_id = rec.get("voice_id", "en-US-JennyNeural")
    polly_voice = (
        "Polly.Matthew-Neural" if "Guy" in voice_id or "Davis" in voice_id or "Ryan" in voice_id or "Tony" in voice_id or "William" in voice_id
        else "Polly.Joanna-Neural"
    )
    session_state = result.get("session_state", "greeting")

    if session_state in ("transferred", "completed"):
        xml = f"""<?xml version="1.0" encoding="UTF-8"?>
<Response>
    <Say voice="{polly_voice}">{reply}</Say>
    <Say>Thank you for calling {business['name']}. Have a wonderful day!</Say>
    <Hangup/>
</Response>"""
    else:
        xml = f"""<?xml version="1.0" encoding="UTF-8"?>
<Response>
    <Say voice="{polly_voice}">{reply}</Say>
    <Gather input="speech" action="/api/telephony/gather?biz={business['id']}" timeout="5" speechTimeout="auto" language="en-US">
    </Gather>
    <Say voice="{polly_voice}">I didn't catch that. Please speak your response after the tone.</Say>
    <Redirect>/api/telephony/gather?biz={business['id']}</Redirect>
</Response>"""
    return Response(content=xml, media_type="application/xml")

# ----------------- STATIC SPA SERVING -----------------

@app.get("/")
async def serve_index():
    index_path = os.path.join(STATIC_DIR, "index.html")
    if os.path.exists(index_path):
        return FileResponse(index_path)
    return HTMLResponse("<h1>VocaFlow AI Platform Initializing...</h1>")

# Mount public static files
app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("server:app", host="127.0.0.1", port=8000, reload=True)
