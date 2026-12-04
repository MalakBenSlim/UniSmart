# UniSmart — Rapport Technique Académique & Guide de Soutenance

## 1. Synthèse de l'architecture SOA appliquée

UniSmart démontre l'application concrète des trois piliers du cours **Architecture SOA et Services Web** :

1. **Services SOAP orientés contrat (`AcademicService`)** :
   - Contrat défini via `@WebService`, `@WebMethod`, `@WebParam` et DTOs **JAXB** (`StudentSoapDTO`, `TranscriptSoapDTO`, `AverageResultDTO`, `AcademicStatusDTO`, `CertificateSoapDTO`).
   - Gestion normalisée des erreurs par **SOAP Fault** (`@WebFault` `AcademicServiceException` + `AcademicServiceFault`).
   - Cycle complet démontré : implémentation → exposition WSDL/XSD (`WSServlet` sur Tomcat 10 et `Endpoint.publish`) → génération de stubs clients via `wsimport` (`soap-client/pom.xml`) → tests SoapUI.

2. **Services RESTful (`JAX-RS / Jersey 3`)** :
   - Exposition de 19 ressources REST sous `/api/*` avec respect strict des verbes HTTP (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`) et des codes statut (`200`, `201`, `204`, `400`, `401`, `403`, `404`, `409`, `500`).
   - Sécurité en profondeur : mots de passe hachés avec **BCrypt**, jetons **JWT (HS256)** et double filtre serveur (`AuthFilter` + `RbacFilter`) appliquant `@RolesAllowed` côté backend indépendamment d'Angular.

3. **Échanges et requêtes XML / XSD / XPath (`JAXP`)** :
   - Quatre modèles XML universitaires (`student.xml`, `teacher.xml`, `academic-record.xml`, `administrative-request.xml`) validés contre des schémas XSD stricts (`xs:pattern`, `xs:enumeration`, `xs:minInclusive`/`xs:maxInclusive`, `xs:unique`).
   - Extraction d'informations par requêtes **XPath** via `XmlProcessingService` (et exposée sur `/api/xml/*`).

---

## 2. Valeur ajoutée : Smart Academic Advisor (explicable)

Le module **Smart Academic Advisor** repose sur un **moteur de règles métier déterministes** (`SmartAdvisorService`) déclenché automatiquement lors de la saisie des notes et absences :
- `RULE_COMBINED_RISK` (`CRITICAL`) : moyenne `< 10/20` et `>= 3` absences non justifiées dans une même matière.
- `RULE_LOW_COURSE_AVG` (`HIGH` `< 8` / `MEDIUM` `8–9.99`) : moyenne insuffisante.
- `RULE_HIGH_ABSENCE` (`HIGH` `>= 5` / `MEDIUM` `3–4`) : absentéisme répété.
- `RULE_NEGATIVE_TREND` (`MEDIUM`) : chute d'au moins `2.0` points entre deux évaluations consécutives.
- `RULE_MULTI_FAIL` (`CRITICAL`) : au moins `2` matières non validées simultanément.

Chaque alerte stocke la règle exacte déclenchée, la justification chiffrée et une recommandation actionnable vers le tutorat ou la prise de rendez-vous.

---

## 3. Scénario de démonstration recommandé pour la soutenance (5–7 min)

1. **Présentation rapide** de la landing page (`http://localhost:4200`) et connexion avec le compte `omar.tazi@unismart.edu` (`STUDENT`) : montrer la moyenne, les absences, et les alertes critiques détectées automatiquement en `SOA-301`.
2. **Entraide & Démarches** : depuis Omar, consulter un tuteur (`lina.alami@unismart.edu`) et soumettre une demande administrative ; se connecter ensuite en `staff@unismart.edu` (`ADMIN_STAFF`) pour traiter et accepter la demande.
3. **Saisie enseignant & temps réel** : avec `prof.mansouri@unismart.edu` (`TEACHER`), saisir une note déclenchant la réévaluation Smart Advisor et montrer les notifications générées.
4. **Tests techniques SOA** :
   - Montrer la **Console SOA / XML / XPath** dans Angular (validation des 4 XSD + exécution XPath).
   - Montrer le WSDL généré (`/ws/academic?wsdl`), exécuter `generateCertificate` et un cas **SOAP Fault** dans **SoapUI**.
   - Montrer la collection **Postman** (y compris `401`/`403` RBAC et `409 Conflict` sur double réservation de salle).
