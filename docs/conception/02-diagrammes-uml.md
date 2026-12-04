# UniSmart — Phase 1 : Diagrammes UML

## 1. Diagramme de cas d'utilisation

```mermaid
flowchart LR
    Admin(["Administrateur"])
    Teacher(["Enseignant"])
    Student(["Étudiant"])
    Staff(["Responsable Administratif"])
    SoapClient(["Client SOAP / Système Externe"])

    subgraph UniSmart["Plateforme UniSmart"]
        UC_Auth["S'authentifier / Gérer son profil"]
        UC_Users["Gérer comptes, rôles, départements, classes, matières"]
        UC_Grades["Saisir et gérer notes & absences"]
        UC_Consult["Consulter notes, moyennes, absences & emploi du temps"]
        UC_Advisor["Analyser risques & consulter recommandations (Smart Advisor)"]
        UC_Tutor["Gérer profil tuteur, demander & évaluer tutorat"]
        UC_ReqSubmit["Soumettre et suivre demandes administratives"]
        UC_ReqProcess["Traiter demandes, réclamations & attestations"]
        UC_Appt["Gérer disponibilités & réserver rendez-vous"]
        UC_Rooms["Gérer salles & réserver sans conflit"]
        UC_SOAP["Consommer AcademicService (Relevé, Statut, Attestation)"]
    end

    Admin --> UC_Auth
    Admin --> UC_Users
    Admin --> UC_Advisor
    Admin --> UC_Rooms

    Teacher --> UC_Auth
    Teacher --> UC_Grades
    Teacher --> UC_Advisor
    Teacher --> UC_Appt
    Teacher --> UC_Rooms

    Student --> UC_Auth
    Student --> UC_Consult
    Student --> UC_Advisor
    Student --> UC_Tutor
    Student --> UC_ReqSubmit
    Student --> UC_Appt

    Staff --> UC_Auth
    Staff --> UC_ReqProcess
    Staff --> UC_Appt
    Staff --> UC_Rooms
    Staff --> UC_SOAP

    SoapClient --> UC_SOAP
```

---

## 2. Diagramme de classes du domaine

```mermaid
classDiagram
    class User {
        +Long id
        +String email
        +String passwordHash
        +String firstName
        +String lastName
        +String phone
        +Boolean active
        +LocalDateTime createdAt
    }

    class Role {
        +Long id
        +RoleName name
        +String description
    }

    class Department {
        +Long id
        +String code
        +String name
        +String description
    }

    class SchoolClass {
        +Long id
        +String code
        +String name
        +String academicLevel
        +String academicYear
    }

    class Student {
        +Long id
        +String studentNumber
        +LocalDate birthDate
        +Boolean isTutor
        +String tutorBio
        +Double tutorRatingAvg
        +AcademicStatus academicStatus
    }

    class Teacher {
        +Long id
        +String employeeCode
        +String grade
        +String specialization
    }

    class Course {
        +Long id
        +String code
        +String title
        +Integer credits
        +Double coefficient
        +Integer semester
    }

    class Enrollment {
        +Long id
        +String academicYear
        +LocalDate enrolledAt
        +String status
    }

    class Grade {
        +Long id
        +EvaluationType evaluationType
        +Double score
        +Double weight
        +LocalDate gradedAt
        +String comment
    }

    class Absence {
        +Long id
        +LocalDate absenceDate
        +Integer durationHours
        +Boolean justified
        +String justificationNote
    }

    class AcademicAlert {
        +Long id
        +RiskLevel riskLevel
        +String ruleCode
        +String reason
        +String recommendation
        +Boolean resolved
        +LocalDateTime createdAt
    }

    class TutoringRequest {
        +Long id
        +String message
        +TutoringStatus status
        +LocalDateTime createdAt
    }

    class TutoringSession {
        +Long id
        +LocalDateTime scheduledAt
        +Integer durationMinutes
        +String location
        +SessionStatus status
        +Integer rating
        +String feedback
    }

    class AdministrativeRequest {
        +Long id
        +String referenceNumber
        +RequestType requestType
        +String description
        +RequestStatus status
        +String adminComment
        +LocalDateTime createdAt
        +LocalDateTime updatedAt
    }

    class Appointment {
        +Long id
        +LocalDateTime startTime
        +LocalDateTime endTime
        +String subject
        +AppointmentStatus status
        +String notes
    }

    class Room {
        +Long id
        +String code
        +String name
        +RoomType roomType
        +Integer capacity
        +String equipment
        +Boolean available
    }

    class Reservation {
        +Long id
        +LocalDateTime startTime
        +LocalDateTime endTime
        +String purpose
        +ReservationStatus status
    }

    class Notification {
        +Long id
        +String title
        +String message
        +NotificationType type
        +Boolean isRead
        +LocalDateTime createdAt
    }

    User "*" -- "*" Role : possède
    User "1" -- "0..1" Student : profil
    User "1" -- "0..1" Teacher : profil
    User "1" -- "*" Notification : reçoit

    Department "1" -- "*" SchoolClass : regroupe
    Department "1" -- "*" Teacher : rattache
    Department "1" -- "*" Course : propose

    SchoolClass "1" -- "*" Student : contient
    Teacher "*" -- "*" Course : enseigne

    Student "1" -- "*" Enrollment : s'inscrit
    Course "1" -- "*" Enrollment : concerne
    Enrollment "1" -- "*" Grade : obtient
    Student "1" -- "*" Absence : accumule
    Course "1" -- "*" Absence : pendant

    Student "1" -- "*" AcademicAlert : déclenche
    Course "0..1" -- "*" AcademicAlert : cible

    Student "1" -- "*" TutoringRequest : demande
    Student "1" -- "*" TutoringRequest : tutoré par
    Course "1" -- "*" TutoringRequest : porte sur
    TutoringRequest "1" -- "0..1" TutoringSession : planifie

    Student "1" -- "*" AdministrativeRequest : soumet
    User "0..1" -- "*" AdministrativeRequest : traite

    Student "1" -- "*" Appointment : réserve
    User "1" -- "*" Appointment : reçoit

    Room "1" -- "*" Reservation : réservée dans
    User "1" -- "*" Reservation : effectue
```

