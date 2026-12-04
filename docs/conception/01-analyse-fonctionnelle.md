# UniSmart — Phase 1 : Analyse Fonctionnelle

## 1. Présentation générale

**UniSmart** est une plateforme web universitaire orientée services (SOA) destinée à centraliser la gestion administrative et pédagogique d'un établissement d'enseignement supérieur, à fluidifier les échanges entre acteurs et à fournir un accompagnement académique intelligent basé sur des règles métier explicables.

### Objectifs principaux
1. Centraliser les référentiels académiques (départements, classes, matières, utilisateurs, salles).
2. Assurer un suivi continu des performances (notes, moyennes, absences, emplois du temps).
3. Détecter précocement les difficultés académiques via le module **Smart Academic Advisor** et déclencher alertes, recommandations et tutorat.
4. Digitaliser les démarches administratives et la prise de rendez-vous sans conflit de créneaux.
5. Mettre en œuvre une véritable architecture **SOA** combinant **SOAP/WSDL (JAX-WS + JAXB)**, **REST/JSON (JAX-RS/Jersey)** et **XML/XSD/XPath (JAXP)**.

---

## 2. Acteurs et Matrice des Permissions (RBAC)

Le système repose sur un contrôle d'accès basé sur les rôles (**RBAC**) appliqué **côté serveur** (filtres JAX-RS / annotations de sécurité) et reflété côté frontend Angular.

| Rôle | Code | Description | Espace dédié |
| :--- | :--- | :--- | :--- |
| **Administrateur** | `ADMIN` | Supervision globale, gestion des comptes, référentiels et paramètres | `/admin/dashboard` |
| **Enseignant** | `TEACHER` | Gestion pédagogique des matières affectées, notes, absences, disponibilités, alertes | `/teacher/dashboard` |
| **Étudiant** | `STUDENT` | Consultation du parcours, notes, absences, démarches, rendez-vous, tutorat, conseils | `/student/dashboard` |
| **Responsable administratif** | `ADMIN_STAFF` | Traitement des demandes administratives, réclamations, attestations, rendez-vous | `/staff/dashboard` |

### Matrice des autorisations par module

| Fonctionnalité / Module | `ADMIN` | `TEACHER` | `STUDENT` | `ADMIN_STAFF` |
| :--- | :---: | :---: | :---: | :---: |
| Authentification / Profil / Mot de passe oublié | Oui | Oui | Oui | Oui |
| Gestion des comptes & rôles | Oui | Non | Non | Non |
| Gestion Départements / Classes / Matières | CRUD | Lecture | Lecture | Lecture |
| Gestion Étudiants & Enseignants | CRUD | Lecture (ses cours) | Lecture (soi-même) | Lecture |
| Gestion des Inscriptions | CRUD | Lecture | Lecture (ses cours) | Lecture |
| Saisie / Modification des Notes & Absences | Lecture / Audit | CRUD (ses matières) | Lecture (ses notes) | Non |
| Emploi du temps | CRUD | Lecture (ses cours) | Lecture (sa classe) | Lecture |
| **Smart Academic Advisor** (Alertes & Stats) | Vue globale | Vue ses matières | Vue ses recommandations | Non |
| **Tutorat** (Devenir tuteur / Demander / Évaluer) | Supervision | Supervision / Validation | Oui | Non |
| **Demandes administratives** (Soumettre / Suivre) | Audit | Non | Créer / Suivre | Traiter / Statuer |
| **Rendez-vous** (Disponibilités & Réservations) | Audit | Gérer ses créneaux | Réserver / Annuler | Gérer ses créneaux |
| **Salles & Ressources** (Réserver / Calendrier) | CRUD & Réserver | Réserver | Consultation | CRUD & Réserver |
| **Service SOAP `AcademicService`** | Accès complet | Relevés / Statuts (ses étudiants) | Son relevé / Attestation | Génération attestation |

---

## 3. Description détaillée des modules fonctionnels

### Module 1 : Gestion académique
- **Étudiants** : création (associée à un `User` et une `SchoolClass`), modification, suppression logique/physique, recherche multi-critères (nom, CNE/matricule, email), filtrage par département, classe ou niveau, consultation du dossier complet.
- **Enseignants** : gestion complète, affectation aux matières, gestion des spécialités et disponibilités.
- **Pédagogie** :
  - Départements et classes (`L1`, `L2`, `L3`, `M1`, `M2`, etc.).
  - Matières (code, intitulé, crédits ECTS, coefficient, département, enseignants affectés).
  - Inscriptions des étudiants aux matières par année universitaire/semestre.
  - Notes pondérées par type d'évaluation (`DS`, `EXAM`, `TP`, `PROJECT`) avec calcul automatique de moyenne par matière et moyenne générale.
  - Absences datées (justifiées ou non) par matière.
  - Emplois du temps associant classe, matière, enseignant, salle et créneau horaire.

