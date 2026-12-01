"""
VocaFlow AI - SMS Messaging Engine
Automated booking confirmations, 24h/2h reminders, and manual broadcasts.
"""
import uuid
from datetime import datetime
from typing import Dict, Any, Optional
from database import db

class SMSEngine:
    def __init__(self):
        self.db = db

    def send_sms(self, business_id: str, recipient_phone: str, customer_name: str, message: str, msg_type: str = "manual") -> Dict[str, Any]:
        sms_id = f"sms_{uuid.uuid4().hex[:8]}"
        record = {
            "id": sms_id,
            "business_id": business_id,
            "recipient_phone": recipient_phone,
            "customer_name": customer_name,
            "type": msg_type,
            "message": message,
            "status": "delivered",
            "sent_at": datetime.now().isoformat()
        }
        self.db.sms_messages[sms_id] = record
        return record

    def send_booking_confirmation(self, business_id: str, customer_name: str, phone: str, service_name: str, date: str, time: str) -> Dict[str, Any]:
        biz = self.db.businesses.get(business_id, {})
        biz_name = biz.get("name", "our office")
        msg = f"Hi {customer_name}, your appointment for {service_name} with {biz_name} is confirmed for {date} at {time}. To reschedule or cancel, reply to this message or call {biz.get('phone', '')}."
        return self.send_sms(business_id, phone, customer_name, msg, "booking_confirmation")

    def send_24h_reminder(self, appointment_id: str) -> Optional[Dict[str, Any]]:
        apt = self.db.appointments.get(appointment_id)
        if not apt:
            return None
        biz = self.db.businesses.get(apt["business_id"], {})
        msg = f"Reminder: Hi {apt['customer_name']}, you have an upcoming appointment for {apt['service_name']} with {biz.get('name')} tomorrow at {apt['time']}. See you soon!"
        return self.send_sms(apt["business_id"], apt["customer_phone"], apt["customer_name"], msg, "reminder_24h")

sms_engine = SMSEngine()
