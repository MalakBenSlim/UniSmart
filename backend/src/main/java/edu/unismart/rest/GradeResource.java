package edu.unismart.rest;

import edu.unismart.model.enums.EvaluationType;
import edu.unismart.model.enums.RoleName;
import edu.unismart.security.AuthPrincipal;
import edu.unismart.security.RolesAllowed;
import edu.unismart.service.AcademicManagementService;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.Context;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.core.SecurityContext;
import java.util.Map;

@Path("/grades")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class GradeResource {

    private final AcademicManagementService academicService = new AcademicManagementService();

    @GET
    public Response list(@QueryParam("studentId") Long studentId) {
        return Response.ok(academicService.listGrades(studentId)).build();
    }

    @POST
    @RolesAllowed({RoleName.ADMIN, RoleName.TEACHER})
    public Response create(Map<String, Object> body, @Context SecurityContext sc) {
        AuthPrincipal principal = (AuthPrincipal) sc.getUserPrincipal();
        Long enrollmentId = Long.valueOf(body.get("enrollmentId").toString());
        EvaluationType type = body.get("evaluationType") != null
                ? EvaluationType.valueOf(body.get("evaluationType").toString()) : EvaluationType.EXAM;
        Double score = Double.valueOf(body.get("score").toString());
        Double weight = body.get("weight") != null ? Double.valueOf(body.get("weight").toString()) : 1.0;
        String comment = body.get("comment") != null ? body.get("comment").toString() : null;

        var saved = academicService.recordGrade(enrollmentId, type, score, weight, comment, principal.getUserId());
        return Response.status(Response.Status.CREATED).entity(saved).build();
    }
}
