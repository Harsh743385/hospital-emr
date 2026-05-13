-- ============================================================
-- Hospital EMR System — Seed Data
-- ============================================================

BEGIN;

-- ============================================================
-- 1. Admin User (password: Admin@123)
-- ============================================================
-- bcrypt hash generated for "Admin@123" with 10 rounds
INSERT INTO users (id, username, password_hash, role, entity_id, permissions_json, is_active)
VALUES (
    'a0000000-0000-0000-0000-000000000001',
    'admin',
    '$2b$10$8K1p/a7TpHvEFJfOU2GKF.GZmHxSEOlGe44GCGAOkYAFPbbeanSAi',
    'ADMIN',
    'ADMIN-001',
    '{
        "patients": ["create", "read", "update", "delete"],
        "admissions": ["create", "read", "update", "delete"],
        "beds": ["create", "read", "update", "delete"],
        "forms": ["create", "read", "update", "delete"],
        "users": ["create", "read", "update", "delete"],
        "audit": ["read"],
        "prescriptions": ["create", "read", "update", "delete"],
        "nursing": ["create", "read", "update", "delete"],
        "vitals": ["create", "read", "update", "delete"],
        "reports": ["read", "export"]
    }',
    true
);

-- Sample Doctor
INSERT INTO users (id, username, password_hash, role, entity_id, permissions_json, is_active)
VALUES (
    'a0000000-0000-0000-0000-000000000002',
    'dr.sharma',
    '$2b$10$8K1p/a7TpHvEFJfOU2GKF.GZmHxSEOlGe44GCGAOkYAFPbbeanSAi',
    'DOCTOR',
    'DOC-001',
    '{
        "patients": ["create", "read", "update"],
        "admissions": ["create", "read", "update"],
        "beds": ["read"],
        "forms": ["create", "read", "update"],
        "prescriptions": ["create", "read", "update"],
        "vitals": ["read"],
        "reports": ["read", "export"]
    }',
    true
);

-- Sample Nurse
INSERT INTO users (id, username, password_hash, role, entity_id, permissions_json, is_active)
VALUES (
    'a0000000-0000-0000-0000-000000000003',
    'nurse.priya',
    '$2b$10$8K1p/a7TpHvEFJfOU2GKF.GZmHxSEOlGe44GCGAOkYAFPbbeanSAi',
    'NURSE',
    'NRS-001',
    '{
        "patients": ["read"],
        "admissions": ["read"],
        "beds": ["read"],
        "forms": ["read"],
        "nursing": ["create", "read", "update"],
        "vitals": ["create", "read", "update"]
    }',
    true
);

-- Sample Receptionist
INSERT INTO users (id, username, password_hash, role, entity_id, permissions_json, is_active)
VALUES (
    'a0000000-0000-0000-0000-000000000004',
    'reception.anita',
    '$2b$10$8K1p/a7TpHvEFJfOU2GKF.GZmHxSEOlGe44GCGAOkYAFPbbeanSAi',
    'RECEPTIONIST',
    'REC-001',
    '{
        "patients": ["create", "read"],
        "admissions": ["create", "read"],
        "beds": ["read"]
    }',
    true
);

-- ============================================================
-- 2. Beds — 20 beds across 4 wards (5 per ward)
-- ============================================================

-- General Ward (GEN)
INSERT INTO beds (id, ward, room, number, status) VALUES
    ('b0000000-0000-0000-0000-000000000001', 'General Ward', '101', 'GEN-101-A', 'AVAILABLE'),
    ('b0000000-0000-0000-0000-000000000002', 'General Ward', '101', 'GEN-101-B', 'AVAILABLE'),
    ('b0000000-0000-0000-0000-000000000003', 'General Ward', '102', 'GEN-102-A', 'AVAILABLE'),
    ('b0000000-0000-0000-0000-000000000004', 'General Ward', '102', 'GEN-102-B', 'AVAILABLE'),
    ('b0000000-0000-0000-0000-000000000005', 'General Ward', '103', 'GEN-103-A', 'MAINTENANCE');

