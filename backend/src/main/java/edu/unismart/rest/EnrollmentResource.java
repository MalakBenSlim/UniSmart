package edu.unismart.rest;

import edu.unismart.model.enums.RoleName;
import edu.unismart.security.RolesAllowed;
import edu.unismart.service.AcademicManagementService;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import java.util.Map;

@Path("/enrollments")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class EnrollmentResource {

    private final AcademicManagementService academicService = new AcademicManagementService();

    @GET
    public Response list(@QueryParam("studentId") Long studentId) {
        return Response.ok(academicService.listEnrollments(studentId)).build();
    }

    @POST
    @RolesAllowed({RoleName.ADMIN})
    public Response create(Map<String, Object> body) {
        Long studentId = Long.valueOf(body.get("studentId").toString());
        Long courseId = Long.valueOf(body.get("courseId").toString());
        String year = body.get("academicYear") != null ? body.get("academicYear").toString() : "2025-2026";
        var created = academicService.enrollStudent(studentId, courseId, year);
        return Response.status(Response.Status.CREATED).entity(created).build();
    }
}