---

## 3. Diagrammes de séquence

### 3.1. Authentification sécurisée et contrôle RBAC

```mermaid
sequenceDiagram
    actor U as Utilisateur (Angular)
    participant AuthRes as AuthResource (JAX-RS)
    participant AuthSvc as AuthService
    participant UserRepo as UserRepository (JPA)
    participant Sec as BCrypt / JwtUtil

    U->>AuthRes: POST /api/auth/login {email, password, rememberMe}
    AuthRes->>AuthSvc: authenticate(email, password, rememberMe)
    AuthSvc->>UserRepo: findByEmailWithRoles(email)
    UserRepo-->>AuthSvc: User + Roles
    AuthSvc->>Sec: verifyPassword(password, user.passwordHash)
    alt Identifiants invalides ou compte inactif
        Sec-->>AuthSvc: false
        AuthSvc-->>AuthRes: UnauthorizedException
        AuthRes-->>U: 401 Unauthorized (JSON ApiError)
    else Identifiants valides
        Sec-->>AuthSvc: true
        AuthSvc->>Sec: generateToken(user, roles, rememberMe)
        Sec-->>AuthSvc: JWT Token
        AuthSvc-->>AuthRes: AuthResponse(token, role, userProfile)
        AuthRes-->>U: 200 OK (JWT + redirection dashboard)
    end
```

### 3.2. Service SOAP `AcademicService` (cycle complet avec gestion SOAP Fault)

```mermaid
sequenceDiagram
    actor C as Client Proxy / SoapUI
    participant Endpoint as AcademicServiceImpl (@WebService)
    participant Svc as AcademicBusinessService
    participant Repo as Student / Grade / Enrollment DAO
    participant XML as JAXB / XML Certificate Builder

    C->>Endpoint: SOAP Request generateCertificate(studentId, type)
    Endpoint->>Svc: buildCertificate(studentId, type)
    Svc->>Repo: findById(studentId)
    alt Étudiant inexistant
        Repo-->>Svc: Optional.empty()
        Svc-->>Endpoint: ResourceNotFoundException
        Endpoint-->>C: SOAP Fault (Client.NotFound: Étudiant introuvable)
    else Étudiant trouvé
        Repo-->>Svc: Student + SchoolClass + Department
        Svc->>Repo: findEnrollmentsAndGrades(studentId)
        Repo-->>Svc: Données académiques
        Svc->>XML: marshal CertificateDTO (JAXB)
        XML-->>Svc: CertificateResponse
        Svc-->>Endpoint: CertificateResponse
        Endpoint-->>C: SOAP Response (XML validé par XSD du WSDL)
    end
```

### 3.3. Smart Academic Advisor (détection de risque et accompagnement)

```mermaid
sequenceDiagram
    actor T as Enseignant
    participant GradeRes as GradeResource (REST)
    participant GradeSvc as GradeService
    participant Advisor as SmartAdvisorService
    participant NotifSvc as NotificationService
    participant DB as MySQL (JPA)

    T->>GradeRes: POST /api/grades {enrollmentId, score: 6.5, type: EXAM}
    GradeRes->>GradeSvc: recordGrade(dto, teacherId)
    GradeSvc->>DB: persist(Grade)
    GradeSvc->>Advisor: evaluateStudentRisk(studentId, courseId)
    Advisor->>DB: fetchGradesAndAbsences(studentId, courseId)
    DB-->>Advisor: Moyenne = 7.8, Absences = 4, Tendance = -2.5
    Advisor->>Advisor: Exécution règles métier (RULE_COMBINED_RISK)
    Advisor->>DB: save(AcademicAlert HIGH/CRITICAL)
    Advisor->>NotifSvc: notifyStudentAndTeacher(alert)
    NotifSvc->>DB: save(Notifications)
    GradeSvc-->>GradeRes: GradeDTO + AlertTriggered
    GradeRes-->>T: 201 Created
```

### 3.4. Réservation de salle ou de rendez-vous avec prévention des conflits

```mermaid
sequenceDiagram
    actor U as Utilisateur (Angular)
    participant Res as ReservationResource (REST)
    participant Svc as ReservationService
    participant Repo as ReservationRepository (JPA)

    U->>Res: POST /api/reservations {roomId, startTime, endTime, purpose}
    Res->>Svc: createReservation(dto, currentUser)
    Svc->>Svc: Valider startTime < endTime
    Svc->>Repo: findOverlapping(roomId, startTime, endTime)
    alt Conflit détecté
        Repo-->>Svc: Liste non vide
        Svc-->>Res: ConflictException
        Res-->>U: 409 Conflict ("Salle déjà réservée sur ce créneau")
    else Créneau disponible
        Repo-->>Svc: Liste vide
        Svc->>Repo: save(Reservation CONFIRMED)
        Repo-->>Svc: Reservation
        Svc-->>Res: ReservationDTO
        Res-->>U: 201 Created
    end
```