-- ICU
INSERT INTO beds (id, ward, room, number, status) VALUES
    ('b0000000-0000-0000-0000-000000000006', 'ICU', '201', 'ICU-201-A', 'AVAILABLE'),
    ('b0000000-0000-0000-0000-000000000007', 'ICU', '201', 'ICU-201-B', 'AVAILABLE'),
    ('b0000000-0000-0000-0000-000000000008', 'ICU', '202', 'ICU-202-A', 'AVAILABLE'),
    ('b0000000-0000-0000-0000-000000000009', 'ICU', '202', 'ICU-202-B', 'AVAILABLE'),
    ('b0000000-0000-0000-0000-000000000010', 'ICU', '203', 'ICU-203-A', 'AVAILABLE');

-- Pediatrics
INSERT INTO beds (id, ward, room, number, status) VALUES
    ('b0000000-0000-0000-0000-000000000011', 'Pediatrics', '301', 'PED-301-A', 'AVAILABLE'),
    ('b0000000-0000-0000-0000-000000000012', 'Pediatrics', '301', 'PED-301-B', 'AVAILABLE'),
    ('b0000000-0000-0000-0000-000000000013', 'Pediatrics', '302', 'PED-302-A', 'AVAILABLE'),
    ('b0000000-0000-0000-0000-000000000014', 'Pediatrics', '302', 'PED-302-B', 'AVAILABLE'),
    ('b0000000-0000-0000-0000-000000000015', 'Pediatrics', '303', 'PED-303-A', 'AVAILABLE');

-- Maternity
INSERT INTO beds (id, ward, room, number, status) VALUES
    ('b0000000-0000-0000-0000-000000000016', 'Maternity', '401', 'MAT-401-A', 'AVAILABLE'),
    ('b0000000-0000-0000-0000-000000000017', 'Maternity', '401', 'MAT-401-B', 'AVAILABLE'),
    ('b0000000-0000-0000-0000-000000000018', 'Maternity', '402', 'MAT-402-A', 'AVAILABLE'),
    ('b0000000-0000-0000-0000-000000000019', 'Maternity', '402', 'MAT-402-B', 'AVAILABLE'),
    ('b0000000-0000-0000-0000-000000000020', 'Maternity', '403', 'MAT-403-A', 'AVAILABLE');

-- ============================================================
-- 3. Discharge Summary Form Template (v1)
-- ============================================================

