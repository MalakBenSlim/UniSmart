# UniSmart — Plateforme Intelligente de Gestion et d'Accompagnement Universitaire

**Projet académique — Architecture SOA et Services Web (XML, SOAP, REST)**

UniSmart est une plateforme web universitaire orientée services combinant **Java 17**, **Jakarta EE 10 (Apache Tomcat 10)**, **JAX-WS / JAXB (SOAP)**, **JAX-RS / Jersey (REST)**, **JPA / Hibernate 6**, **MySQL 8**, **XML / XSD / XPath (JAXP)** et **Angular 19**.

---

## 1. Architecture et Arborescence

```text
unismart/
├── database/
│   ├── 01_schema.sql                  # Schéma relationnel MySQL 8 (26 tables + contraintes)
│   ├── 02_seed_data.sql               # Jeu de données réaliste (comptes, notes, alertes, salles)
│   ├── 03_fix_utf8_encoding.sql       # Script SQL de réparation des accents UTF-8 (utf8mb4)
│   └── import_utf8.ps1                # Assistant PowerShell d'import / réparation UTF-8
├── backend/
│   ├── pom.xml                        # Maven (Jersey 3.1, JAX-WS 4.0, JAXB 4.0, Hibernate 6.4, BCrypt, JJWT)
│   └── src/
│       ├── main/java/edu/unismart/
│       │   ├── config/                # JpaUtil, RestApplication, CorsFilter, GlobalExceptionMapper, AppBootstrapListener
│       │   ├── model/                 # 24 entités JPA (dont ExamQuiz, ExamQuestion, QuizSubmission) + 12 énumérations
│       │   ├── repository/            # GenericRepository & DAO spécialisés
│       │   ├── rmi/                   # AcademicRmiService & Impl (Java RMI · correspondance applications réparties)
│       │   ├── security/              # PasswordHasher (BCrypt), JwtService, AuthFilter, RbacFilter
│       │   ├── service/               # Couche métier + SmartAdvisorService + ExamGeneratorService
│       │   ├── soap/                  # AcademicService (@WebService, @WebMethod, @WebFault) & Publisher
│       │   ├── rest/                  # 20 ressources REST (/api/* dont /api/exams)
│       │   └── xml/                   # XmlProcessingService (JAXP XSD + XPath)
│       ├── main/resources/
│       │   ├── idl/                   # AcademicService.idl (Contrat OMG CORBA IDL)
│       │   └── xml/                   # student, teacher, academic-record, administrative-request (.xml + .xsd)
│       └── test/java/edu/unismart/    # BackendIntegrationTest & RbacAndSecurityTest (JUnit 5 + H2)
├── soap-client/                       # Client proxy wsimport généré depuis ?wsdl
├── frontend/                          # Application Angular 19 SaaS responsive (Landing, Auth, 4 Dashboards, 8 Modules)
└── docs/
    ├── conception/                    # Phase 1 : Analyse, UML, SOA, Modèle relationnel
    ├── tests/                         # Collection Postman + Projet SoapUI
    └── RAPPORT-TECHNIQUE-UNISMART.md  # Synthèse académique & guide de soutenance
```

---

## 2. Comptes de démonstration

Tous les comptes de démonstration utilisent le mot de passe : `UniSmart2026!`

| Rôle | E-mail | Espace |
| :--- | :--- | :--- |
| **Administrateur (`ADMIN`)** | `admin@unismart.edu` | `/app/admin` |
| **Enseignant — Youssef Mansouri (`TEACHER`)** | `prof.mansouri@unismart.edu` | `/app/teacher` |
| **Enseignante — Nadia Bennani (`TEACHER`)** | `prof.bennani@unismart.edu` | `/app/teacher` |
| **Enseignant — Ali Abdelhedi (`TEACHER`)** | `ali.abdelhedi@unismart.edu` | `/app/teacher` |
| **Enseignante — Hela Trabelsi (`TEACHER`)** | `hela.trabelsi@unismart.edu` | `/app/teacher` |
| **Étudiant à risque (`STUDENT`)** | `omar.tazi@unismart.edu` | `/app/student` |
| **Étudiante (`STUDENT`)** | `malak@gmail.com` | `/app/student` |
| **Étudiante tutrice (`STUDENT`)** | `lina.alami@unismart.edu` | `/app/student` |
| **Responsable administratif (`ADMIN_STAFF`)** | `staff@unismart.edu` | `/app/staff` |

