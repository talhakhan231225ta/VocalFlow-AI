"""
VocaFlow AI - In-Memory Multi-Tenant Database with JSON Persistence
Provides realistic seeds for 13 distinct industries, role-based users, calls, transcripts, leads, calendar slots & knowledge bases.
"""
import uuid
import json
import os
from datetime import datetime, timedelta
from typing import Dict, Any, List, Optional

DB_FILE = "vocaflow_db.json"

INDUSTRY_PRESETS = {
    "dental": {
        "name": "Apex Family & Cosmetic Dentistry",
        "category": "Dental Clinic",
        "phone": "+1 (555) 429-1020",
        "address": "742 Evergreen Terrace, Suite 200, Springfield, IL",
        "receptionist_name": "Sarah",
        "personality": "friendly",
        "voice_id": "en-US-JennyNeural",
        "greeting": "Thank you for calling Apex Dentistry! This is Sarah, your AI receptionist. Are you calling to book a routine cleaning, check on an appointment, or do you have a dental emergency today?",
        "avg_ticket": 220.0,
        "services": [
            {"id": "srv-d1", "name": "Routine Dental Cleaning & Exam", "duration": 45, "price": 149.0, "description": "Full oral exam, plaque removal, polishing and dental X-rays."},
            {"id": "srv-d2", "name": "Emergency Tooth Pain / Consultation", "duration": 30, "price": 95.0, "description": "Same-day triage, diagnostic X-ray and immediate pain relief prescription."},
            {"id": "srv-d3", "name": "Teeth Whitening Treatment", "duration": 60, "price": 350.0, "description": "In-office LED laser teeth whitening for 6-8 shades lighter results."},
            {"id": "srv-d4", "name": "Invisalign Clear Aligners Consultation", "duration": 30, "price": 0.0, "description": "Free 3D intraoral digital scan and orthodontic treatment plan."},
            {"id": "srv-d5", "name": "Composite Filling / Cavity Repair", "duration": 45, "price": 180.0, "description": "Natural tooth-colored composite resin filling."}
        ],
        "business_hours": {
            "monday": {"open": "08:00", "close": "17:00", "closed": False},
            "tuesday": {"open": "08:00", "close": "17:00", "closed": False},
            "wednesday": {"open": "08:00", "close": "17:00", "closed": False},
            "thursday": {"open": "08:00", "close": "17:00", "closed": False},
            "friday": {"open": "08:00", "close": "15:00", "closed": False},
            "saturday": {"open": "09:00", "close": "13:00", "closed": False},
            "sunday": {"open": "00:00", "close": "00:00", "closed": True}
        },
        "faqs": [
            {"title": "Insurance Accepted", "category": "Insurance", "content": "We accept Delta Dental, Cigna, MetLife, Guardian, Aetna, Blue Cross Blue Shield, and United Healthcare PPO plans. We also provide zero-interest CareCredit financing."},
            {"title": "Emergency Dental Policy", "category": "Emergency", "content": "We reserve daily priority slots for sudden toothaches, broken crowns, or bleeding gums. If severe swelling or breathing difficulty occurs, go to the nearest ER."},
            {"title": "Parking & Location", "category": "Location", "content": "Free dedicated patient parking is located behind our medical plaza on Evergreen Terrace with elevator access to Suite 200."}
        ]
    },
    "medical": {
        "name": "Horizon Integrated Medical Care",
        "category": "Medical Clinic",
        "phone": "+1 (555) 782-3344",
        "address": "1200 Health Parkway, Austin, TX",
        "receptionist_name": "Claire",
        "personality": "medical_professional",
        "voice_id": "en-US-AriaNeural",
        "greeting": "Thank you for calling Horizon Medical Care. I am Claire, your virtual clinical assistant. Are you calling to schedule an appointment with Dr. Ramirez, request a prescription refill, or speak with triage?",
        "avg_ticket": 195.0,
        "services": [
            {"id": "srv-m1", "name": "Annual Wellness Physical", "duration": 45, "price": 210.0, "description": "Comprehensive physical checkup, blood panel, biometric screening."},
            {"id": "srv-m2", "name": "Urgent Sick Visit", "duration": 20, "price": 125.0, "description": "Evaluation for flu, strep, sinus infections, or minor injuries."},
            {"id": "srv-m3", "name": "Telehealth Virtual Consultation", "duration": 20, "price": 95.0, "description": "Secure video appointment for medication review or non-emergency symptoms."},
            {"id": "srv-m4", "name": "Chronic Care & Diabetes Management", "duration": 30, "price": 160.0, "description": "Ongoing management for hypertension, thyroid, and diabetes."}
        ],
        "business_hours": {
            "monday": {"open": "07:30", "close": "17:30", "closed": False},
            "tuesday": {"open": "07:30", "close": "17:30", "closed": False},
            "wednesday": {"open": "07:30", "close": "17:30", "closed": False},
            "thursday": {"open": "07:30", "close": "17:30", "closed": False},
            "friday": {"open": "07:30", "close": "16:00", "closed": False},
            "saturday": {"open": "08:30", "close": "12:30", "closed": False},
            "sunday": {"open": "00:00", "close": "00:00", "closed": True}
        },
        "faqs": [
            {"title": "Prescription Refill Policy", "category": "Prescriptions", "content": "Refill requests require 24-48 business hours to be reviewed by your physician and sent electronically to your pharmacy."},
            {"title": "Lab Results", "category": "Diagnostics", "content": "Routine bloodwork results are posted to your Patient Portal within 3 business days. Abnormal results are flagged for immediate doctor call."},
            {"title": "New Patient Intake", "category": "Onboarding", "content": "New patients must complete online registration forms 24 hours prior to their visit and bring a valid photo ID along with insurance card."}
        ]
    },
    "medspa": {
        "name": "Lumière Aesthetics & Med Spa",
        "category": "Med Spa",
        "phone": "+1 (555) 901-7788",
        "address": "450 Rodeo Boulevard, Beverly Hills, CA",
        "receptionist_name": "Victoria",
        "personality": "luxury",
        "voice_id": "en-US-JennyNeural",
        "greeting": "Welcome to Lumière Aesthetics. This is Victoria. How may I curate your bespoke rejuvenation and skin wellness experience today?",
        "avg_ticket": 480.0,
        "services": [
            {"id": "srv-ms1", "name": "Botox & Dysport Neurotoxin Treatment", "duration": 30, "price": 350.0, "description": "Targeted smoothing of forehead lines, crow's feet and frown lines."},
            {"id": "srv-ms2", "name": "HydraFacial Deluxe Glow", "duration": 50, "price": 275.0, "description": "Deep pore suction, exfoliating vortex peel, and antioxidant serum infusion."},
            {"id": "srv-ms3", "name": "Dermal Lip & Cheek Contour Filler", "duration": 45, "price": 650.0, "description": "Hyaluronic acid volumizing with Juvederm / Restylane."},
            {"id": "srv-ms4", "name": "Morpheus8 RF Microneedling", "duration": 60, "price": 850.0, "description": "Deep fractional remodeling for skin tightening and collagen building."}
        ],
        "business_hours": {
            "monday": {"open": "09:00", "close": "19:00", "closed": False},
            "tuesday": {"open": "09:00", "close": "19:00", "closed": False},
            "wednesday": {"open": "09:00", "close": "19:00", "closed": False},
            "thursday": {"open": "09:00", "close": "19:00", "closed": False},
            "friday": {"open": "09:00", "close": "19:00", "closed": False},
            "saturday": {"open": "10:00", "close": "18:00", "closed": False},
            "sunday": {"open": "11:00", "close": "16:00", "closed": False}
        },
        "faqs": [
            {"title": "Consultation & Deposit", "category": "Booking", "content": "A $50 deposit is required to secure your appointment, which is 100% credited towards treatments performed on the same day."},
            {"title": "Pre-treatment Guidelines", "category": "Care", "content": "Please avoid blood-thinning supplements, alcohol, and retinoids 48 hours prior to cosmetic injectable appointments."}
        ]
    },
    "salon": {
        "name": "Velvet & Mane Studio",
        "category": "Hair Salon",
        "phone": "+1 (555) 332-9901",
        "address": "88 Mercer Street, SoHo, New York, NY",
        "receptionist_name": "Chloe",
        "personality": "friendly",
        "voice_id": "en-US-JennyNeural",
        "greeting": "Hi there! Thanks for calling Velvet and Mane. This is Chloe. Are you looking to book a haircut, color, or blowdry session?",
        "avg_ticket": 160.0,
        "services": [
            {"id": "srv-s1", "name": "Signature Women's Cut & Style", "duration": 60, "price": 110.0, "description": "Custom dry/wet cut, scalp massage, blow dry and styling."},
            {"id": "srv-s2", "name": "Balayage / Custom Highlights", "duration": 150, "price": 280.0, "description": "Hand-painted lightening with custom toner and deep conditioning mask."},
            {"id": "srv-s3", "name": "Brazilian Keratin Smoothing", "duration": 120, "price": 260.0, "description": "Frizz-free shine treatment lasting up to 4 months."}
        ],
        "business_hours": {
            "monday": {"open": "10:00", "close": "19:00", "closed": False},
            "tuesday": {"open": "09:00", "close": "20:00", "closed": False},
            "wednesday": {"open": "09:00", "close": "20:00", "closed": False},
            "thursday": {"open": "09:00", "close": "20:00", "closed": False},
            "friday": {"open": "09:00", "close": "20:00", "closed": False},
            "saturday": {"open": "09:00", "close": "18:00", "closed": False},
            "sunday": {"open": "10:00", "close": "17:00", "closed": False}
        },
        "faqs": [
            {"title": "Cancellation Policy", "category": "Policy", "content": "We require at least 24 hours notice for cancellations to avoid a 50% service cancellation fee."}
        ]
    },
    "barber": {
        "name": "Crown & Blade Barbershop",
        "category": "Barbershop",
        "phone": "+1 (555) 674-8822",
        "address": "150 North High Street, Columbus, OH",
        "receptionist_name": "Marcus",
        "personality": "casual",
        "voice_id": "en-US-GuyNeural",
        "greeting": "Yo! Crown and Blade Barbershop, Marcus speaking. Looking to get a fresh cut, beard trim, or hot towel shave?",
        "avg_ticket": 55.0,
        "services": [
            {"id": "srv-b1", "name": "Executive Fade & Haircut", "duration": 35, "price": 45.0, "description": "Precision fade/taper, scissor work, neck shave and styling product."},
            {"id": "srv-b2", "name": "Beard Sculpting & Hot Towel", "duration": 25, "price": 30.0, "description": "Beard shaping, razor line up, aromatic essential oil hot towel."},
            {"id": "srv-b3", "name": "The King's Cut + Shave Combo", "duration": 60, "price": 70.0, "description": "Full haircut, straight razor shave, facial massage."}
        ],
        "business_hours": {
            "monday": {"open": "09:00", "close": "19:00", "closed": False},
            "tuesday": {"open": "09:00", "close": "19:00", "closed": False},
            "wednesday": {"open": "09:00", "close": "19:00", "closed": False},
            "thursday": {"open": "09:00", "close": "19:00", "closed": False},
            "friday": {"open": "08:00", "close": "19:00", "closed": False},
            "saturday": {"open": "08:00", "close": "18:00", "closed": False},
            "sunday": {"open": "10:00", "close": "16:00", "closed": False}
        },
        "faqs": [
            {"title": "Walk-ins vs Appointments", "category": "General", "content": "Appointments take priority; walk-ins are seated on availability basis."}
        ]
    },
    "law": {
        "name": "Sterling & Vance Law Partners",
        "category": "Law Firm",
        "phone": "+1 (555) 883-4900",
        "address": "100 Pine Street, 28th Floor, San Francisco, CA",
        "receptionist_name": "Arthur",
        "personality": "professional",
        "voice_id": "en-US-GuyNeural",
        "greeting": "Good day. You have reached Sterling and Vance Law Partners. This is Arthur, the firm's AI intake associate. How may we assist with your legal matter today?",
        "avg_ticket": 450.0,
        "services": [
            {"id": "srv-l1", "name": "Initial Case Consultation (Personal Injury)", "duration": 30, "price": 0.0, "description": "Complimentary review of auto accident, slip and fall, or liability claim."},
            {"id": "srv-l2", "name": "Corporate & Contract Review", "duration": 45, "price": 400.0, "description": "Contract negotiation, NDA review, partnership agreement advisory."},
            {"id": "srv-l3", "name": "Estate Planning & Trust Consultation", "duration": 60, "price": 350.0, "description": "Living trusts, wills, powers of attorney, and wealth preservation."}
        ],
        "business_hours": {
            "monday": {"open": "08:30", "close": "18:00", "closed": False},
            "tuesday": {"open": "08:30", "close": "18:00", "closed": False},
            "wednesday": {"open": "08:30", "close": "18:00", "closed": False},
            "thursday": {"open": "08:30", "close": "18:00", "closed": False},
            "friday": {"open": "08:30", "close": "17:30", "closed": False},
            "saturday": {"open": "00:00", "close": "00:00", "closed": True},
            "sunday": {"open": "00:00", "close": "00:00", "closed": True}
        },
        "faqs": [
            {"title": "Confidentiality Notice", "category": "Ethics", "content": "All discussions and information gathered during intake are protected by strict attorney-client privilege."},
            {"title": "Fee Structure", "category": "Billing", "content": "Personal injury cases are handled on a contingency basis (no fee unless we win). Corporate and estate matters are billed hourly or flat fee."}
        ]
    },
    "realestate": {
        "name": "Pinnacle Realty Group",
        "category": "Real Estate Agency",
        "phone": "+1 (555) 771-4200",
        "address": "500 Brickell Avenue, Miami, FL",
        "receptionist_name": "Elena",
        "personality": "warm",
        "voice_id": "en-US-JennyNeural",
        "greeting": "Hello and welcome to Pinnacle Realty Group. I am Elena. Are you interested in touring a listing, getting a free home valuation, or speaking with a buyer's agent?",
        "avg_ticket": 750.0,
        "services": [
            {"id": "srv-re1", "name": "Private Property Tour Booking", "duration": 45, "price": 0.0, "description": "Guided walkthrough of selected residential or luxury condo listings."},
            {"id": "srv-re2", "name": "Seller Home Valuation Consultation", "duration": 30, "price": 0.0, "description": "Comparative market analysis and pricing strategy consultation."},
            {"id": "srv-re3", "name": "First-Time Homebuyer Strategy Session", "duration": 45, "price": 0.0, "description": "Mortgage pre-approval guidance, neighborhood selection and escrow roadmap."}
        ],
        "business_hours": {
            "monday": {"open": "08:00", "close": "20:00", "closed": False},
            "tuesday": {"open": "08:00", "close": "20:00", "closed": False},
            "wednesday": {"open": "08:00", "close": "20:00", "closed": False},
            "thursday": {"open": "08:00", "close": "20:00", "closed": False},
            "friday": {"open": "08:00", "close": "20:00", "closed": False},
            "saturday": {"open": "09:00", "close": "18:00", "closed": False},
            "sunday": {"open": "10:00", "close": "16:00", "closed": False}
        },
        "faqs": [
            {"title": "Luxury Portfolio", "category": "Listings", "content": "We represent exclusive waterfront estates and penthouses across Brickell, Coconut Grove, and Miami Beach."}
        ]
    },
    "hvac": {
        "name": "Titan Air Heating & Cooling",
        "category": "HVAC Services",
        "phone": "+1 (555) 234-9090",
        "address": "330 Industrial Way, Denver, CO",
        "receptionist_name": "Jake",
        "personality": "friendly",
        "voice_id": "en-US-GuyNeural",
        "greeting": "Thanks for calling Titan Air Heating and Cooling! This is Jake. Is your AC or furnace giving you trouble, or do you need annual system maintenance?",
        "avg_ticket": 380.0,
        "services": [
            {"id": "srv-h1", "name": "AC / Furnace Emergency Diagnostic", "duration": 60, "price": 89.0, "description": "Complete diagnostic of compressor, coils, blower motor and thermostat."},
            {"id": "srv-h2", "name": "21-Point HVAC Seasonal Tune-Up", "duration": 60, "price": 129.0, "description": "Filter replacement, freon level check, safety inspections and coil cleaning."},
            {"id": "srv-h3", "name": "New System Replacement Estimate", "duration": 60, "price": 0.0, "description": "Free in-home estimate for heat pumps, central air, or ductless mini-splits."}
        ],
        "business_hours": {
            "monday": {"open": "07:00", "close": "19:00", "closed": False},
            "tuesday": {"open": "07:00", "close": "19:00", "closed": False},
            "wednesday": {"open": "07:00", "close": "19:00", "closed": False},
            "thursday": {"open": "07:00", "close": "19:00", "closed": False},
            "friday": {"open": "07:00", "close": "19:00", "closed": False},
            "saturday": {"open": "08:00", "close": "16:00", "closed": False},
            "sunday": {"open": "09:00", "close": "15:00", "closed": False}
        },
        "faqs": [
            {"title": "24/7 Emergency Service", "category": "Emergency", "content": "We dispatch on-call certified technicians 24 hours a day for winter heat loss or severe summer outages."}
        ]
    },
    "plumbing": {
        "name": "Reliable Flow Plumbing Pros",
        "category": "Plumbing Services",
        "phone": "+1 (555) 554-1188",
        "address": "810 Waterworks Blvd, Phoenix, AZ",
        "receptionist_name": "Dave",
        "personality": "friendly",
        "voice_id": "en-US-GuyNeural",
        "greeting": "Reliable Flow Plumbing, this is Dave. Do you have a water leak, clogged drain, or water heater issue we can dispatch a plumber for?",
        "avg_ticket": 320.0,
        "services": [
            {"id": "srv-p1", "name": "Drain Unclogging & Hydro-Jetting", "duration": 60, "price": 169.0, "description": "Snaking, camera inspection and high-pressure water clearing."},
            {"id": "srv-p2", "name": "Water Heater Repair & Inspection", "duration": 60, "price": 149.0, "description": "Tank and tankless troubleshooting, element replacement, flush."},
            {"id": "srv-p3", "name": "Leak Detection & Pipe Repair", "duration": 90, "price": 220.0, "description": "Acoustic leak locating, copper/PEX repiping and fixture repair."}
        ],
        "business_hours": {
            "monday": {"open": "07:00", "close": "18:00", "closed": False},
            "tuesday": {"open": "07:00", "close": "18:00", "closed": False},
            "wednesday": {"open": "07:00", "close": "18:00", "closed": False},
            "thursday": {"open": "07:00", "close": "18:00", "closed": False},
            "friday": {"open": "07:00", "close": "18:00", "closed": False},
            "saturday": {"open": "08:00", "close": "16:00", "closed": False},
            "sunday": {"open": "00:00", "close": "00:00", "closed": True}
        },
        "faqs": [
            {"title": "Emergency Dispatch Fee", "category": "Pricing", "content": "Standard diagnostic is $89, waived completely if repair is approved."}
        ]
    },
    "roofing": {
        "name": "Apex Shield Roofing & Exteriors",
        "category": "Roofing Company",
        "phone": "+1 (555) 441-3322",
        "address": "900 Ridge Line Road, Atlanta, GA",
        "receptionist_name": "Brooke",
        "personality": "professional",
        "voice_id": "en-US-JennyNeural",
        "greeting": "Thank you for calling Apex Shield Roofing. This is Brooke. Would you like to schedule a free drone roof inspection or storm damage estimate?",
        "avg_ticket": 1200.0,
        "services": [
            {"id": "srv-rf1", "name": "Complimentary Drone Roof Inspection", "duration": 45, "price": 0.0, "description": "High-res drone photography, shingle wear analysis and detailed damage report."},
            {"id": "srv-rf2", "name": "Storm & Hail Insurance Claim Estimate", "duration": 60, "price": 0.0, "description": "Insurance adjuster meeting prep, documentation and replacement quotes."},
            {"id": "srv-rf3", "name": "Roof Leak Emergency Tarping", "duration": 90, "price": 299.0, "description": "Immediate weatherproof tarp installation to prevent interior ceiling damage."}
        ],
        "business_hours": {
            "monday": {"open": "08:00", "close": "18:00", "closed": False},
            "tuesday": {"open": "08:00", "close": "18:00", "closed": False},
            "wednesday": {"open": "08:00", "close": "18:00", "closed": False},
            "thursday": {"open": "08:00", "close": "18:00", "closed": False},
            "friday": {"open": "08:00", "close": "18:00", "closed": False},
            "saturday": {"open": "09:00", "close": "14:00", "closed": False},
            "sunday": {"open": "00:00", "close": "00:00", "closed": True}
        },
        "faqs": [
            {"title": "Warranty Coverage", "category": "Quality", "content": "We are GAF Master Elite certified and offer 50-year non-prorated manufacturer system warranties."}
        ]
    },
    "cleaning": {
        "name": "SparkleCare Commercial & Home",
        "category": "Cleaning Services",
        "phone": "+1 (555) 890-4411",
        "address": "220 Green Street, Seattle, WA",
        "receptionist_name": "Mia",
        "personality": "friendly",
        "voice_id": "en-US-JennyNeural",
        "greeting": "Hello! SparkleCare Cleaning Services, Mia speaking. Are you looking to schedule residential deep cleaning, move-out cleaning, or office maintenance?",
        "avg_ticket": 180.0,
        "services": [
            {"id": "srv-c1", "name": "Residential Deep Cleaning", "duration": 180, "price": 220.0, "description": "Detailed dusting, appliance interiors, baseboards, bathrooms and kitchen sanitization."},
            {"id": "srv-c2", "name": "Move-In / Move-Out Turnover Cleaning", "duration": 240, "price": 295.0, "description": "Full property turnover cleaning ensuring 100% security deposit return."},
            {"id": "srv-c3", "name": "Bi-Weekly Standard Maintenance", "duration": 120, "price": 145.0, "description": "Recurring standard house cleaning, vacuuming, mopping and surface disinfection."}
        ],
        "business_hours": {
            "monday": {"open": "08:00", "close": "18:00", "closed": False},
            "tuesday": {"open": "08:00", "close": "18:00", "closed": False},
            "wednesday": {"open": "08:00", "close": "18:00", "closed": False},
            "thursday": {"open": "08:00", "close": "18:00", "closed": False},
            "friday": {"open": "08:00", "close": "18:00", "closed": False},
            "saturday": {"open": "09:00", "close": "15:00", "closed": False},
            "sunday": {"open": "00:00", "close": "00:00", "closed": True}
        },
        "faqs": [
            {"title": "Eco-Friendly Products", "category": "Safety", "content": "All our cleaning supplies are 100% non-toxic, pet-safe and EPA certified green formulas."}
        ]
    },
    "autorepair": {
        "name": "Precision Auto Masters",
        "category": "Auto Repair",
        "phone": "+1 (555) 762-5500",
        "address": "400 Motor City Way, Detroit, MI",
        "receptionist_name": "Sam",
        "personality": "friendly",
        "voice_id": "en-US-GuyNeural",
        "greeting": "Precision Auto Masters, Sam speaking! Are you bringing your vehicle in for maintenance, brakes, check engine light diagnostics, or tire service?",
        "avg_ticket": 290.0,
        "services": [
            {"id": "srv-a1", "name": "Computer Diagnostic & Check Engine Scan", "duration": 45, "price": 75.0, "description": "OBD-II error code analysis, live engine sensor testing and technician review."},
            {"id": "srv-a2", "name": "Brake Pad & Rotor Replacement", "duration": 90, "price": 320.0, "description": "Ceramic brake pads, rotor resurfacing/replacement, fluid flush."},
            {"id": "srv-a3", "name": "Full Synthetic Oil Change & Multi-Point", "duration": 45, "price": 85.0, "description": "Up to 5 quarts full synthetic oil, OEM filter, 30-point safety check."}
        ],
        "business_hours": {
            "monday": {"open": "07:30", "close": "17:30", "closed": False},
            "tuesday": {"open": "07:30", "close": "17:30", "closed": False},
            "wednesday": {"open": "07:30", "close": "17:30", "closed": False},
            "thursday": {"open": "07:30", "close": "17:30", "closed": False},
            "friday": {"open": "07:30", "close": "17:30", "closed": False},
            "saturday": {"open": "08:00", "close": "14:00", "closed": False},
            "sunday": {"open": "00:00", "close": "00:00", "closed": True}
        },
        "faqs": [
            {"title": "Nationwide Warranty", "category": "Warranty", "content": "All repairs are covered by our 24-Month / 24,000-Mile Peace of Mind nationwide warranty."}
        ]
    },
    "vet": {
        "name": "Paws & Whiskers Animal Hospital",
        "category": "Veterinary Clinic",
        "phone": "+1 (555) 902-8811",
        "address": "150 Oakwood Glen, Portland, OR",
        "receptionist_name": "Emily",
        "personality": "warm",
        "voice_id": "en-US-JennyNeural",
        "greeting": "Thank you for calling Paws and Whiskers Animal Hospital. This is Emily. Is your pet here for an annual wellness exam, vaccinations, or is your furry friend feeling unwell?",
        "avg_ticket": 175.0,
        "services": [
            {"id": "srv-v1", "name": "Comprehensive Pet Wellness Exam", "duration": 30, "price": 75.0, "description": "Full nose-to-tail physical exam, dental check, parasite check and weight tracking."},
            {"id": "srv-v2", "name": "Core Canine / Feline Vaccination Package", "duration": 20, "price": 95.0, "description": "Rabies, DHPP / FVRCP booster vaccines and microchip scanning."},
            {"id": "srv-v3", "name": "Veterinary Dental Cleaning & Polish", "duration": 120, "price": 380.0, "description": "Ultrasonic scaling under safe anesthesia, polishing and fluoride treatment."}
        ],
        "business_hours": {
            "monday": {"open": "08:00", "close": "18:00", "closed": False},
            "tuesday": {"open": "08:00", "close": "18:00", "closed": False},
            "wednesday": {"open": "08:00", "close": "18:00", "closed": False},
            "thursday": {"open": "08:00", "close": "18:00", "closed": False},
            "friday": {"open": "08:00", "close": "18:00", "closed": False},
            "saturday": {"open": "08:30", "close": "15:00", "closed": False},
            "sunday": {"open": "00:00", "close": "00:00", "closed": True}
        },
        "faqs": [
            {"title": "Pet Emergencies", "category": "Emergency", "content": "For critical after-hours emergencies, please contact Portland Veterinary Emergency Center at 555-911-PETS."}
        ]
    }
}

