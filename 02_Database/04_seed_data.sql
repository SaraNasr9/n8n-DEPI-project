-- =====================================================================
-- 04_seed_data.sql  -  FICTIONAL demo clinic (no real patient data)
-- Run as clinic_owner on clinic_app. Re-running resets catalogue data.
-- AFTER RUNNING: change the e-mail addresses and the staff password
-- (see "Required changes" at the bottom).
-- =====================================================================
BEGIN;

INSERT INTO app.clinic (id, name, timezone, address, phone, email, map_url, opening_hours_text, policies_text,
  emergency_number, emergency_message, staff_alert_email, manager_email, google_calendar_id, public_base_url, allowed_origins)
VALUES (1, 'Nile Family Clinic (Demo)', 'Africa/Cairo',
  '12 Example St., Dokki, Giza, Egypt', '+20 2 0000 0000', 'clinic@example.com',
  'https://maps.google.com/?q=Dokki+Giza',
  'Sunday-Thursday 09:00-17:00, Saturday 10:00-14:00, Friday closed',
  'Please arrive 10 minutes early. Changes and cancellations are possible up to 2 hours before the appointment through the website; otherwise call the clinic.',
  '123',
  'If this is an emergency, call the ambulance on 123 immediately or go to the nearest emergency department. Our staff have been notified and will contact you.',
  'staff-alerts@example.com', 'manager@example.com', 'CHANGE_ME_CALENDAR@group.calendar.google.com',
  'http://localhost:8080', ARRAY['http://localhost:8080'])
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name;

DELETE FROM app.doctor_services; DELETE FROM app.working_hours; DELETE FROM app.faq_items;

INSERT INTO app.doctors (id, full_name, specialty, bio) VALUES
 ('11111111-1111-4111-8111-111111111111','Dr. Mona Hassan','General Practice','Family medicine and routine check-ups.'),
 ('22222222-2222-4222-8222-222222222222','Dr. Karim Adel','Dermatology','Skin consultations and follow-ups.'),
 ('33333333-3333-4333-8333-333333333333','Dr. Sara Nabil','Dentistry','General dentistry and cleaning.')
ON CONFLICT (id) DO UPDATE SET full_name = EXCLUDED.full_name, specialty = EXCLUDED.specialty, bio = EXCLUDED.bio, active = true;

INSERT INTO app.services (id, name, description, price, duration_minutes, preparation) VALUES
 ('aaaaaaaa-0000-4000-8000-000000000001','General Consultation','Consultation with a general practitioner.',300,30,'Bring any previous test results and your current medication list.'),
 ('aaaaaaaa-0000-4000-8000-000000000002','Follow-up Visit','Follow-up within 14 days of a previous visit.',150,15,'None.'),
 ('aaaaaaaa-0000-4000-8000-000000000003','Dermatology Consultation','Skin, hair and nail consultation.',450,30,'Do not apply creams or make-up on the affected area on the day of the visit.'),
 ('aaaaaaaa-0000-4000-8000-000000000004','Dental Cleaning','Scaling and polishing.',600,60,'Brush your teeth before the visit.')
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, price = EXCLUDED.price, duration_minutes = EXCLUDED.duration_minutes,
  preparation = EXCLUDED.preparation, description = EXCLUDED.description, active = true;

INSERT INTO app.doctor_services VALUES
 ('11111111-1111-4111-8111-111111111111','aaaaaaaa-0000-4000-8000-000000000001'),
 ('11111111-1111-4111-8111-111111111111','aaaaaaaa-0000-4000-8000-000000000002'),
 ('22222222-2222-4222-8222-222222222222','aaaaaaaa-0000-4000-8000-000000000003'),
 ('22222222-2222-4222-8222-222222222222','aaaaaaaa-0000-4000-8000-000000000002'),
 ('33333333-3333-4333-8333-333333333333','aaaaaaaa-0000-4000-8000-000000000004');

-- weekday: 0=Sunday ... 6=Saturday. Sun-Thu 09-17 for all, Saturday 10-14 for Dr. Mona.
INSERT INTO app.working_hours (doctor_id, weekday, start_time, end_time)
SELECT d.id, w, '09:00', '17:00' FROM app.doctors d CROSS JOIN generate_series(0,4) w;
INSERT INTO app.working_hours (doctor_id, weekday, start_time, end_time)
VALUES ('11111111-1111-4111-8111-111111111111', 6, '10:00', '14:00');

INSERT INTO app.faq_items (question, answer, category, sort_order) VALUES
 ('Where is the clinic?', '12 Example St., Dokki, Giza. Parking is available on the side street.', 'location', 1),
 ('What are your opening hours?', 'Sunday to Thursday 09:00-17:00, Saturday 10:00-14:00. Closed on Friday.', 'hours', 2),
 ('How much is a consultation?', 'General consultation 300 EGP, follow-up 150 EGP, dermatology 450 EGP, dental cleaning 600 EGP.', 'prices', 3),
 ('Which payment methods do you accept?', 'Cash and cards at the reception.', 'prices', 4),
 ('How do I prepare for my visit?', 'Each service has its own preparation instructions, shown when you book and in your reminder e-mail.', 'preparation', 5),
 ('Can I cancel or change my appointment?', 'Yes, from "My appointments" or the chat assistant up to 2 hours before the visit. Later changes: please call the clinic.', 'policy', 6);

-- Demo users. SECURITY FIX (F-01): no known passwords in source control.
-- Each account gets a random, unknown password. db-init.sh then sets the staff password from STAFF_PASSWORD in .env.
-- To use a demo patient, set its password yourself (see the UPDATE example at the bottom of this file).
INSERT INTO app.users (email, full_name, phone, password_hash, role, consent_at) VALUES
 ('staff@clinic.local',     'Reception Staff',       '+20 100 000 0001', crypt(encode(gen_random_bytes(24),'hex'), gen_salt('bf',10)), 'staff',   now()),
 ('patient@clinic.local',   'Demo Patient',          '+20 100 000 0002', crypt(encode(gen_random_bytes(24),'hex'), gen_salt('bf',10)), 'patient', now()),
 ('omared12zxs23@gmail.com', 'أحمد علي (Ahmed Ali)',  '+20 102 345 6789', crypt(encode(gen_random_bytes(24),'hex'), gen_salt('bf',10)), 'patient', now())
ON CONFLICT ((lower(email))) DO NOTHING;

COMMIT;

-- ---------------------------------------------------------------------
-- Required changes (run as clinic_owner, replace the values):
--   UPDATE app.clinic SET staff_alert_email = 'your-team-inbox@gmail.com',
--                         manager_email     = 'manager-inbox@gmail.com',
--                         google_calendar_id = 'your.account@gmail.com', -- or xxx@group.calendar.google.com (must look like an e-mail; n8n rejects 'primary')
--                         public_base_url    = 'https://your-domain', -- where the website is served
--                         allowed_origins    = ARRAY['https://your-domain'];
--   UPDATE app.users SET password_hash = crypt('NEW-STRONG-PASSWORD', gen_salt('bf',10))
--    WHERE email = 'staff@clinic.local';
-- For fast reminder testing you may temporarily shorten the offsets, e.g.:
--   UPDATE app.clinic SET min_lead_minutes = 5, reminder1_minutes = 20, confirm_request_minutes = 15, reminder2_minutes = 10;
-- ---------------------------------------------------------------------
