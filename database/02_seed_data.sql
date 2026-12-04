-- =============================================================================
-- UniSmart - Données de démonstration réalistes
-- Mot de passe commun pour les comptes de démo : UniSmart2026!
-- (Les mots de passe sont aussi vérifiés/initialisés au démarrage si besoin)
-- =============================================================================

SET NAMES utf8mb4;

USE unismart_db;

-- Rôles
INSERT INTO roles (id, name, description) VALUES
(1, 'ADMIN', 'Administrateur global de la plateforme universitaire'),
(2, 'TEACHER', 'Enseignant chercheur ou vacataire'),
(3, 'STUDENT', 'Étudiant inscrit à l''université'),
(4, 'ADMIN_STAFF', 'Responsable administratif traitant les démarches');

-- Utilisateurs (hash BCrypt de "UniSmart2026!")
INSERT INTO users (id, email, password_hash, first_name, last_name, phone, active) VALUES
(1, 'admin@unismart.edu', '$2a$12$GmpLeXwj8dj8MCrTsh83weuiPL3Jyn9H8Z39d1NycKAf5J3v3051K', 'Karim', 'Benali', '+212600000001', TRUE),
(2, 'staff@unismart.edu', '$2a$12$GmpLeXwj8dj8MCrTsh83weuiPL3Jyn9H8Z39d1NycKAf5J3v3051K', 'Salma', 'El Amrani', '+212600000002', TRUE),
(3, 'prof.mansouri@unismart.edu', '$2a$12$GmpLeXwj8dj8MCrTsh83weuiPL3Jyn9H8Z39d1NycKAf5J3v3051K', 'Youssef', 'Mansouri', '+212600000003', TRUE),
(4, 'prof.bennani@unismart.edu', '$2a$12$GmpLeXwj8dj8MCrTsh83weuiPL3Jyn9H8Z39d1NycKAf5J3v3051K', 'Nadia', 'Bennani', '+212600000004', TRUE),
(5, 'lina.alami@unismart.edu', '$2a$12$GmpLeXwj8dj8MCrTsh83weuiPL3Jyn9H8Z39d1NycKAf5J3v3051K', 'Lina', 'Alami', '+212600000005', TRUE),
(6, 'omar.tazi@unismart.edu', '$2a$12$GmpLeXwj8dj8MCrTsh83weuiPL3Jyn9H8Z39d1NycKAf5J3v3051K', 'Omar', 'Tazi', '+212600000006', TRUE),
(7, 'sara.idrissi@unismart.edu', '$2a$12$GmpLeXwj8dj8MCrTsh83weuiPL3Jyn9H8Z39d1NycKAf5J3v3051K', 'Sara', 'Idrissi', '+212600000007', TRUE),
(8, 'ali.abdelhedi@unismart.edu', '$2a$12$GmpLeXwj8dj8MCrTsh83weuiPL3Jyn9H8Z39d1NycKAf5J3v3051K', 'Ali', 'Abdelhedi', NULL, TRUE),
(9, 'hela.trabelsi@unismart.edu', '$2a$12$GmpLeXwj8dj8MCrTsh83weuiPL3Jyn9H8Z39d1NycKAf5J3v3051K', 'Hela', 'Trabelsi', NULL, TRUE),
(10, 'malak@gmail.com', '$2a$12$GmpLeXwj8dj8MCrTsh83weuiPL3Jyn9H8Z39d1NycKAf5J3v3051K', 'ben slim', 'malak', NULL, TRUE);

INSERT INTO user_roles (user_id, role_id) VALUES
(1, 1),
(2, 4),
(3, 2),
(4, 2),
(5, 3),
(6, 3),
(7, 3),
(8, 2),
(9, 2),
(10, 3);

-- Départements
INSERT INTO departments (id, code, name, description) VALUES
(1, 'INFO', 'Informatique & Systèmes Distribués', 'Génie logiciel, Architecture SOA, IA et Réseaux'),
(2, 'MATH', 'Mathématiques Appliquées', 'Analyse numérique, Statistiques et Recherche Opérationnelle');

-- Classes
INSERT INTO school_classes (id, code, name, academic_level, academic_year, department_id) VALUES
(1, 'GL-L3', 'Licence 3 Génie Logiciel', 'L3', '2025-2026', 1),
(2, 'SOA-M1', 'Master 1 Architecture SOA & Cloud', 'M1', '2025-2026', 1),
(3, 'MA-L3', 'Licence 3 Mathématiques Appliquées', 'L3', '2025-2026', 2);

-- Enseignants
INSERT INTO teachers (id, user_id, employee_code, grade, specialization, department_id) VALUES
(1, 3, 'ENS-2021-01', 'Professeur Habilité', 'Architecture SOA & Services Web', 1),
(2, 4, 'ENS-2022-07', 'Maître de Conférences', 'Algorithmique & Bases de Données', 1),
(3, 8, 'ENS-7253', 'Maître de Conférences', 'Sécurité Informatique', 1),
(4, 9, 'ENS-92760', 'Maître de Conférences', 'Java', 1);

