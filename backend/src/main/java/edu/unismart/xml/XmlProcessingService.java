package edu.unismart.xml;

import edu.unismart.exception.BadRequestException;
import org.w3c.dom.Document;
import org.w3c.dom.NodeList;
import javax.xml.XMLConstants;
import javax.xml.parsers.DocumentBuilder;
import javax.xml.parsers.DocumentBuilderFactory;
import javax.xml.transform.stream.StreamSource;
import javax.xml.validation.Schema;
import javax.xml.validation.SchemaFactory;
import javax.xml.validation.Validator;
import javax.xml.xpath.XPath;
import javax.xml.xpath.XPathConstants;
import javax.xml.xpath.XPathFactory;
import java.io.InputStream;
import java.io.StringReader;
import java.util.*;

/**
 * Service JAXP pour la validation XML/XSD et l'exécution de requêtes XPath
 * sur les documents universitaires d'UniSmart.
 */
public class XmlProcessingService {

    private static final Map<String, String> BUNDLED_PAIRS = Map.of(
            "student.xml", "student.xsd",
            "teacher.xml", "teacher.xsd",
            "academic-record.xml", "academic-record.xsd",
            "administrative-request.xml", "administrative-request.xsd"
    );

    public Map<String, Object> validateAllBundledDocuments() {
        Map<String, Object> results = new LinkedHashMap<>();
        for (Map.Entry<String, String> entry : BUNDLED_PAIRS.entrySet()) {
            results.put(entry.getKey(), validateBundled(entry.getKey(), entry.getValue()));
        }
        return results;
    }

    public Map<String, Object> validateBundled(String xmlName, String xsdName) {
        try (InputStream xmlStream = openResource("xml/" + xmlName);
             InputStream xsdStream = openResource("xml/" + xsdName)) {
            if (xmlStream == null || xsdStream == null) {
                throw new BadRequestException("Ressource XML ou XSD introuvable : " + xmlName);
            }
            SchemaFactory factory = SchemaFactory.newInstance(XMLConstants.W3C_XML_SCHEMA_NS_URI);
            Schema schema = factory.newSchema(new StreamSource(xsdStream));
            Validator validator = schema.newValidator();
            validator.validate(new StreamSource(xmlStream));
            return Map.of("document", xmlName, "schema", xsdName, "valid", true, "message", "Document XML conforme au schéma XSD.");
        } catch (Exception ex) {
            return Map.of("document", xmlName, "schema", xsdName, "valid", false, "message", ex.getMessage());
        }
    }

    public Map<String, Object> validateXmlContent(String schemaName, String xmlContent) {
        if (schemaName == null || xmlContent == null || xmlContent.isBlank()) {
            throw new BadRequestException("Nom du schéma et contenu XML obligatoires.");
        }
        try (InputStream xsdStream = openResource("xml/" + schemaName)) {
            if (xsdStream == null) {
                throw new BadRequestException("Schéma XSD introuvable : " + schemaName);
            }
            SchemaFactory factory = SchemaFactory.newInstance(XMLConstants.W3C_XML_SCHEMA_NS_URI);
            Schema schema = factory.newSchema(new StreamSource(xsdStream));
            Validator validator = schema.newValidator();
            validator.validate(new StreamSource(new StringReader(xmlContent)));
            return Map.of("schema", schemaName, "valid", true, "message", "Validation XSD réussie.");
        } catch (Exception ex) {
            return Map.of("schema", schemaName, "valid", false, "message", ex.getMessage());
        }
    }

    public List<String> evaluateXPathOnResource(String documentName, String expression) {
        if (documentName == null || expression == null || expression.isBlank()) {
            throw new BadRequestException("Document et expression XPath obligatoires.");
        }
        try (InputStream xmlStream = openResource("xml/" + documentName)) {
            if (xmlStream == null) {
                throw new BadRequestException("Document XML introuvable : " + documentName);
            }
            DocumentBuilderFactory dbf = DocumentBuilderFactory.newInstance();
            // Namespace-aware false pour permettre les requêtes XPath concises de type //student[...]
            dbf.setNamespaceAware(false);
            DocumentBuilder builder = dbf.newDocumentBuilder();
            Document doc = builder.parse(xmlStream);

            XPath xpath = XPathFactory.newInstance().newXPath();
            NodeList nodes = (NodeList) xpath.evaluate(expression, doc, XPathConstants.NODESET);
            List<String> matches = new ArrayList<>();
            for (int i = 0; i < nodes.getLength(); i++) {
                matches.add(nodes.item(i).getTextContent().trim());
            }
            return matches;
        } catch (Exception ex) {
            throw new BadRequestException("Erreur d'exécution XPath : " + ex.getMessage());
        }
    }

    public Map<String, Object> runAcademicDemoQueries() {
        Map<String, Object> demo = new LinkedHashMap<>();
        demo.put("studentsInClass_GL_L3",
                evaluateXPathOnResource("student.xml", "//student[classCode='GL-L3']/fullName"));
        demo.put("studentsWithAverageBelow10",
                evaluateXPathOnResource("academic-record.xml", "//record[courses/course/average < 10]/studentName"));
        demo.put("coursesOfStudent_ETU_2025_102",
                evaluateXPathOnResource("academic-record.xml", "//record[studentNumber='ETU-2025-102']/courses/course/title"));
        demo.put("pendingAdministrativeRequests",
                evaluateXPathOnResource("administrative-request.xml", "//request[status='PENDING']/referenceNumber"));
        return demo;
    }

    private InputStream openResource(String path) {
        return Thread.currentThread().getContextClassLoader().getResourceAsStream(path);
    }
}
