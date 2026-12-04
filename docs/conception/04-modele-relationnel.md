# UniSmart — Phase 1 : Modèle Relationnel de la Base de Données (MySQL)

## 1. Diagramme Entité-Association (ER)

```mermaid
erDiagram
    ROLES ||--o{ USER_ROLES : "attribué via"
    USERS ||--o{ USER_ROLES : "possède"
    USERS ||--o| STUDENTS : "est"
    USERS ||--o| TEACHERS : "est"
    USERS ||--o{ NOTIFICATIONS : "reçoit"
    USERS ||--o{ AVAILABILITY_SLOTS : "définit"
    USERS ||--o{ RESERVATIONS : "réserve"

    DEPARTMENTS ||--o{ SCHOOL_CLASSES : "contient"
    DEPARTMENTS ||--o{ TEACHERS : "emploie"
    DEPARTMENTS ||--o{ COURSES : "offre"

    SCHOOL_CLASSES ||--o{ STUDENTS : "inscrit"
    SCHOOL_CLASSES ||--o{ SCHEDULE_ENTRIES : "planifie"

    TEACHERS ||--o{ TEACHER_COURSES : "enseigne"
    COURSES ||--o{ TEACHER_COURSES : "enseignée par"
    TEACHERS ||--o{ SCHEDULE_ENTRIES : "anime"

    STUDENTS ||--o{ ENROLLMENTS : "suit"
    COURSES ||--o{ ENROLLMENTS : "inclut"
    ENROLLMENTS ||--o{ GRADES : "évalue"

    STUDENTS ||--o{ ABSENCES : "accumule"
    COURSES ||--o{ ABSENCES : "enregistre"

    STUDENTS ||--o{ ACADEMIC_ALERTS : "reçoit"
    COURSES ||--o{ ACADEMIC_ALERTS : "concerne"

    STUDENTS ||--o{ TUTOR_SKILLS : "maîtrise"
    COURSES ||--o{ TUTOR_SKILLS : "tutorée"
    STUDENTS ||--o{ TUTORING_REQUESTS : "demande"
    COURSES ||--o{ TUTORING_REQUESTS : "porte sur"
    TUTORING_REQUESTS ||--o| TUTORING_SESSIONS : "aboutit à"

    STUDENTS ||--o{ ADMINISTRATIVE_REQUESTS : "soumet"
    STUDENTS ||--o{ APPOINTMENTS : "prend"
    USERS ||--o{ APPOINTMENTS : "accorde"

    ROOMS ||--o{ RESERVATIONS : "allouée"
    ROOMS ||--o{ SCHEDULE_ENTRIES : "accueille"
```

---

## 2. Dictionnaire des tables et relations

### Couverture des entités obligatoires
Toutes les entités du cahier des charges sont modélisées sans duplication de données :

