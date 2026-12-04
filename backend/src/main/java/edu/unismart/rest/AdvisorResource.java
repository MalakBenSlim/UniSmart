package edu.unismart.rest;

import edu.unismart.model.enums.RoleName;
import edu.unismart.security.RolesAllowed;
import edu.unismart.service.SmartAdvisorService;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;

@Path("/advisor")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class AdvisorResource {

    private final SmartAdvisorService advisorService = new SmartAdvisorService();

    @GET
    @Path("/dashboard")
    @RolesAllowed({RoleName.ADMIN, RoleName.TEACHER})
    public Response dashboard() {
        return Response.ok(advisorService.getDashboardStats()).build();
    }

    @GET
    @Path("/student/{studentId}")
    @RolesAllowed({RoleName.ADMIN, RoleName.TEACHER, RoleName.STUDENT})
    public Response studentRecommendations(@PathParam("studentId") Long studentId) {
        return Response.ok(advisorService.getStudentRecommendations(studentId)).build();
    }

    @POST
    @Path("/evaluate/{studentId}")
    @RolesAllowed({RoleName.ADMIN, RoleName.TEACHER})
    public Response evaluate(@PathParam("studentId") Long studentId) {
        return Response.ok(advisorService.evaluateStudent(studentId, true)).build();
    }

    @PATCH
    @Path("/alerts/{alertId}/resolve")
    @RolesAllowed({RoleName.ADMIN, RoleName.TEACHER})
    public Response resolve(@PathParam("alertId") Long alertId) {
        return Response.ok(advisorService.resolveAlert(alertId)).build();
    }
}
