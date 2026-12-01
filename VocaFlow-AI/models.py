"""
VocaFlow AI - Multi-Tenant Data Models & Type Definitions
Production Schema for PostgreSQL / SQLite and FastAPI Pydantic Models
"""
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
from datetime import datetime
from enum import Enum

class UserRole(str, Enum):
    SUPER_ADMIN = "super_admin"
    BUSINESS_OWNER = "business_owner"
    STAFF = "staff"

class SubscriptionPlan(str, Enum):
    STARTER = "starter"
    GROWTH = "growth"
    PRO = "pro"
    ENTERPRISE = "enterprise"

class CallOutcome(str, Enum):
    APPOINTMENT_BOOKED = "appointment_booked"
    APPOINTMENT_RESCHEDULED = "appointment_rescheduled"
    APPOINTMENT_CANCELLED = "appointment_cancelled"
    LEAD_CREATED = "lead_created"
    INFO_REQUEST = "info_request"
    CALL_TRANSFERRED = "call_transferred"
    VOICEMAIL = "voicemail"
    SPAM = "spam"
    OTHER = "other"

class CallStatus(str, Enum):
    RINGING = "ringing"
    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"
    FAILED = "failed"
    MISSED = "missed"

class LeadStatus(str, Enum):
    NEW = "new"
    CONTACTED = "contacted"
    QUALIFIED = "qualified"
    APPOINTMENT_BOOKED = "appointment_booked"
    WON = "won"
    LOST = "lost"

class ReceptionistPersonality(str, Enum):
    PROFESSIONAL = "professional"
    FRIENDLY = "friendly"
    WARM = "warm"
    CASUAL = "casual"
    LUXURY = "luxury"
    MEDICAL_PROFESSIONAL = "medical_professional"

# Request & Response Schemas
class BusinessCreate(BaseModel):
    name: str
    category: str
    address: str
    phone: str
    email: str
    website: Optional[str] = ""
    timezone: str = "America/New_York"
    business_hours: Dict[str, Any] = Field(default_factory=dict)
    services: List[Dict[str, Any]] = Field(default_factory=list)
    appointment_duration: int = 30
    staff_members: List[Dict[str, Any]] = Field(default_factory=list)
    receptionist_name: str = "Sarah"
    personality: ReceptionistPersonality = ReceptionistPersonality.PROFESSIONAL
    voice_id: str = "en-US-JennyNeural"
    greeting: Optional[str] = None
    transfer_phone: Optional[str] = None

class CallSimulateRequest(BaseModel):
    business_id: str
    customer_name: Optional[str] = "Caller"
    customer_phone: Optional[str] = "+1 (555) 019-2834"
    message: str
    conversation_history: List[Dict[str, str]] = Field(default_factory=list)
    voice_output: bool = True
    session_id: Optional[str] = None   # Persistent multi-turn session tracking

class AppointmentCreate(BaseModel):
    business_id: str
    customer_name: str
    customer_phone: str
    customer_email: Optional[str] = ""
    service_id: str
    staff_id: Optional[str] = None
    date: str
    time: str
    notes: Optional[str] = ""

class AppointmentUpdate(BaseModel):
    date: Optional[str] = None
    time: Optional[str] = None
    status: Optional[str] = None
    notes: Optional[str] = None

class LeadCreate(BaseModel):
    business_id: str
    name: str
    phone: str
    email: Optional[str] = ""
    service_interested: Optional[str] = ""
    source: str = "AI Phone Call"
    status: LeadStatus = LeadStatus.NEW
    notes: Optional[str] = ""
    estimated_value: float = 150.0

class LeadUpdate(BaseModel):
    status: Optional[LeadStatus] = None
    notes: Optional[str] = None
    estimated_value: Optional[float] = None

class KnowledgeDocCreate(BaseModel):
    business_id: str
    title: str
    doc_type: str = "FAQ"  # FAQ, Policy, Pricing, Service, Document
    content: str
    category: Optional[str] = "General"

class SMSSendRequest(BaseModel):
    business_id: str
    recipient_phone: str
    customer_name: str
    message: str
    type: str = "manual"

class ReceptionistConfigUpdate(BaseModel):
    name: Optional[str] = None
    personality: Optional[ReceptionistPersonality] = None
    voice_id: Optional[str] = None
    voice_speed: Optional[float] = 1.0
    voice_pitch: Optional[str] = "+0Hz"
    greeting: Optional[str] = None
    fallback_message: Optional[str] = None
    transfer_phone: Optional[str] = None
    emergency_contact: Optional[str] = None
    enable_sms_confirmation: Optional[bool] = True
    enable_reminders: Optional[bool] = True
    custom_instructions: Optional[str] = None

class AdminLoginRequest(BaseModel):
    email: str
    password: str
