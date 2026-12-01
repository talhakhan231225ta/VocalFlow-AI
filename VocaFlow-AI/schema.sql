-- ==========================================================
-- VocaFlow AI - Production Multi-Tenant PostgreSQL Schema
-- Includes Tenant Isolation, Vector Search (pgvector), and Auditing
-- ==========================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "vector";

-- Enum Types
CREATE TYPE user_role AS ENUM ('super_admin', 'business_owner', 'staff');
CREATE TYPE subscription_plan AS ENUM ('starter', 'growth', 'pro', 'enterprise');
CREATE TYPE subscription_status AS ENUM ('trialing', 'active', 'past_due', 'canceled');
CREATE TYPE call_outcome AS ENUM (
    'appointment_booked', 'appointment_rescheduled', 'appointment_cancelled',
    'lead_created', 'info_request', 'call_transferred', 'voicemail', 'spam', 'other'
);
CREATE TYPE call_status AS ENUM ('ringing', 'in_progress', 'completed', 'failed', 'missed');
CREATE TYPE lead_status AS ENUM ('new', 'contacted', 'qualified', 'appointment_booked', 'won', 'lost');
CREATE TYPE personality_type AS ENUM ('professional', 'friendly', 'warm', 'casual', 'luxury', 'medical_professional');

-- 1. Businesses (Tenants)
CREATE TABLE businesses (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    category VARCHAR(100) NOT NULL,
    slug VARCHAR(100) UNIQUE NOT NULL,
    phone VARCHAR(50) NOT NULL,
    email VARCHAR(255) NOT NULL,
    address TEXT,
    timezone VARCHAR(50) DEFAULT 'America/New_York',
    business_hours JSONB NOT NULL DEFAULT '{}'::jsonb,
    avg_ticket_value DECIMAL(10, 2) DEFAULT 150.00,
    calendar_connected BOOLEAN DEFAULT FALSE,
    calendar_type VARCHAR(50) DEFAULT 'google_calendar',
    calendar_credentials JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 2. Users & Memberships
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role user_role DEFAULT 'business_owner',
    avatar_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE business_members (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role user_role NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (business_id, user_id)
);

-- 3. Subscriptions & Billing
CREATE TABLE subscriptions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    stripe_customer_id VARCHAR(255),
    stripe_subscription_id VARCHAR(255),
    plan subscription_plan DEFAULT 'starter',
    status subscription_status DEFAULT 'trialing',
    included_minutes INT DEFAULT 200,
    used_minutes INT DEFAULT 0,
    trial_ends_at TIMESTAMP WITH TIME ZONE,
    current_period_start TIMESTAMP WITH TIME ZONE,
    current_period_end TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 4. Dedicated Phone Numbers
CREATE TABLE phone_numbers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    phone_number VARCHAR(50) UNIQUE NOT NULL,
    provider VARCHAR(50) DEFAULT 'twilio',
    sid VARCHAR(255),
    forward_to VARCHAR(50),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 5. AI Receptionist Configurations
CREATE TABLE ai_receptionists (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    business_id UUID UNIQUE NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL DEFAULT 'Sarah',
    personality personality_type DEFAULT 'friendly',
    voice_id VARCHAR(100) DEFAULT 'en-US-JennyNeural',
    voice_speed DECIMAL(3, 2) DEFAULT 1.00,
    voice_pitch VARCHAR(20) DEFAULT '+0Hz',
    greeting TEXT NOT NULL,
    fallback_message TEXT NOT NULL,
    transfer_phone VARCHAR(50),
    emergency_contact VARCHAR(50),
    enable_sms_confirmation BOOLEAN DEFAULT TRUE,
    enable_reminders BOOLEAN DEFAULT TRUE,
    custom_instructions TEXT,
    dynamic_system_prompt TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 6. Services & Catalog
CREATE TABLE services (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    price DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    duration_minutes INT NOT NULL DEFAULT 30,
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 7. Staff Members
CREATE TABLE staff (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    role VARCHAR(100),
    email VARCHAR(255),
    phone VARCHAR(50),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 8. Appointments & Bookings
CREATE TABLE appointments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    service_id UUID REFERENCES services(id) ON DELETE SET NULL,
    staff_id UUID REFERENCES staff(id) ON DELETE SET NULL,
    customer_name VARCHAR(255) NOT NULL,
    customer_phone VARCHAR(50) NOT NULL,
    customer_email VARCHAR(255),
    appointment_date DATE NOT NULL,
    appointment_time TIME NOT NULL,
    status VARCHAR(50) DEFAULT 'confirmed',
    booked_by VARCHAR(50) DEFAULT 'AI Receptionist',
    notes TEXT,
    google_event_id VARCHAR(255),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 9. CRM Leads
CREATE TABLE leads (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    phone VARCHAR(50) NOT NULL,
    email VARCHAR(255),
    service_interested VARCHAR(255),
    source VARCHAR(100) DEFAULT 'AI Phone Call',
    status lead_status DEFAULT 'new',
    notes TEXT,
    estimated_value DECIMAL(10, 2) DEFAULT 150.00,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 10. Calls & Audio Recordings
CREATE TABLE calls (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    caller_name VARCHAR(255) DEFAULT 'Caller',
    caller_phone VARCHAR(50) NOT NULL,
    duration_seconds INT DEFAULT 0,
    status call_status DEFAULT 'completed',
    outcome call_outcome DEFAULT 'info_request',
    sentiment VARCHAR(50) DEFAULT 'neutral',
    summary TEXT,
    recording_url TEXT,
    transcript JSONB DEFAULT '[]'::jsonb,
    twilio_call_sid VARCHAR(255),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 11. Knowledge Base & Vector Documents (RAG)
CREATE TABLE knowledge_documents (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    category VARCHAR(100) DEFAULT 'General',
    doc_type VARCHAR(50) DEFAULT 'FAQ',
    content TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE knowledge_chunks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    document_id UUID NOT NULL REFERENCES knowledge_documents(id) ON DELETE CASCADE,
    chunk_index INT NOT NULL,
    content TEXT NOT NULL,
    embedding vector(1536), -- OpenAI text-embedding-3-small vector representation
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Index for Fast Semantic Vector Search (pgvector HNSW)
CREATE INDEX IF NOT EXISTS knowledge_chunks_embedding_idx 
ON knowledge_chunks USING hnsw (embedding vector_cosine_ops);

-- 12. SMS Logs & Automation
CREATE TABLE sms_messages (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    recipient_phone VARCHAR(50) NOT NULL,
    customer_name VARCHAR(255),
    type VARCHAR(50) DEFAULT 'manual',
    message TEXT NOT NULL,
    status VARCHAR(50) DEFAULT 'delivered',
    twilio_message_sid VARCHAR(255),
    sent_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for Tenant Isolation & Fast Lookups
CREATE INDEX idx_business_calls ON calls (business_id, created_at DESC);
CREATE INDEX idx_business_appointments ON appointments (business_id, appointment_date, appointment_time);
CREATE INDEX idx_business_leads ON leads (business_id, status);
CREATE INDEX idx_business_sms ON sms_messages (business_id, sent_at DESC);
