# UniSmart — Phase 1 : Architecture SOA et Choix Techniques

## 1. Vue d'ensemble de l'architecture orientée services (SOA)

UniSmart suit une architecture multicouche découplée dans laquelle la **logique métier** est indépendante des **canaux d'exposition** (REST/JSON, SOAP/XML et moteur XML/XSD/XPath).

```mermaid
flowchart TB
    subgraph Clients["Couche Présentation & Consommateurs"]
        ANG["Frontend Angular (SPA)<br/>Landing, Auth, Dashboards RBAC"]
        SOAPUI["SoapUI / Client Proxy JAX-WS"]
        POSTMAN["Postman / Outils REST"]
    end

    subgraph WebServices["Couche Exposition Web Services (Tomcat 10 / Jakarta EE 10)"]
        REST["Services REST (JAX-RS / Jersey 3)<br/>/api/auth, /api/students, /api/grades..."]
        SOAP["Service SOAP (JAX-WS / @WebService)<br/>/ws/academic?wsdl (AcademicService)"]
        XMLSVC["Module XML / XSD / XPath (JAXP)<br/>Export, Validation XSD, Requêtes XPath"]
        SEC["Filtre Sécurité JWT & RBAC<br/>BCrypt + Vérification Rôles"]
    end

    subgraph Business["Couche Métier (Business / Service)"]
        ACAD["Academic & Enrollment Services"]
        ADVISOR["SmartAcademicAdvisorService<br/>(Moteur de règles explicable)"]
        TUTOR["TutoringService"]
        ADMINREQ["AdministrativeRequestService"]
        PLAN["Appointment & RoomReservation Services"]
    end

    subgraph Data["Couche Accès aux Données & Persistance"]
        DAO["Repositories / DAO (JPA / Hibernate 6)"]
        MYSQL[("Base de données MySQL 8")]
    end

    ANG -->|HTTPS / JSON + JWT| SEC
    POSTMAN -->|HTTPS / JSON + JWT| SEC
    SEC --> REST
    SOAPUI -->|HTTP / SOAP XML| SOAP

    REST --> ACAD
    REST --> ADVISOR
    REST --> TUTOR
    REST --> ADMINREQ
    REST --> PLAN
    REST --> XMLSVC

    SOAP --> ACAD
    SOAP --> ADMINREQ
    SOAP --> XMLSVC

    ACAD --> DAO
    ADVISOR --> DAO
    TUTOR --> DAO
    ADMINREQ --> DAO
    PLAN --> DAO
    DAO --> MYSQL
```

---

## 2. Justification de la pile technologique (Java 17 + Jakarta EE 10)

Le cahier des charges impose **Java 17**, **Apache Tomcat 10**, **Jakarta XML Web Services**, **JAXB**, **Jersey (JAX-RS)**, **JPA/Hibernate**, **MySQL** et **Angular**.
Tomcat 10 marque la transition vers l'espace de noms **`jakarta.*`** (Jakarta EE 9/10). Les versions doivent donc être alignées avec précision :

| Composant | Technologie / Version cible | Espace de noms | Rôle |
| :--- | :--- | :--- | :--- |
| Langage & Build | Java 17 LTS + Maven 3.9+ | — | Compilation et gestion des dépendances |
| Conteneur Web | Apache Tomcat 10.1.x | `jakarta.servlet.*` | Hébergement du WAR backend (`unismart-backend.war`) |
| REST (JAX-RS) | Jersey 3.1.x + Jackson | `jakarta.ws.rs.*` | Exposition des API REST `/api/*` en JSON |
| SOAP (JAX-WS) | JAX-WS RI 4.0.x (`jaxws-rt`) | `jakarta.xml.ws.*` | Publication de `AcademicService`, génération WSDL/XSD, SOAP Fault |
| Binding XML | JAXB 4.0.x (`jaxb-runtime`) | `jakarta.xml.bind.*` | Sérialisation/désérialisation XML des DTO SOAP et documents XML |
| XML / XSD / XPath | JDK 17 JAXP (`SchemaFactory`, `XPath`) | `javax.xml.*` | Validation XSD stricte et extraction XPath |
| ORM & Base | Hibernate ORM 6.4.x + MySQL Connector/J 8.x | `jakarta.persistence.*` | Mapping entités/relations et persistance MySQL |
| Sécurité | `jbcrypt` + `jjwt` (0.12.x) | — | Hachage des mots de passe et jetons JWT + RBAC |
| Frontend | Angular 17/18 + TypeScript + Chart.js / Lucide | — | Interface SaaS responsive, dashboards, formulaires réactifs |

---