-- Étudiants
INSERT INTO students (id, user_id, student_number, birth_date, class_id, is_tutor, tutor_bio, tutor_rating_avg, academic_status) VALUES
(1, 5, 'ETU-2025-101', '2004-05-14', 1, TRUE, 'Tutrice en Java, XML et Architecture SOA (moyenne 17/20).', 4.80, 'EXCELLENT'),
(2, 6, 'ETU-2025-102', '2004-09-22', 1, FALSE, NULL, 0.00, 'AT_RISK'),
(3, 7, 'ETU-2025-103', '2003-11-08', 2, TRUE, 'Tutrice en Bases de Données et JAX-RS.', 4.50, 'REGULAR'),
(4, 10, 'ETU-230712', NULL, 2, FALSE, NULL, 0.00, 'REGULAR');

-- Matières
INSERT INTO courses (id, code, title, description, credits, coefficient, semester, department_id) VALUES
(1, 'SOA-301', 'Architecture SOA et Services Web', 'XML, XSD, XPath, SOAP/WSDL et REST/JAX-RS', 5, 2.00, 1, 1),
(2, 'JAVA-302', 'Programmation Java Avancée', 'Jakarta EE, JPA/Hibernate et Design Patterns', 5, 2.00, 1, 1),
(3, 'BDD-303', 'Bases de Données Avancées', 'Modélisation relationnelle, SQL et optimisation', 4, 1.50, 1, 1),
(4, 'SEC-304', 'Sécurité', 'Sécurité informatique et bonnes pratiques', 4, 1.00, 1, 1);

INSERT INTO teacher_courses (teacher_id, course_id) VALUES
(1, 1),
(2, 3),
(3, 4),
(4, 2);

-- Inscriptions
INSERT INTO enrollments (id, student_id, course_id, academic_year, enrolled_at, status) VALUES
(1, 1, 1, '2025-2026', '2025-09-15', 'ACTIVE'),
(2, 1, 2, '2025-2026', '2025-09-15', 'ACTIVE'),
(3, 1, 3, '2025-2026', '2025-09-15', 'ACTIVE'),
(4, 2, 1, '2025-2026', '2025-09-15', 'ACTIVE'),
(5, 2, 2, '2025-2026', '2025-09-15', 'ACTIVE'),
(6, 2, 3, '2025-2026', '2025-09-15', 'ACTIVE'),
(7, 3, 1, '2025-2026', '2025-09-15', 'ACTIVE'),
(8, 4, 1, '2025-2026', '2025-09-15', 'ACTIVE'),
(9, 4, 2, '2025-2026', '2025-09-15', 'ACTIVE'),
(10, 4, 3, '2025-2026', '2025-09-15', 'ACTIVE'),
(11, 4, 4, '2025-2026', '2025-09-15', 'ACTIVE');

-- Notes
INSERT INTO grades (enrollment_id, evaluation_type, score, weight, graded_at, comment, recorded_by_teacher_id) VALUES
(1, 'DS', 17.50, 0.40, '2025-10-20', 'Très bonne maîtrise SOAP/XML', 1),
(1, 'EXAM', 16.50, 0.60, '2025-11-18', 'Excellent travail', 1),
(2, 'DS', 16.00, 0.40, '2025-10-22', 'Bon niveau Java', 4),
(3, 'DS', 15.50, 0.50, '2025-10-25', 'Solide en SQL', 2),
(4, 'DS', 9.00, 0.40, '2025-10-20', 'Notions WSDL à consolider', 1),
(4, 'EXAM', 6.50, 0.60, '2025-11-18', 'Difficultés sur JAXB et SOAP', 1),
(5, 'DS', 8.50, 0.40, '2025-10-22', 'Besoin de pratique JPA', 4),
(6, 'DS', 12.50, 0.50, '2025-10-25', 'Correct', 2),
(7, 'DS', 15.00, 0.40, '2025-10-20', 'Très bien', 1),
(8, 'EXAM', 12.00, 1.00, '2025-11-18', 'Résultat moyen satisfaisant.', 1),
(9, 'EXAM', 12.00, 1.00, '2025-11-18', 'Résultat moyen satisfaisant.', 4),
(10, 'EXAM', 12.00, 1.00, '2025-11-18', 'Résultat moyen satisfaisant.', 2),
(11, 'EXAM', 12.00, 1.00, '2025-11-18', 'Résultat moyen satisfaisant.', 3);

-- Absences (Omar Tazi cumule 4 absences en SOA-301)
INSERT INTO absences (student_id, course_id, absence_date, duration_hours, justified, justification_note, recorded_by_teacher_id) VALUES
(2, 1, '2025-10-05', 2, FALSE, NULL, 1),
(2, 1, '2025-10-12', 2, FALSE, NULL, 1),
(2, 1, '2025-10-19', 2, FALSE, NULL, 1),
(2, 1, '2025-11-02', 2, FALSE, NULL, 1),
(2, 2, '2025-11-04', 2, TRUE, 'Certificat médical', 4);