### Module 2 : Smart Academic Advisor (Moteur de règles explicable)
Ce module évalue périodiquement ou à la demande (après saisie de note ou d'absence) la situation académique de chaque étudiant à l'aide de **règles métier déterministes, transparentes et paramétrables** (aucune allégation de Machine Learning) :

| Règle | Condition déclenchante | Niveau de risque | Actions automatiques |
| :--- | :--- | :---: | :--- |
| `RULE_LOW_COURSE_AVG` | Moyenne d'une matière `< 10 / 20` | `MEDIUM` (si `8–9.99`) / `HIGH` (si `< 8`) | Alerte étudiant + enseignant + suggestion de tutorat dans la matière |
| `RULE_HIGH_ABSENCE` | `>= 3` absences non justifiées dans une matière | `MEDIUM` (`3–4`) / `HIGH` (`>= 5`) | Alerte étudiant + enseignant + recommandation de régularisation |
| `RULE_NEGATIVE_TREND` | Baisse de moyenne `>= 2.0` points sur les 2 dernières évaluations | `MEDIUM` | Alerte préventive + conseil méthodologique |
| `RULE_MULTI_FAIL` | `>= 2` matières non validées (`< 10 / 20`) simultanément | `CRITICAL` | Alerte critique + notification responsable/enseignant + recommandation de rendez-vous pédagogique |
| `RULE_COMBINED_RISK` | Moyenne `< 10` ET absences `>= 3` dans la même matière | `CRITICAL` | Alerte combinée prioritaire + proposition de séance de tutorat ciblée |

Chaque alerte générée conserve la **règle exacte déclenchée**, les **métriques observées** (transparence/explicabilité) et une **recommandation actionnable** (lien vers la recherche de tuteur ou la prise de rendez-vous).

### Module 3 : Student Tutoring System
- Un étudiant performant (ex. moyenne `>= 14/20` dans une matière ou validation) peut activer son profil tuteur, sélectionner les matières maîtrisées (`TutorSkill`) et publier ses disponibilités.
- Un étudiant en difficulté (ou orienté par le Smart Academic Advisor) recherche un tuteur par matière, note moyenne et disponibilité.
- Cycle de vie d'une demande (`TutoringRequest`) : `PENDING` → `ACCEPTED` / `REJECTED` → planification d'une `TutoringSession` → réalisation (`COMPLETED`) → notation (`1` à `5` étoiles) et commentaire, recalculant la note moyenne du tuteur.

### Module 4 : Gestion des demandes administratives
- Types supportés : `ENROLLMENT_CERTIFICATE` (Attestation de scolarité), `TRANSCRIPT` (Relevé de notes), `ATTENDANCE_CERTIFICATE` (Certificat de présence), `GRADE_APPEAL` (Réclamation de note), `INFO_CORRECTION` (Correction d'informations), `OTHER`.
- Workflow strict de statuts :
  - `PENDING` (En attente) → `IN_PROGRESS` (En cours de traitement) → `APPROVED` (Acceptée) ou `REJECTED` (Refusée).
- Traçabilité : horodatage de création et de mise à jour, agent traiteur, commentaire administratif obligatoire en cas de refus, notification automatique à l'étudiant à chaque changement de statut.
- Pour les attestations/relevés acceptés, génération possible via le **service SOAP `AcademicService`**.

### Module 5 : Gestion des rendez-vous
- Les enseignants et responsables administratifs définissent leurs créneaux de disponibilité (`AvailabilitySlot`).
- Les étudiants réservent un créneau libre (`Appointment`).
- **Règle d'intégrité anti-conflit** : aucune double réservation n'est autorisée pour un même interlocuteur (ou un même étudiant) sur un intervalle `[startTime, endTime[` qui se chevauche (`existing.start < new.end AND existing.end > new.start`) avec statut `PENDING` ou `CONFIRMED`.
- Notifications automatiques à la création, confirmation, modification ou annulation.

### Module 6 : Gestion des salles et ressources universitaires
- Référentiel des salles (`CLASSROOM`, `LAB`, `AMPHITHEATER`, `MEETING_ROOM`), capacité et équipements.
- Réservation par les enseignants, responsables administratifs et administrateurs.
- **Vérification stricte des conflits** sur la salle et la plage horaire avant validation.
- Vue calendrier hebdomadaire / mensuelle côté Angular.

---

## 4. Exigences transversales et sécurité
- **Mots de passe** : hachés avec **BCrypt** (facteur de coût `12`), jamais stockés ni retournés en clair.
- **Authentification** : connexion par email/mot de passe, génération de jeton **JWT signé (HS256)** contenant `userId`, `email` et `roles`, expiration paramétrée (`Se souvenir de moi` étend la durée de validité), possibilité de réinitialisation par jeton temporaire.
- **Validation des données** : Jakarta Bean Validation (`@NotBlank`, `@Email`, `@Min`, `@Max`) + contrôle métier côté service.
- **Gestion unifiée des erreurs** :
  - REST : réponses JSON normalisées (`ApiError` avec `timestamp`, `status`, `error`, `message`, `path`).
  - SOAP : levée de **SOAP Fault** typés (`AcademicServiceFault`).
