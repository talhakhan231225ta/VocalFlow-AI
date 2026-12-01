"""
VocaFlow AI - Automated End-to-End Test Suite
Tests all 14 Core Functional Modules, API Endpoints, Edge Cases, Multi-Tenancy, and RAG Logic.
"""
import requests
import json
import time

BASE_URL = "http://127.0.0.1:8000"

def log_test(module, passed, details=""):
    status = "[PASS]" if passed else "[FAIL]"
    print(f"{status} | [{module}] {details}")
    if not passed:
        raise AssertionError(f"Test failed in {module}: {details}")

def run_tests():
    print("=" * 70)
    print("STARTING VOCAFLOW AI COMPREHENSIVE TEST SUITE")
    print("=" * 70)

    # 1. Health & Businesses
    r = requests.get(f"{BASE_URL}/api/businesses")
    log_test("1. Businesses List", r.status_code == 200 and len(r.json()) >= 13, f"Found {len(r.json())} businesses")

    r = requests.get(f"{BASE_URL}/api/businesses/presets")
    presets = r.json()
    log_test("2. Industry Presets", r.status_code == 200 and "dental" in presets and "medical" in presets, f"Loaded {len(presets)} industry presets")

    # 2. Onboarding New Business
    onboard_payload = {
        "name": "Zenith Wellness & Acupuncture",
        "category": "Medical Clinic",
        "address": "400 Lotus Lane, Seattle, WA",
        "phone": "+1 (555) 789-0123",
        "email": "zenith@wellness.com",
        "receptionist_name": "Maya",
        "personality": "warm",
        "voice_id": "en-US-JennyNeural",
        "services": [
            {"name": "Acupuncture Therapy", "price": 140, "duration": 45, "description": "Stress & pain relief acupuncture"}
        ]
    }
    r = requests.post(f"{BASE_URL}/api/businesses/onboard", json=onboard_payload)
    onboard_res = r.json()
    new_biz_id = onboard_res.get("business_id")
    log_test("3. Business Onboarding", r.status_code == 200 and onboard_res.get("success"), f"Created business ID: {new_biz_id}")

    # 3. Dynamic System Prompt & Receptionist Config
    r = requests.get(f"{BASE_URL}/api/receptionist/{new_biz_id}")
    rec_data = r.json()
    prompt = rec_data.get("system_prompt", "")
    log_test("4. Dynamic Prompt Generator", "Zenith Wellness" in prompt and "Acupuncture Therapy" in prompt, "Prompt accurately contains business services & guardrails")

    # Update receptionist
    r = requests.put(f"{BASE_URL}/api/receptionist/{new_biz_id}", json={"greeting": "Welcome to Zenith! This is Maya. How may I support your healing today?"})
    log_test("5. Update Receptionist", r.status_code == 200 and r.json().get("config", {}).get("greeting").startswith("Welcome to Zenith"))

    # 4. Live Call Simulation - Booking Intent
    call_req = {
        "business_id": new_biz_id,
        "customer_name": "Alexander Hayes",
        "customer_phone": "+1 (555) 888-9900",
        "message": "Hi, I want to book an acupuncture appointment for tomorrow at 2 PM.",
        "conversation_history": []
    }
    r = requests.post(f"{BASE_URL}/api/calls/simulate", json=call_req)
    call_res = r.json()
    log_test("6. Call Sim - Booking Intent", call_res.get("outcome") == "appointment_booked", f"Outcome: {call_res.get('outcome')}, Reply: {call_res.get('reply_text')[:60]}...")
    log_test("7. TTS Audio Generation", call_res.get("audio_url") is not None, f"Audio URL: {call_res.get('audio_url')}")

    # 5. Live Call Simulation - Emergency Transfer Intent
    emerg_req = {
        "business_id": new_biz_id,
        "customer_name": "Emergency Caller",
        "customer_phone": "+1 (555) 911-2233",
        "message": "I'm having severe sudden pain and chest tightness, connect me to a doctor now!",
        "conversation_history": []
    }
    r = requests.post(f"{BASE_URL}/api/calls/simulate", json=emerg_req)
    emerg_res = r.json()
    log_test("8. Call Sim - Emergency Transfer", emerg_res.get("outcome") == "call_transferred" and emerg_res.get("sentiment") == "urgent", f"Outcome: {emerg_res.get('outcome')}")

    # 6. Live Call Simulation - Reschedule Intent
    resched_req = {
        "business_id": new_biz_id,
        "customer_name": "Sarah Lee",
        "customer_phone": "+1 (555) 444-3322",
        "message": "Can I reschedule my appointment to a different day?",
        "conversation_history": []
    }
    r = requests.post(f"{BASE_URL}/api/calls/simulate", json=resched_req)
    resched_res = r.json()
    log_test("9. Call Sim - Reschedule Intent", resched_res.get("outcome") == "appointment_rescheduled", f"Outcome: {resched_res.get('outcome')}")

    # 7. Appointments & Calendar Availability
    r = requests.get(f"{BASE_URL}/api/calendar/slots?business_id={new_biz_id}&date=2026-10-15")
    slots_res = r.json()
    log_test("10. Calendar Slots", len(slots_res.get("slots", [])) > 0, f"Found {len(slots_res.get('slots', []))} available slots")

    r = requests.get(f"{BASE_URL}/api/appointments?business_id={new_biz_id}")
    apts = r.json()
    log_test("11. Appointments List", len(apts) >= 1, f"Found {len(apts)} appointments (including AI voice booking)")

    # 8. CRM Leads Pipeline
    r = requests.get(f"{BASE_URL}/api/leads?business_id={new_biz_id}")
    leads = r.json()
    log_test("12. Leads CRM", len(leads) >= 1, f"Found {len(leads)} leads in pipeline")

    # 9. Knowledge Base & Semantic Search
    doc_payload = {
        "business_id": new_biz_id,
        "title": "Zenith Acupuncture Insurance & Payment",
        "category": "Insurance",
        "doc_type": "FAQ",
        "content": "We accept HSA and FSA cards directly, as well as superbills for out-of-network insurance reimbursement with Cigna and Blue Cross."
    }
    r = requests.post(f"{BASE_URL}/api/knowledge", json=doc_payload)
    doc_res = r.json()
    log_test("13. Knowledge Ingestion", doc_res.get("success") == True, f"Doc ID: {doc_res.get('document', {}).get('id')}")

    r = requests.post(f"{BASE_URL}/api/knowledge/test-query", json={"business_id": new_biz_id, "query": "Do you accept HSA or FSA cards?"})
    rag_res = r.json()
    log_test("14. RAG Semantic Search", len(rag_res.get("matches", [])) > 0 and "HSA" in rag_res.get("matches")[0]["content"], "RAG match retrieved successfully")

    # 10. SMS System
    r = requests.get(f"{BASE_URL}/api/sms?business_id={new_biz_id}")
    sms_list = r.json()
    log_test("15. SMS Messages", len(sms_list) >= 1, f"Found {len(sms_list)} automated SMS records")

    sms_send_payload = {
        "business_id": new_biz_id,
        "recipient_phone": "+1 (555) 777-8888",
        "customer_name": "Test Client",
        "message": "Your intake form is ready. Please complete it before your visit.",
        "type": "manual"
    }
    r = requests.post(f"{BASE_URL}/api/sms/send", json=sms_send_payload)
    log_test("16. Manual SMS Send", r.json().get("success") == True)

    # 11. ROI & Financial Analytics
    r = requests.get(f"{BASE_URL}/api/analytics/{new_biz_id}")
    analytics = r.json()
    log_test("17. ROI Analytics Engine", analytics.get("metrics", {}).get("estimated_revenue_generated") > 0, f"Estimated Revenue: ${analytics.get('metrics', {}).get('estimated_revenue_generated')}")

    # 12. Super Admin Portal
    r = requests.get(f"{BASE_URL}/api/admin/metrics")
    admin_metrics = r.json()
    log_test("18. Super Admin Metrics", admin_metrics.get("total_mrr", 0) > 0 and admin_metrics.get("total_businesses", 0) >= 14, f"Platform MRR: ${admin_metrics.get('total_mrr')}, Businesses: {admin_metrics.get('total_businesses')}")

    # 13. Billing & Plan Upgrades
    r = requests.post(f"{BASE_URL}/api/billing/subscribe", json={"business_id": new_biz_id, "plan_id": "pro"})
    sub_res = r.json()
    log_test("19. Subscription Plan Upgrade", sub_res.get("success") == True and sub_res.get("business", {}).get("plan") == "pro", "Upgraded to Pro Plan ($299/mo)")

    # 14. Telephony Twilio Webhooks
    r = requests.post(f"{BASE_URL}/api/telephony/incoming?biz={new_biz_id}", data={"From": "+15551112222", "To": "+15557890123"})
    log_test("20. Twilio TwiML Webhook", "<Response>" in r.text and "<Gather" in r.text, "Generated valid TwiML XML")

    print("=" * 70)
    print("ALL 20 AUTOMATED FEATURE TESTS PASSED WITH 100% SUCCESS!")
    print("=" * 70)

if __name__ == "__main__":
    run_tests()
