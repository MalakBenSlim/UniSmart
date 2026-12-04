# Guide de Tests (Phase 3) : JUnit 5, Postman et SoapUI

## 1. Tests automatisés Java (JUnit 5 + H2)
- [BackendIntegrationTest.java](../../../backend/src/test/java/edu/unismart/BackendIntegrationTest.java) : tests de bout en bout (Auth/BCrypt/JWT, Smart Advisor, Tutorat, Demandes administratives, Anti-conflit RDV/Salles, SOAP + WSDL/Proxy, XML/XSD/XPath).
- [RbacAndSecurityTest.java](../../../backend/src/test/java/edu/unismart/RbacAndSecurityTest.java) : tests des filtres JAX-RS (`401 Unauthorized`, `403 Forbidden` sur rôle `STUDENT` tentant une action `ADMIN`, `409 Conflict`, cohérence des inscriptions).

## 2. Tests REST avec Postman
1. Importer `docs/tests/postman/UniSmart-REST-Collection.json` dans Postman.
2. Ajuster la variable `baseUrl` (`http://localhost:8080/unismart-backend/api`).
3. Exécuter **Login Admin** en premier : le script de test enregistre automatiquement le `token` JWT dans la collection.
4. Tester successivement les dossiers `1. Auth & Sécurité`, `2. Gestion Académique`, `3. Smart Academic Advisor`, `4. Tutorat, Demandes, RDV & Salles` et `5. XML / XSD / XPath`.

## 3. Tests SOAP avec SoapUI
1. Démarrer `AcademicSoapPublisher` (port `8085`) ou déployer le WAR sur Tomcat 10 (port `8080`).
2. Importer `docs/tests/soapui/UniSmart-AcademicService-soapui-project.xml` dans SoapUI.
3. Vérifier la génération du WSDL (`?wsdl`) et des schémas XSD associés (`?xsd=1`).
4. Exécuter les 5 opérations ainsi que le scénario **SOAP Fault - Not Found (99999)** pour vérifier le retour `<S:Fault>` structuré.
