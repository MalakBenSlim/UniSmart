-- =============================================================================
-- UniSmart - Script de réparation de l'encodage UTF-8 (accents français)
-- À exécuter si 02_seed_data.sql a été importé sans --default-character-set=utf8mb4
-- Commande recommandée :
--   mysql --default-character-set=utf8mb4 -u root -p unismart_db < database/03_fix_utf8_encoding.sql
-- =============================================================================

SET NAMES utf8mb4;
USE unismart_db;

-- S'assurer que la base et les tables utilisent utf8mb4
ALTER DATABASE unismart_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- 1. Rôles
UPDATE roles SET description = 'Administrateur global de la plateforme universitaire' WHERE name = 'ADMIN';
UPDATE roles SET description = 'Enseignant chercheur ou vacataire' WHERE name = 'TEACHER';
UPDATE roles SET description = 'Étudiant inscrit à l''université' WHERE name = 'STUDENT';
UPDATE roles SET description = 'Responsable administratif traitant les démarches' WHERE name = 'ADMIN_STAFF';

-- 2. Départements
UPDATE departments
SET name = 'Informatique & Systèmes Distribués',
    description = 'Génie logiciel, Architecture SOA, IA et Réseaux'
WHERE code = 'INFO';

UPDATE departments
SET name = 'Mathématiques Appliquées',
    description = 'Analyse numérique, Statistiques et Recherche Opérationnelle'
WHERE code = 'MATH';

-- 3. Classes
UPDATE school_classes SET name = 'Licence 3 Génie Logiciel' WHERE code = 'GL-L3';
UPDATE school_classes SET name = 'Master 1 Architecture SOA & Cloud' WHERE code = 'SOA-M1';
UPDATE school_classes SET name = 'Licence 3 Mathématiques Appliquées' WHERE code = 'MA-L3';

-- 4. Enseignants
UPDATE teachers SET grade = 'Professeur Habilité', specialization = 'Architecture SOA & Services Web' WHERE employee_code = 'ENS-2021-01';
UPDATE teachers SET grade = 'Maître de Conférences', specialization = 'Algorithmique & Bases de Données' WHERE employee_code = 'ENS-2022-07';
UPDATE teachers SET grade = 'Maître de Conférences', specialization = 'Sécurité Informatique' WHERE employee_code = 'ENS-7253';
UPDATE teachers SET grade = 'Maître de Conférences', specialization = 'Java' WHERE employee_code = 'ENS-92760';

-- 5. Étudiants (bios tuteurs)
UPDATE students SET tutor_bio = 'Tutrice en Java, XML et Architecture SOA (moyenne 17/20).' WHERE student_number = 'ETU-2025-101';
UPDATE students SET tutor_bio = 'Tutrice en Bases de Données et JAX-RS.' WHERE student_number = 'ETU-2025-103';

-- 6. Matières
UPDATE courses SET title = 'Architecture SOA et Services Web', description = 'XML, XSD, XPath, SOAP/WSDL et REST/JAX-RS' WHERE code = 'SOA-301';
UPDATE courses SET title = 'Programmation Java Avancée', description = 'Jakarta EE, JPA/Hibernate et Design Patterns' WHERE code = 'JAVA-302';
UPDATE courses SET title = 'Bases de Données Avancées', description = 'Modélisation relationnelle, SQL et optimisation' WHERE code = 'BDD-303';
UPDATE courses SET title = 'Sécurité', description = 'Sécurité informatique et bonnes pratiques' WHERE code = 'SEC-304';

-- 7. Salles
UPDATE rooms SET name = 'Salle A101', equipment = 'Vidéoprojecteur, Tableau blanc' WHERE code = 'SAL-A101';
UPDATE rooms SET name = 'Laboratoire Informatique 1', equipment = '30 PC Java 17, Réseau fibre, Projecteur' WHERE code = 'LAB-INFO-1';
UPDATE rooms SET name = 'Amphithéâtre Ibn Khaldoun', equipment = 'Sonorisation, Double écran, Visioconférence' WHERE code = 'AMPHI-B';
UPDATE rooms SET name = 'Salle Tutorat 2', equipment = 'Écran interactif, Tableau' WHERE code = 'BUR-TUT-2';

-- 8. Compétences tuteurs
UPDATE tutor_skills SET proficiency_note = 'Moyenne 17/20 - Maîtrise SOAP, REST et XSD' WHERE student_id = 1 AND course_id = 1;
UPDATE tutor_skills SET proficiency_note = 'Moyenne 16/20 - Jakarta EE & Hibernate' WHERE student_id = 1 AND course_id = 2;
UPDATE tutor_skills SET proficiency_note = 'Moyenne 15/20 - Services Web REST' WHERE student_id = 3 AND course_id = 1;

-- 9. Notes & commentaires
UPDATE grades SET comment = 'Très bonne maîtrise SOAP/XML' WHERE enrollment_id = 1 AND evaluation_type = 'DS';
UPDATE grades SET comment = 'Difficultés sur JAXB et SOAP' WHERE enrollment_id = 4 AND evaluation_type = 'EXAM';
UPDATE grades SET comment = 'Résultat moyen satisfaisant.' WHERE comment LIKE '%satisfaisant%';

-- 10. Absences
UPDATE absences SET justification_note = 'Certificat médical' WHERE justification_note LIKE 'Certificat m%';

-- 11. Demandes administratives
UPDATE administrative_requests
SET description = 'Demande d''attestation de scolarité pour dossier de bourse.',
    admin_comment = 'Attestation générée via AcademicService SOAP.'
WHERE reference_number = 'REQ-2026-0001';