class Database:
    def __init__(self):
        self.users: Dict[str, Dict[str, Any]] = {}
        self.businesses: Dict[str, Dict[str, Any]] = {}
        self.receptionists: Dict[str, Dict[str, Any]] = {}
        self.services: Dict[str, Dict[str, Any]] = {}
        self.staff: Dict[str, Dict[str, Any]] = {}
        self.appointments: Dict[str, Dict[str, Any]] = {}
        self.leads: Dict[str, Dict[str, Any]] = {}
        self.calls: Dict[str, Dict[str, Any]] = {}
        self.knowledge_docs: Dict[str, Dict[str, Any]] = {}
        self.sms_messages: Dict[str, Dict[str, Any]] = {}
        self.plans: Dict[str, Dict[str, Any]] = {
            "starter": {
                "id": "starter",
                "name": "Starter",
                "price": 49.0,
                "interval": "month",
                "included_minutes": 200,
                "phone_numbers": 1,
                "features": ["200 AI Voice Minutes", "1 Dedicated Business Number", "Automated Calendar Booking", "Standard Knowledge Base", "Email Summaries", "Basic Analytics"]
            },
            "growth": {
                "id": "growth",
                "name": "Growth",
                "price": 149.0,
                "interval": "month",
                "included_minutes": 1000,
                "phone_numbers": 2,
                "features": ["1,000 AI Voice Minutes", "2 Dedicated Phone Numbers", "Google & Outlook 2-Way Sync", "Automated SMS Confirmations & Reminders", "Full CRM Lead Pipeline", "Custom Document RAG", "Advanced ROI Analytics", "Call Transfer to Staff"]
            },
            "pro": {
                "id": "pro",
                "name": "Pro Agency",
                "price": 299.0,
                "interval": "month",
                "included_minutes": 3000,
                "phone_numbers": 5,
                "features": ["3,000 AI Voice Minutes", "5 Dedicated Phone Numbers", "Custom AI Neural Voice Cloning", "Multi-Location Support", "Webhook & Zapier Integration", "Dedicated Account Manager", "Priority 24/7 SLA", "Unlimited Knowledge Uploads"]
            }
        }
        self.seed_all()

    def seed_all(self):
        # 1. Super Admin User
        admin_id = "usr_superadmin"
        self.users[admin_id] = {
            "id": admin_id,
            "name": "Alexander Sterling",
            "email": "admin@vocaflow.ai",
            "role": "super_admin",
            "business_id": None,
            "created_at": datetime.now().isoformat()
        }

        # 2. Seed all 13 industries as real multi-tenant businesses
        now = datetime.now()
        for idx, (key, data) in enumerate(INDUSTRY_PRESETS.items()):
            b_id = f"biz_{key}"
            owner_id = f"usr_{key}_owner"

            # User
            self.users[owner_id] = {
                "id": owner_id,
                "name": f"Dr./Mgr. {data['name'].split()[0]} Admin",
                "email": f"owner@{key}demo.com",
                "role": "business_owner",
                "business_id": b_id,
                "created_at": (now - timedelta(days=60 + idx)).isoformat()
            }

            # Business
            self.businesses[b_id] = {
                "id": b_id,
                "name": data["name"],
                "category": data["category"],
                "slug": key,
                "phone": data["phone"],
                "email": f"contact@{key}demo.com",
                "address": data["address"],
                "timezone": "America/New_York",
                "business_hours": data["business_hours"],
                "plan": "growth" if idx % 2 == 0 else "pro",
                "status": "active",
                "ai_minutes_used": 340 + (idx * 65),
                "ai_minutes_limit": 1000 if idx % 2 == 0 else 3000,
                "avg_ticket_value": data["avg_ticket"],
                "calendar_connected": True,
                "calendar_type": "Google Calendar",
                "created_at": (now - timedelta(days=45 + idx)).isoformat()
            }

            # Receptionist
            self.receptionists[b_id] = {
                "business_id": b_id,
                "name": data["receptionist_name"],
                "personality": data["personality"],
                "voice_id": data["voice_id"],
                "voice_speed": 1.0,
                "voice_pitch": "+0Hz",
                "greeting": data["greeting"],
                "fallback_message": "I'm not fully sure about that detail, but I've noted your question and will have our clinic coordinator follow up with you directly.",
                "transfer_phone": "+1 (555) 999-0100",
                "emergency_contact": "+1 (555) 911-0000",
                "enable_sms_confirmation": True,
                "enable_reminders": True,
                "custom_instructions": f"Ensure customers feel respected, calm, and clearly informed about {data['category']} appointments."
            }

            # Staff
            staff_1 = f"stf_{key}_1"
            staff_2 = f"stf_{key}_2"
            self.staff[staff_1] = {
                "id": staff_1,
                "business_id": b_id,
                "name": f"Lead Specialist {data['receptionist_name']}",
                "role": "Senior Provider",
                "email": f"staff1@{key}.com",
                "phone": "+1 (555) 010-0001",
                "active": True
            }
            self.staff[staff_2] = {
                "id": staff_2,
                "business_id": b_id,
                "name": "Coordinator James",
                "role": "Operations Manager",
                "email": f"staff2@{key}.com",
                "phone": "+1 (555) 010-0002",
                "active": True
            }

            # Services
            for srv in data["services"]:
                self.services[srv["id"]] = {**srv, "business_id": b_id}

            # FAQs / Knowledge
            for f_idx, faq in enumerate(data.get("faqs", [])):
                k_id = f"doc_{key}_{f_idx}"
                self.knowledge_docs[k_id] = {
                    "id": k_id,
                    "business_id": b_id,
                    "title": faq["title"],
                    "category": faq["category"],
                    "doc_type": "FAQ",
                    "content": faq["content"],
                    "created_at": (now - timedelta(days=20)).isoformat(),
                    "chunks_count": 2
                }

            # Seed realistic calls & appointments for dental and medical as prime benchmarks
            self._seed_activity_for_biz(b_id, data)

    def _seed_activity_for_biz(self, b_id: str, data: Dict[str, Any]):
        now = datetime.now()
        call_scenarios = [
            {
                "caller": "Samantha Miller",
                "phone": "+1 (555) 301-4499",
                "duration": 142,
                "status": "completed",
                "outcome": "appointment_booked",
                "sentiment": "positive",
                "summary": "Caller wanted to book routine checkup. AI verified availability for tomorrow at 2:00 PM and successfully booked appointment. SMS confirmation sent.",
                "transcript": [
                    {"speaker": "ai", "text": data["greeting"]},
                    {"speaker": "user", "text": "Hi! I'd love to schedule an appointment for tomorrow afternoon if possible."},
                    {"speaker": "ai", "text": "I can certainly help you with that. We have openings tomorrow at 1:30 PM and 3:00 PM. Which one suits you best?"},
                    {"speaker": "user", "text": "3:00 PM works perfectly for me."},
                    {"speaker": "ai", "text": "Awesome! I've reserved 3:00 PM tomorrow for you. May I please have your full name and cell phone number to confirm the booking?"},
                    {"speaker": "user", "text": "Samantha Miller, and my number is 555-301-4499."},
                    {"speaker": "ai", "text": "Thank you, Samantha! Your appointment is confirmed for tomorrow at 3:00 PM. A confirmation text has just been sent to your phone."}
                ],
                "days_ago": 0,
                "hours_ago": 2
            },
            {
                "caller": "David Reynolds",
                "phone": "+1 (555) 819-2041",
                "duration": 98,
                "status": "completed",
                "outcome": "info_request",
                "sentiment": "neutral",
                "summary": "Caller enquired about accepted health insurance plans and parking locations. AI retrieved answers from knowledge base.",
                "transcript": [
                    {"speaker": "ai", "text": data["greeting"]},
                    {"speaker": "user", "text": "Do you accept Delta Dental or Aetna PPO, and is there free parking?"},
                    {"speaker": "ai", "text": "Yes, we accept Delta Dental, Aetna, MetLife, Cigna, and Blue Cross Blue Shield. We also have complimentary patient parking located directly behind our building."},
                    {"speaker": "user", "text": "That's great to hear, thank you so much! I'll call back to book once I check my schedule."},
                    {"speaker": "ai", "text": "You're very welcome! Feel free to call us anytime. Have a wonderful day!"}
                ],
                "days_ago": 1,
                "hours_ago": 4
            },
            {
                "caller": "Marcus Vance",
                "phone": "+1 (555) 604-9912",
                "duration": 185,
                "status": "completed",
                "outcome": "lead_created",
                "sentiment": "positive",
                "summary": "Caller is interested in cosmetic package pricing and financing options. Captured lead into CRM for team callback.",
                "transcript": [
                    {"speaker": "ai", "text": data["greeting"]},
                    {"speaker": "user", "text": "I was looking into your premium cosmetic packages. What kind of payment plans do you offer?"},
                    {"speaker": "ai", "text": "We offer convenient 0% interest monthly financing options. I'd love to have our treatment coordinator send over our comprehensive brochure and pricing guide. May I have your name and email?"},
                    {"speaker": "user", "text": "Marcus Vance, marcus.vance@example.com, phone is 555-604-9912."},
                    {"speaker": "ai", "text": "Thank you Marcus! I've noted your preferences and our coordinator will reach out to you within one business hour."}
                ],
                "days_ago": 1,
                "hours_ago": 6
            },
            {
                "caller": "Emily Watson",
                "phone": "+1 (555) 777-1002",
                "duration": 82,
                "status": "completed",
                "outcome": "appointment_rescheduled",
                "sentiment": "positive",
                "summary": "Caller rescheduled existing appointment from Thursday morning to Friday at 10:30 AM. Updated calendar & sent updated SMS.",
                "transcript": [
                    {"speaker": "ai", "text": data["greeting"]},
                    {"speaker": "user", "text": "Hi, I have an appointment this Thursday but need to push it to Friday morning."},
                    {"speaker": "ai", "text": "No problem Emily! I see your slot. We have Friday morning at 10:30 AM open. Would you like me to move you to that time?"},
                    {"speaker": "user", "text": "Yes please, 10:30 AM Friday is great."},
                    {"speaker": "ai", "text": "All set! You are now confirmed for Friday at 10:30 AM. You will receive an updated text reminder."}
                ],
                "days_ago": 2,
                "hours_ago": 8
            },
            {
                "caller": "Robert Chen",
                "phone": "+1 (555) 912-3344",
                "duration": 65,
                "status": "completed",
                "outcome": "call_transferred",
                "sentiment": "urgent",
                "summary": "Urgent inquiry regarding severe symptoms. AI identified urgency and transferred immediately to on-call supervisor.",
                "transcript": [
                    {"speaker": "ai", "text": data["greeting"]},
                    {"speaker": "user", "text": "I had a procedure yesterday and I'm experiencing severe sudden pain, who can I talk to right now?"},
                    {"speaker": "ai", "text": "I'm very sorry to hear that. I am transferring you directly to our clinical triage supervisor right now. Please hold for one moment."}
                ],
                "days_ago": 3,
                "hours_ago": 11
            }
        ]

        for s in call_scenarios:
            call_id = f"call_{uuid.uuid4().hex[:8]}"
            call_time = now - timedelta(days=s["days_ago"], hours=s["hours_ago"])
            self.calls[call_id] = {
                "id": call_id,
                "business_id": b_id,
                "caller_name": s["caller"],
                "caller_phone": s["phone"],
                "duration": s["duration"],
                "status": s["status"],
                "outcome": s["outcome"],
                "sentiment": s["sentiment"],
                "summary": s["summary"],
                "transcript": s["transcript"],
                "recording_url": f"/api/audio/sample_recording_{s['outcome']}.mp3",
                "created_at": call_time.isoformat()
            }

            if s["outcome"] == "appointment_booked":
                apt_id = f"apt_{uuid.uuid4().hex[:8]}"
                srv_id = data["services"][0]["id"]
                self.appointments[apt_id] = {
                    "id": apt_id,
                    "business_id": b_id,
                    "customer_name": s["caller"],
                    "customer_phone": s["phone"],
                    "customer_email": f"{s['caller'].lower().replace(' ', '.')}@gmail.com",
                    "service_id": srv_id,
                    "service_name": data["services"][0]["name"],
                    "price": data["services"][0]["price"],
                    "date": (now + timedelta(days=1)).strftime("%Y-%m-%d"),
                    "time": "15:00",
                    "status": "confirmed",
                    "booked_by": "AI Receptionist",
                    "notes": "Booked via automated AI phone call. First-time client.",
                    "created_at": call_time.isoformat()
                }

            if s["outcome"] in ["lead_created", "info_request", "appointment_booked"]:
                lead_id = f"lead_{uuid.uuid4().hex[:8]}"
                self.leads[lead_id] = {
                    "id": lead_id,
                    "business_id": b_id,
                    "name": s["caller"],
                    "phone": s["phone"],
                    "email": f"{s['caller'].lower().replace(' ', '.')}@gmail.com",
                    "service_interested": data["services"][0]["name"],
                    "source": "AI Phone Call",
                    "status": "appointment_booked" if s["outcome"] == "appointment_booked" else ("qualified" if s["outcome"] == "lead_created" else "new"),
                    "notes": s["summary"],
                    "estimated_value": data["avg_ticket"],
                    "created_at": call_time.isoformat()
                }

            # SMS records
            sms_id = f"sms_{uuid.uuid4().hex[:8]}"
            self.sms_messages[sms_id] = {
                "id": sms_id,
                "business_id": b_id,
                "recipient_phone": s["phone"],
                "customer_name": s["caller"],
                "type": "booking_confirmation" if s["outcome"] == "appointment_booked" else "followup",
                "message": f"Hi {s['caller']}, your appointment with {data['name']} is confirmed for tomorrow at 3:00 PM. Reply 1 to confirm, 2 to reschedule.",
                "status": "delivered",
                "sent_at": call_time.isoformat()
            }

db = Database()
