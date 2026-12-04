package edu.unismart.rest;

import edu.unismart.security.PublicEndpoint;
import edu.unismart.xml.XmlProcessingService;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import java.util.Map;

@Path("/xml")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class XmlResource {

    private final XmlProcessingService xmlService = new XmlProcessingService();

    @GET
    @Path("/validate-all")
    @PublicEndpoint
    public Response validateAllBundledDocuments() {
        return Response.ok(xmlService.validateAllBundledDocuments()).build();
    }

    @POST
    @Path("/validate")
    public Response validateCustomXml(Map<String, Object> body) {
        String schemaName = body.get("schemaName").toString();
        String xmlContent = body.get("xmlContent").toString();
        return Response.ok(xmlService.validateXmlContent(schemaName, xmlContent)).build();
    }

    @GET
    @Path("/xpath-demo")
    @PublicEndpoint
    public Response runDemoXPathQueries() {
        return Response.ok(xmlService.runAcademicDemoQueries()).build();
    }

    @POST
    @Path("/xpath")
    public Response evaluateXPath(Map<String, Object> body) {
        String documentName = body.get("documentName").toString();
        String expression = body.get("expression").toString();
        return Response.ok(xmlService.evaluateXPathOnResource(documentName, expression)).build();
    }
}