-- Salles & Ressources
INSERT INTO rooms (id, code, name, room_type, capacity, equipment, available) VALUES
(1, 'SAL-A101', 'Salle A101', 'CLASSROOM', 40, 'Vidéoprojecteur, Tableau blanc', TRUE),
(2, 'LAB-INFO-1', 'Laboratoire Informatique 1', 'LAB', 30, '30 PC Java 17, Réseau fibre, Projecteur', TRUE),
(3, 'AMPHI-B', 'Amphithéâtre Ibn Khaldoun', 'AMPHITHEATER', 200, 'Sonorisation, Double écran, Visioconférence', TRUE),
(4, 'BUR-TUT-2', 'Salle Tutorat 2', 'MEETING_ROOM', 12, 'Écran interactif, Tableau', TRUE);

-- Emploi du temps
INSERT INTO schedule_entries (class_id, course_id, teacher_id, room_id, day_of_week, start_time, end_time) VALUES
(1, 1, 1, 2, 'MONDAY', '08:30:00', '10:30:00'),
(1, 2, 4, 1, 'TUESDAY', '10:45:00', '12:45:00'),
(1, 3, 2, 2, 'WEDNESDAY', '14:00:00', '16:00:00');

-- Disponibilités pour rendez-vous / tutorat
INSERT INTO availability_slots (user_id, day_of_week, start_time, end_time, slot_type) VALUES
(3, 'THURSDAY', '14:00:00', '17:00:00', 'APPOINTMENT'),
(2, 'FRIDAY', '09:00:00', '12:00:00', 'APPOINTMENT'),
(5, 'WEDNESDAY', '16:30:00', '18:30:00', 'TUTORING');

-- Compétences tuteurs
INSERT INTO tutor_skills (student_id, course_id, proficiency_note) VALUES
(1, 1, 'Moyenne 17/20 - Maîtrise SOAP, REST et XSD'),
(1, 2, 'Moyenne 16/20 - Jakarta EE & Hibernate'),
(3, 1, 'Moyenne 15/20 - Services Web REST');

-- Demande de tutorat & séance
INSERT INTO tutoring_requests (id, requester_student_id, tutor_student_id, course_id, message, preferred_date, status) VALUES
(1, 2, 1, 1, 'Bonjour Lina, j''ai besoin d''aide sur JAX-WS et les contrats WSDL.', '2026-12-02 16:30:00', 'ACCEPTED');

INSERT INTO tutoring_sessions (tutoring_request_id, scheduled_at, duration_minutes, location, status) VALUES
(1, '2026-12-02 16:30:00', 60, 'Salle Tutorat 2 (BUR-TUT-2)', 'SCHEDULED');

-- Demandes administratives
INSERT INTO administrative_requests (reference_number, student_id, request_type, description, status, admin_comment, processed_by_user_id) VALUES
('REQ-2026-0001', 1, 'ENROLLMENT_CERTIFICATE', 'Demande d''attestation de scolarité pour dossier de bourse.', 'APPROVED', 'Attestation générée via AcademicService SOAP.', 2),
('REQ-2026-0002', 2, 'TRANSCRIPT', 'Relevé de notes du semestre 1.', 'PENDING', NULL, NULL),
('REQ-2026-0003', 2, 'GRADE_APPEAL', 'Vérification de la note d''examen SOA-301.', 'IN_PROGRESS', 'Transmission au Pr. Mansouri pour relecture.', 2);

-- Rendez-vous & Réservation
INSERT INTO appointments (student_id, staff_user_id, start_time, end_time, subject, status, notes) VALUES
(2, 3, '2026-12-03 14:00:00', '2026-12-03 14:30:00', 'Point pédagogique sur le module SOA-301', 'CONFIRMED', 'Préparer les exercices WSDL');

INSERT INTO reservations (room_id, reserved_by_user_id, course_id, start_time, end_time, purpose, status) VALUES
(2, 3, 1, '2026-12-04 09:00:00', '2026-12-04 11:00:00', 'Séance pratique SoapUI et Postman', 'CONFIRMED');

-- Alertes Smart Academic Advisor (pré-remplies pour la démo)
INSERT INTO academic_alerts (student_id, course_id, risk_level, rule_code, reason, recommendation, resolved) VALUES
(2, 1, 'CRITICAL', 'RULE_COMBINED_RISK', 'Moyenne faible (7.50/20) et 4 absences non justifiées en SOA-301.', 'Planifier un rendez-vous avec Pr. Mansouri et réserver une séance de tutorat en SOA-301.', FALSE),
(2, 2, 'MEDIUM', 'RULE_LOW_COURSE_AVG', 'Moyenne actuelle de 8.50/20 en Programmation Java Avancée.', 'Revoir les travaux pratiques JPA/Hibernate avec un tuteur.', FALSE);

-- Notifications
INSERT INTO notifications (user_id, title, message, type, is_read) VALUES
(6, 'Alerte Smart Advisor (CRITIQUE)', 'Votre situation en SOA-301 nécessite un accompagnement immédiat.', 'ALERT', FALSE),
(3, 'Étudiant à risque détecté', 'Omar Tazi présente un risque critique en SOA-301 (moyenne 7.50, 4 absences).', 'ALERT', FALSE),
(5, 'Attestation disponible', 'Votre demande REQ-2026-0001 a été acceptée.', 'REQUEST', FALSE);