INSERT INTO form_templates (id, form_id, version, schema_json) VALUES (
    'f0000000-0000-0000-0000-000000000001',
    'discharge_summary_v1',
    1,
    '{
        "formId": "discharge_summary_v1",
        "title": "Discharge Summary",
        "version": 1,
        "sections": [
            {
                "id": "patient_info",
                "title": "Patient Information",
                "fields": [
                    {"id": "patient_name", "label": "Patient Name", "type": "text", "required": true, "readOnly": true},
                    {"id": "mrn", "label": "MRN", "type": "text", "required": true, "readOnly": true},
                    {"id": "age_sex", "label": "Age / Sex", "type": "text", "required": true},
                    {"id": "admission_date", "label": "Date of Admission", "type": "date", "required": true},
                    {"id": "discharge_date", "label": "Date of Discharge", "type": "date", "required": true},
                    {"id": "ward_bed", "label": "Ward / Bed", "type": "text"},
                    {"id": "consultant", "label": "Consultant", "type": "text", "required": true}
                ]
            },
            {
                "id": "diagnosis",
                "title": "Diagnosis",
                "fields": [
                    {"id": "primary_diagnosis", "label": "Primary Diagnosis", "type": "textarea", "required": true},
                    {"id": "secondary_diagnosis", "label": "Secondary Diagnosis", "type": "textarea"},
                    {"id": "icd_codes", "label": "ICD-10 Codes", "type": "tags"}
                ]
            },
            {
                "id": "clinical_summary",
                "title": "Clinical Summary",
                "fields": [
                    {"id": "chief_complaints", "label": "Chief Complaints", "type": "textarea", "required": true},
                    {"id": "history_of_illness", "label": "History of Present Illness", "type": "textarea"},
                    {"id": "past_history", "label": "Past Medical History", "type": "textarea"},
                    {"id": "family_history", "label": "Family History", "type": "textarea"},
                    {"id": "examination_findings", "label": "Examination Findings", "type": "textarea"},
                    {"id": "investigation_results", "label": "Investigation Results", "type": "textarea"}
                ]
            },
            {
                "id": "treatment",
                "title": "Treatment Given",
                "fields": [
                    {"id": "treatment_given", "label": "Treatment Given", "type": "textarea", "required": true},
                    {"id": "procedures_done", "label": "Procedures Done", "type": "textarea"},
                    {"id": "operative_notes", "label": "Operative Notes", "type": "textarea"}
                ]
            },
            {
                "id": "discharge_details",
                "title": "Discharge Details",
                "fields": [
                    {"id": "condition_at_discharge", "label": "Condition at Discharge", "type": "select", "options": ["Improved", "Unchanged", "Deteriorated", "LAMA", "Expired"], "required": true},
                    {"id": "discharge_medications", "label": "Discharge Medications", "type": "medication_list"},
                    {"id": "follow_up_date", "label": "Follow-up Date", "type": "date"},
                    {"id": "follow_up_instructions", "label": "Follow-up Instructions", "type": "textarea"},
                    {"id": "diet_advice", "label": "Diet Advice", "type": "textarea"},
                    {"id": "activity_restrictions", "label": "Activity Restrictions", "type": "textarea"},
                    {"id": "emergency_instructions", "label": "Emergency Instructions", "type": "textarea"}
                ]
            },
            {
                "id": "signatures",
                "title": "Signatures",
                "fields": [
                    {"id": "doctor_signature", "label": "Doctor Signature", "type": "scribble", "required": true},
                    {"id": "doctor_name", "label": "Doctor Name", "type": "text", "required": true},
                    {"id": "doctor_registration", "label": "Registration No.", "type": "text"}
                ]
            }
        ],
        "metadata": {
            "printLayout": "A4",
            "headerTemplate": "hospital_default",
            "footerTemplate": "hospital_default",
            "supportsScribble": true,
            "maxScribblePages": 5
        }
    }'
);

-- ============================================================
-- 4. Sample Drugs
-- ============================================================

INSERT INTO drugs (name, generic_name, category, dosage_forms) VALUES
    ('Paracetamol 500mg', 'Acetaminophen', 'Analgesic', ARRAY['Tablet', 'Syrup', 'IV']),
    ('Amoxicillin 500mg', 'Amoxicillin', 'Antibiotic', ARRAY['Capsule', 'Syrup']),
    ('Omeprazole 20mg', 'Omeprazole', 'Antacid', ARRAY['Capsule', 'IV']),
    ('Metformin 500mg', 'Metformin', 'Antidiabetic', ARRAY['Tablet']),
    ('Amlodipine 5mg', 'Amlodipine', 'Antihypertensive', ARRAY['Tablet']),
    ('Ciprofloxacin 500mg', 'Ciprofloxacin', 'Antibiotic', ARRAY['Tablet', 'IV']),
    ('Pantoprazole 40mg', 'Pantoprazole', 'Antacid', ARRAY['Tablet', 'IV']),
    ('Ceftriaxone 1g', 'Ceftriaxone', 'Antibiotic', ARRAY['IV', 'IM']),
    ('Ondansetron 4mg', 'Ondansetron', 'Antiemetic', ARRAY['Tablet', 'IV']),
    ('Insulin Glargine', 'Insulin Glargine', 'Antidiabetic', ARRAY['SC Injection']),
    ('Atorvastatin 10mg', 'Atorvastatin', 'Lipid Lowering', ARRAY['Tablet']),
    ('Aspirin 75mg', 'Acetylsalicylic Acid', 'Antiplatelet', ARRAY['Tablet']),
    ('Tramadol 50mg', 'Tramadol', 'Analgesic', ARRAY['Tablet', 'IV']),
    ('Diclofenac 50mg', 'Diclofenac', 'NSAID', ARRAY['Tablet', 'IM', 'Gel']),
    ('Ranitidine 150mg', 'Ranitidine', 'Antacid', ARRAY['Tablet', 'IV']);

COMMIT;
