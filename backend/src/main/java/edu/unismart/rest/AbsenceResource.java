package edu.unismart.rest;

import edu.unismart.model.enums.RoleName;
import edu.unismart.security.AuthPrincipal;
import edu.unismart.security.RolesAllowed;
import edu.unismart.service.AcademicManagementService;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.Context;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.core.SecurityContext;
import java.time.LocalDate;
import java.util.Map;

@Path("/absences")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class AbsenceResource {

    private final AcademicManagementService academicService = new AcademicManagementService();

    @GET
    public Response list(@QueryParam("studentId") Long studentId) {
        return Response.ok(academicService.listAbsences(studentId)).build();
    }

    @POST
    @RolesAllowed({RoleName.ADMIN, RoleName.TEACHER})
    public Response create(Map<String, Object> body, @Context SecurityContext sc) {
        AuthPrincipal principal = (AuthPrincipal) sc.getUserPrincipal();
        Long studentId = Long.valueOf(body.get("studentId").toString());
        Long courseId = Long.valueOf(body.get("courseId").toString());
        LocalDate date = body.get("absenceDate") != null
                ? LocalDate.parse(body.get("absenceDate").toString()) : LocalDate.now();
        Integer hours = body.get("durationHours") != null
                ? Integer.valueOf(body.get("durationHours").toString()) : 2;
        Boolean justified = body.get("justified") != null && Boolean.parseBoolean(body.get("justified").toString());
        String note = body.get("justificationNote") != null ? body.get("justificationNote").toString() : null;

        var saved = academicService.recordAbsence(studentId, courseId, date, hours, justified, note, principal.getUserId());
        return Response.status(Response.Status.CREATED).entity(saved).build();
    }

    @PATCH
    @Path("/{id}/justify")
    @RolesAllowed({RoleName.ADMIN, RoleName.TEACHER, RoleName.ADMIN_STAFF})
    public Response justify(@PathParam("id") Long id, Map<String, Object> body) {
        String note = body != null && body.get("justificationNote") != null
                ? body.get("justificationNote").toString() : "Justificatif validé";
        return Response.ok(academicService.justifyAbsence(id, note)).build();
    }
}