1. **`roles`** (`Role`) : `id` (PK), `name` (`UNIQUE` : `ADMIN`, `TEACHER`, `STUDENT`, `ADMIN_STAFF`), `description`.
2. **`users`** (`User`) : `id` (PK), `email` (`UNIQUE`), `password_hash`, `first_name`, `last_name`, `phone`, `active`, `reset_token`, `reset_token_expiry`, `created_at`.
3. **`user_roles`** (table d'association **ManyToMany**) : `user_id` (PK, FK → `users.id`), `role_id` (PK, FK → `roles.id`).
4. **`departments`** (`Department`) : `id` (PK), `code` (`UNIQUE`), `name` (`UNIQUE`), `description`.
5. **`school_classes`** (`SchoolClass`, correspond à l'entité `Class`) : `id` (PK), `code` (`UNIQUE`), `name`, `academic_level`, `academic_year`, `department_id` (FK → `departments.id`).
6. **`students`** (`Student`) : `id` (PK), `user_id` (**OneToOne** `UNIQUE` FK → `users.id`), `student_number` (`UNIQUE`), `birth_date`, `class_id` (FK → `school_classes.id`), `is_tutor`, `tutor_bio`, `tutor_rating_avg`, `academic_status`.
7. **`teachers`** (`Teacher`) : `id` (PK), `user_id` (**OneToOne** `UNIQUE` FK → `users.id`), `employee_code` (`UNIQUE`), `grade`, `specialization`, `department_id` (FK → `departments.id`).
8. **`courses`** (`Course`) : `id` (PK), `code` (`UNIQUE`), `title`, `description`, `credits`, `coefficient`, `semester`, `department_id` (FK → `departments.id`).
9. **`teacher_courses`** (table d'association **ManyToMany**) : `teacher_id` (PK, FK → `teachers.id`), `course_id` (PK, FK → `courses.id`).
10. **`enrollments`** (`Enrollment`) : `id` (PK), `student_id` (FK → `students.id`), `course_id` (FK → `courses.id`), `academic_year`, `enrolled_at`, `status` — contrainte `UNIQUE (student_id, course_id, academic_year)`.
11. **`grades`** (`Grade`) : `id` (PK), `enrollment_id` (FK → `enrollments.id`), `evaluation_type`, `score` (`CHECK 0..20`), `weight`, `graded_at`, `comment`, `recorded_by_teacher_id` (FK → `teachers.id`).
12. **`absences`** (`Absence`) : `id` (PK), `student_id` (FK → `students.id`), `course_id` (FK → `courses.id`), `absence_date`, `duration_hours`, `justified`, `justification_note`, `recorded_by_teacher_id` (FK → `teachers.id`).
13. **`tutor_skills`** (`TutorSkill`) : `id` (PK), `student_id` (FK → `students.id`), `course_id` (FK → `courses.id`), `proficiency_note`, `UNIQUE (student_id, course_id)`.
14. **`tutoring_requests`** (`TutoringRequest`) : `id` (PK), `requester_student_id` (FK → `students.id`), `tutor_student_id` (FK → `students.id`), `course_id` (FK → `courses.id`), `message`, `preferred_date`, `status`, `created_at`.
15. **`tutoring_sessions`** (`TutoringSession`) : `id` (PK), `tutoring_request_id` (**OneToOne** `UNIQUE` FK → `tutoring_requests.id`), `scheduled_at`, `duration_minutes`, `location`, `status`, `rating` (`CHECK 1..5`), `feedback`.
16. **`administrative_requests`** (`AdministrativeRequest`) : `id` (PK), `reference_number` (`UNIQUE`), `student_id` (FK → `students.id`), `request_type`, `description`, `status`, `admin_comment`, `processed_by_user_id` (FK → `users.id`), `created_at`, `updated_at`.
17. **`availability_slots`** (`AvailabilitySlot`) : `id` (PK), `user_id` (FK → `users.id`), `day_of_week`, `start_time`, `end_time`, `slot_type`.
18. **`appointments`** (`Appointment`) : `id` (PK), `student_id` (FK → `students.id`), `staff_user_id` (FK → `users.id`), `start_time`, `end_time`, `subject`, `status`, `notes`, `created_at`.
19. **`rooms`** (`Room`) : `id` (PK), `code` (`UNIQUE`), `name`, `room_type`, `capacity`, `equipment`, `available`.
20. **`reservations`** (`Reservation`) : `id` (PK), `room_id` (FK → `rooms.id`), `reserved_by_user_id` (FK → `users.id`), `course_id` (FK → `courses.id`, nullable), `start_time`, `end_time`, `purpose`, `status`, `created_at`.
21. **`schedule_entries`** (`ScheduleEntry`) : `id` (PK), `class_id` (FK → `school_classes.id`), `course_id` (FK → `courses.id`), `teacher_id` (FK → `teachers.id`), `room_id` (FK → `rooms.id`), `day_of_week`, `start_time`, `end_time`.
22. **`academic_alerts`** (`AcademicAlert`) : `id` (PK), `student_id` (FK → `students.id`), `course_id` (FK → `courses.id`, nullable), `risk_level`, `rule_code`, `reason`, `recommendation`, `resolved`, `created_at`.
23. **`notifications`** (`Notification`) : `id` (PK), `user_id` (FK → `users.id`), `title`, `message`, `type`, `is_read`, `created_at`.

---

## 3. Contraintes d'intégrité clés

- **Anti-duplication** : `users` porte les attributs civils communs (`email`, `first_name`, `last_name`, `phone`), tandis que `students` et `teachers` ne stockent que les attributs spécifiques métier en relation `1:1`.
- **Intégrité temporelle** : `end_time > start_time` sur `appointments`, `reservations`, `availability_slots` et `schedule_entries`.
- **Prévention des doubles réservations** : index composites `(staff_user_id, start_time, end_time)` sur `appointments` et `(room_id, start_time, end_time)` sur `reservations` combinés à des requêtes transactionnelles de détection de chevauchement côté service.
- **Intégrité des notes** : `0 <= score <= 20` et `weight > 0`.