## 3. Contrats de services prévus

### 3.1. Service SOAP : `AcademicService`
- **Endpoint** : `/ws/academic` (WSDL accessible à `/ws/academic?wsdl`, XSD importé depuis le WSDL).
- **Annotations** : `@WebService(serviceName = "AcademicService", targetNamespace = "http://soap.unismart.edu/")`, `@WebMethod`, `@WebParam`, `@XmlRootElement` / `@XmlAccessorType(XmlAccessType.FIELD)` (JAXB).
- **Opérations exposées** :
  1. `getStudentById(@WebParam(name = "studentId") Long studentId)` → retourne `StudentSoapDTO`.
  2. `getStudentTranscript(@WebParam(name = "studentId") Long studentId, @WebParam(name = "academicYear") String academicYear)` → retourne `TranscriptSoapDTO` (liste des matières, notes, crédits, moyenne).
  3. `calculateAverage(@WebParam(name = "studentId") Long studentId)` → retourne `AverageResultDTO` (moyenne générale, crédits validés).
  4. `getAcademicStatus(@WebParam(name = "studentId") Long studentId)` → retourne `AcademicStatusDTO` (statut `ADMITTED`, `AT_RISK`, `PROBATION`, niveau de risque, alertes actives).
  5. `generateCertificate(@WebParam(name = "studentId") Long studentId, @WebParam(name = "certificateType") String certificateType)` → retourne `CertificateSoapDTO` (numéro unique, date d'émission, contenu XML/texte officiel).
- **Gestion d'erreurs** : `@WebFault` (`AcademicServiceException`) générant de véritables **SOAP Fault** (`STUDENT_NOT_FOUND`, `INVALID_PARAMETER`, `NO_ENROLLMENT_DATA`).
- **Cycle de vie démontré** : implémentation `@WebService` → déploiement Tomcat/Endpoint → inspection WSDL & XSD → génération client proxy via `wsimport` (Maven plugin `jaxws-maven-plugin`) → consommation Java & tests SoapUI.

### 3.2. Ressources REST (`/api/*`)
- `/api/auth` (`POST /login`, `POST /register`, `POST /forgot-password`, `POST /reset-password`, `GET /me`)
- `/api/students`, `/api/teachers`, `/api/departments`, `/api/classes`, `/api/courses`, `/api/enrollments`
- `/api/grades`, `/api/absences`, `/api/schedules`
- `/api/advisor` (`GET /dashboard`, `GET /student/{id}`, `POST /evaluate/{studentId}`)
- `/api/tutoring` (tuteurs, demandes, séances, évaluations)
- `/api/requests` (demandes administratives et traitement)
- `/api/appointments` (disponibilités et rendez-vous sans conflit)
- `/api/rooms`, `/api/reservations` (salles, réservations sans conflit, calendrier)
- `/api/notifications` (lecture et marquage comme lu)
- `/api/xml` (validation XSD et exécution de requêtes XPath sur les documents universitaires)

### 3.3. Documents XML, Schémas XSD et Requêtes XPath
Emplacement prévu : `backend/src/main/resources/xml/` :
- `student.xml` & `student.xsd`
- `teacher.xml` & `teacher.xsd`
- `academic-record.xml` & `academic-record.xsd`
- `administrative-request.xml` & `administrative-request.xsd`
- Requêtes XPath documentées et exécutables via service JAXP : étudiants d'une classe, notes `< 10`, matières d'un étudiant, demandes en attente.

---

## 4. Structure cible du dépôt `unismart`

```text
unismart/
├── README.md
├── docs/
│   ├── conception/
│   │   ├── 01-analyse-fonctionnelle.md
│   │   ├── 02-diagrammes-uml.md
│   │   ├── 03-architecture-soa.md
│   │   └── 04-modele-relationnel.md
│   └── tests/
│       ├── soapui/
│       └── postman/
├── database/
│   ├── 01_schema.sql
│   └── 02_seed_data.sql
├── backend/
│   ├── pom.xml
│   └── src/main/
│       ├── java/edu/unismart/
│       │   ├── config/
│       │   ├── model/
│       │   ├── repository/
│       │   ├── service/
│       │   ├── security/
│       │   ├── soap/
│       │   ├── rest/
│       │   └── xml/
│       ├── resources/
│       │   ├── META-INF/persistence.xml
│       │   └── xml/
│       └── webapp/WEB-INF/
│           ├── web.xml
│           └── sun-jaxws.xml
├── soap-client/
│   └── pom.xml (génération proxy wsimport depuis WSDL)
└── frontend/
    ├── package.json
    └── src/app/
```