---

## 3. Installation et Exécution

### A. Base de données MySQL 8
> Attention : `database/01_schema.sql` supprime puis recrée les tables UniSmart. À utiliser uniquement pour une installation neuve ou après sauvegarde de la base existante.

```sql
-- Depuis le terminal, lancer le client MySQL en forçant explicitement UTF-8 :
-- mysql --default-character-set=utf8mb4 -u root -p
SOURCE database/01_schema.sql;
SOURCE database/02_seed_data.sql;
```
> Sous Windows PowerShell, vous pouvez aussi exécuter directement le script UTF-8 :
> `.\database\import_utf8.ps1 -MysqlUser root -FreshInstall` (ou `-FixOnly` pour réparer les accents d'une base déjà importée via `database/03_fix_utf8_encoding.sql`).

*(Configurer au besoin utilisateur/mot de passe JDBC dans `backend/src/main/resources/META-INF/persistence.xml`.)*

### B. Backend Java 17 / Maven / Tomcat 10
```bash
cd backend
mvn clean test package
```
Déployer `backend/target/unismart-backend.war` dans le répertoire `webapps/` d'**Apache Tomcat 10** :
- API REST : `http://localhost:8081/unismart-backend/api/auth/health`
- Service SOAP WSDL : `http://localhost:8081/unismart-backend/ws/academic?wsdl`

#### Publication SOAP autonome & génération du client proxy `wsimport`
```bash
# 1. Lancer edu.unismart.soap.AcademicSoapPublisher (http://localhost:8085/ws/academic?wsdl)
# 2. Générer le client proxy dans soap-client/ :
cd soap-client
mvn generate-sources compile -Pwsimport
```

### C. Frontend Angular
```bash
cd frontend
npm install
npm start
```
Ouvrir `http://localhost:4200`.

---

## 4. Fonctionnalités clés & Valeur ajoutée
- **Gestion Académique & Administrative** : étudiants, enseignants, matières, notes pondérées, absences, emplois du temps, demandes avec génération d'attestations imprimables/PDF, rendez-vous et réservation de salles (anti-conflit `409`).
- **Smart Academic Advisor** : moteur de règles métier explicable détectant les risques académiques et générant des alertes ciblées + graphique Donut SVG.
- **Student Tutoring System** : entraide par les pairs, gestion des compétences et évaluation des séances.
- **AI Exam Generator (`/app/exams`)** : import d'un cours PDF côté enseignant, extraction du texte et génération modifiable de QCM, Vrai/Faux, réponses courtes et exercices avec correction ; passage interactif côté étudiant avec score `/20`, explication des erreurs et recommandations de révision.
- **Console SOA & Applications Réparties (`/app/soa-xml`)** : validation XML/XSD, requêtes XPath, contrat WSDL/SOAP et simulateur interactif de correspondance **RMI · CORBA · SOAP · REST**.

---

## 5. Tests & Validation
- **Tests automatisés Java** (`mvn test`) : tests d'intégration complets (H2) couvrant BCrypt/JWT, RBAC (`401`/`403`), Smart Academic Advisor, Tutorat, Demandes administratives, Anti-conflit (`409`), SOAP + WSDL proxy + SOAP Fault, et XML/XSD/XPath.
- **Postman** : importer `docs/tests/postman/UniSmart-REST-Collection.json`.
- **SoapUI** : importer `docs/tests/soapui/UniSmart-AcademicService-soapui-project.xml`.
