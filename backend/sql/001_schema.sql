-- ============================================================
-- Hospital EMR System — PostgreSQL Schema
-- Version: 1.0
-- ============================================================

BEGIN;

-- Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================
-- ENUM TYPES
-- ============================================================

CREATE TYPE user_role AS ENUM ('ADMIN', 'DOCTOR', 'NURSE', 'RECEPTIONIST');
CREATE TYPE bed_status AS ENUM ('AVAILABLE', 'OCCUPIED', 'MAINTENANCE', 'RESERVED');
CREATE TYPE admission_type AS ENUM ('IPD', 'OPD');
CREATE TYPE admission_status AS ENUM ('ACTIVE', 'DISCHARGED', 'TRANSFERRED', 'LAMA');
CREATE TYPE form_status AS ENUM ('DRAFT', 'IN_PROGRESS', 'COMPLETED', 'LOCKED');
CREATE TYPE sync_operation AS ENUM ('CREATE', 'UPDATE', 'DELETE');
CREATE TYPE gender_type AS ENUM ('MALE', 'FEMALE', 'OTHER');

-- ============================================================
-- TABLES
-- ============================================================

-- 1. Users
CREATE TABLE users (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    username        VARCHAR(100) NOT NULL UNIQUE,
    password_hash   TEXT NOT NULL,
    role            user_role NOT NULL DEFAULT 'NURSE',
    entity_id       VARCHAR(100),
    permissions_json JSONB DEFAULT '{}',
    last_login      TIMESTAMPTZ,
    is_active       BOOLEAN NOT NULL DEFAULT true,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Patients
CREATE TABLE patients (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    mrn             VARCHAR(50) NOT NULL UNIQUE,
    name            VARCHAR(255) NOT NULL,
    dob             DATE,
    gender          gender_type,
    phone           VARCHAR(20),
    address_json    JSONB DEFAULT '{}',
    abha_id         VARCHAR(50),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    synced_at       TIMESTAMPTZ,
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Beds
CREATE TABLE beds (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    ward            VARCHAR(100) NOT NULL,
    room            VARCHAR(50) NOT NULL,
    number          VARCHAR(20) NOT NULL,
    status          bed_status NOT NULL DEFAULT 'AVAILABLE',
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (ward, room, number)
);

-- 4. Admissions
CREATE TABLE admissions (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    patient_id      UUID NOT NULL REFERENCES patients(id) ON DELETE RESTRICT,
    bed_id          UUID REFERENCES beds(id) ON DELETE SET NULL,
    doctor_id       UUID REFERENCES users(id) ON DELETE SET NULL,
    type            admission_type NOT NULL DEFAULT 'IPD',
    status          admission_status NOT NULL DEFAULT 'ACTIVE',
    admitted_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    discharged_at   TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Form Templates
CREATE TABLE form_templates (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    form_id         VARCHAR(100) NOT NULL,
    version         INTEGER NOT NULL DEFAULT 1,
    schema_json     JSONB NOT NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (form_id, version)
);

-- 6. Form Instances
CREATE TABLE form_instances (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    form_id         VARCHAR(100) NOT NULL,
    patient_id      UUID NOT NULL REFERENCES patients(id) ON DELETE RESTRICT,
    admission_id    UUID REFERENCES admissions(id) ON DELETE SET NULL,
    values_json     JSONB DEFAULT '{}',
    status          form_status NOT NULL DEFAULT 'DRAFT',
    created_by      UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Scribble Images
CREATE TABLE scribble_images (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    form_instance_id UUID NOT NULL REFERENCES form_instances(id) ON DELETE CASCADE,
    page_no         INTEGER NOT NULL DEFAULT 1,
    png_url         TEXT,
    drawing_data_json JSONB,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Form Locks
CREATE TABLE form_locks (
    form_id         VARCHAR(255) NOT NULL,
    holder_user_id  UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    lock_id         UUID NOT NULL DEFAULT uuid_generate_v4(),
    acquired_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at      TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '5 minutes'),
    PRIMARY KEY (form_id)
);

-- 9. Nursing Notes
CREATE TABLE nursing_notes (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    patient_id      UUID NOT NULL REFERENCES patients(id) ON DELETE RESTRICT,
    nurse_id        UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    note_text       TEXT,
    scribble_ref_id UUID REFERENCES scribble_images(id) ON DELETE SET NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    synced_at       TIMESTAMPTZ
);

-- 10. Prescriptions
CREATE TABLE prescriptions (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    patient_id      UUID NOT NULL REFERENCES patients(id) ON DELETE RESTRICT,
    encounter_id    UUID REFERENCES admissions(id) ON DELETE SET NULL,
    doctor_id       UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    items_json      JSONB NOT NULL DEFAULT '[]',
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. Vitals
CREATE TABLE vitals (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    patient_id      UUID NOT NULL REFERENCES patients(id) ON DELETE RESTRICT,
    recorded_by     UUID REFERENCES users(id) ON DELETE SET NULL,
    recorded_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    bp_sys          SMALLINT,
    bp_dia          SMALLINT,
    pulse           SMALLINT,
    temp            NUMERIC(4,1),
    spo2            SMALLINT,
    weight          NUMERIC(5,1),
    height          NUMERIC(5,1)
);

-- 12. Audit Events
CREATE TABLE audit_events (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    event_type      VARCHAR(100) NOT NULL,
    actor_id        UUID REFERENCES users(id) ON DELETE SET NULL,
    patient_id      UUID REFERENCES patients(id) ON DELETE SET NULL,
    entity_id       VARCHAR(255),
    diff_json       JSONB,
    ip_address      INET,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 13. Sync Queue
CREATE TABLE sync_queue (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    entity_type     VARCHAR(100) NOT NULL,
    entity_id       UUID NOT NULL,
    operation       sync_operation NOT NULL,
    payload_json    JSONB,
    processed       BOOLEAN NOT NULL DEFAULT false,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 14. Drugs
CREATE TABLE drugs (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name            VARCHAR(255) NOT NULL,
    generic_name    VARCHAR(255),
    category        VARCHAR(100),
    dosage_forms    TEXT[],
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 15. Refresh Tokens (for JWT auth)
CREATE TABLE refresh_tokens (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash      TEXT NOT NULL UNIQUE,
    expires_at      TIMESTAMPTZ NOT NULL,
    revoked         BOOLEAN NOT NULL DEFAULT false,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- INDICES
-- ============================================================

-- Users
CREATE INDEX idx_users_username ON users(username);
CREATE INDEX idx_users_role ON users(role);

-- Patients
CREATE INDEX idx_patients_mrn ON patients(mrn);
CREATE INDEX idx_patients_name ON patients USING gin (to_tsvector('english', name));
CREATE INDEX idx_patients_phone ON patients(phone);
CREATE INDEX idx_patients_abha ON patients(abha_id) WHERE abha_id IS NOT NULL;

-- Beds
CREATE INDEX idx_beds_ward ON beds(ward);
CREATE INDEX idx_beds_status ON beds(status);

-- Admissions
CREATE INDEX idx_admissions_patient ON admissions(patient_id);
CREATE INDEX idx_admissions_bed ON admissions(bed_id);
CREATE INDEX idx_admissions_doctor ON admissions(doctor_id);
CREATE INDEX idx_admissions_status ON admissions(status);
CREATE INDEX idx_admissions_admitted_at ON admissions(admitted_at);

-- Form Instances
CREATE INDEX idx_form_instances_patient ON form_instances(patient_id);
CREATE INDEX idx_form_instances_admission ON form_instances(admission_id);
CREATE INDEX idx_form_instances_form_id ON form_instances(form_id);

-- Scribble Images
CREATE INDEX idx_scribble_form_instance ON scribble_images(form_instance_id);

-- Form Locks
CREATE INDEX idx_form_locks_holder ON form_locks(holder_user_id);
CREATE INDEX idx_form_locks_expires ON form_locks(expires_at);

-- Nursing Notes
CREATE INDEX idx_nursing_notes_patient ON nursing_notes(patient_id);
CREATE INDEX idx_nursing_notes_nurse ON nursing_notes(nurse_id);
CREATE INDEX idx_nursing_notes_created ON nursing_notes(created_at);

-- Prescriptions
CREATE INDEX idx_prescriptions_patient ON prescriptions(patient_id);
CREATE INDEX idx_prescriptions_doctor ON prescriptions(doctor_id);

-- Vitals
CREATE INDEX idx_vitals_patient ON vitals(patient_id);
CREATE INDEX idx_vitals_recorded_at ON vitals(recorded_at);

-- Audit Events
CREATE INDEX idx_audit_event_type ON audit_events(event_type);
CREATE INDEX idx_audit_actor ON audit_events(actor_id);
CREATE INDEX idx_audit_patient ON audit_events(patient_id);
CREATE INDEX idx_audit_created ON audit_events(created_at);

-- Sync Queue
CREATE INDEX idx_sync_queue_entity ON sync_queue(entity_type, entity_id);
CREATE INDEX idx_sync_queue_processed ON sync_queue(processed) WHERE processed = false;

-- Drugs
CREATE INDEX idx_drugs_name ON drugs USING gin (to_tsvector('english', name));
CREATE INDEX idx_drugs_generic ON drugs USING gin (to_tsvector('english', generic_name));
CREATE INDEX idx_drugs_category ON drugs(category);

-- Refresh Tokens
CREATE INDEX idx_refresh_tokens_user ON refresh_tokens(user_id);
CREATE INDEX idx_refresh_tokens_expires ON refresh_tokens(expires_at);

-- ============================================================
-- TRIGGER: auto-update updated_at
-- ============================================================

CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_users_updated_at BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_patients_updated_at BEFORE UPDATE ON patients FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_beds_updated_at BEFORE UPDATE ON beds FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_admissions_updated_at BEFORE UPDATE ON admissions FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_form_templates_updated_at BEFORE UPDATE ON form_templates FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_form_instances_updated_at BEFORE UPDATE ON form_instances FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_prescriptions_updated_at BEFORE UPDATE ON prescriptions FOR EACH ROW EXECUTE FUNCTION update_updated_at();

COMMIT;
