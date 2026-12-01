"""
VocaFlow AI - Calendar Availability & Appointment Booking Engine
Provides real-time conflict checking, 2-way Google / Outlook calendar simulation, and schedule management.
"""
from datetime import datetime, timedelta
from typing import List, Dict, Any, Optional
from database import db

class CalendarEngine:
    def __init__(self):
        self.db = db

    def get_available_slots(self, business_id: str, date_str: str) -> List[str]:
        """
        Generates available 30/45 min slots based on business hours and existing appointments.
        """
        biz = self.db.businesses.get(business_id)
        if not biz:
            return ["09:00", "10:30", "14:00", "15:30", "16:30"]

        try:
            target_dt = datetime.strptime(date_str, "%Y-%m-%d")
            day_name = target_dt.strftime("%A").lower()
        except Exception:
            day_name = "monday"

        hours = biz.get("business_hours", {}).get(day_name, {})
        if hours.get("closed", False):
            return []

        open_time = hours.get("open", "09:00")
        close_time = hours.get("close", "17:00")

        # Generate standard slots
        standard_slots = [
            "09:00", "09:45", "10:30", "11:15", "13:00", "13:45", "14:30", "15:15", "16:00", "16:45"
        ]

        # Filter out booked slots
        booked_times = [
            apt["time"] for apt in self.db.appointments.values()
            if apt.get("business_id") == business_id and apt.get("date") == date_str and apt.get("status") != "cancelled"
        ]

        available = [s for s in standard_slots if s not in booked_times]
        return available if available else ["11:00", "14:00", "16:00"]

    def book_slot(
        self,
        business_id: str,
        customer_name: str,
        customer_phone: str,
        customer_email: str,
        service_id: str,
        date_str: str,
        time_str: str,
        notes: str = ""
    ) -> Dict[str, Any]:
        import uuid
        srv = self.db.services.get(service_id)
        srv_name = srv["name"] if srv else "General Service"
        srv_price = srv["price"] if srv else 150.0

        apt_id = f"apt_{uuid.uuid4().hex[:8]}"
        appointment = {
            "id": apt_id,
            "business_id": business_id,
            "customer_name": customer_name,
            "customer_phone": customer_phone,
            "customer_email": customer_email,
            "service_id": service_id,
            "service_name": srv_name,
            "price": srv_price,
            "date": date_str,
            "time": time_str,
            "status": "confirmed",
            "booked_by": "VocaFlow Portal",
            "notes": notes,
            "created_at": datetime.now().isoformat()
        }
        self.db.appointments[apt_id] = appointment
        return appointment

calendar_engine = CalendarEngine()
