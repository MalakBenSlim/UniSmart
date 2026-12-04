package edu.unismart.rest;

import edu.unismart.model.enums.AppointmentStatus;
import edu.unismart.model.enums.RoleName;
import edu.unismart.security.AuthPrincipal;
import edu.unismart.security.RolesAllowed;
import edu.unismart.service.AppointmentService;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.Context;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.core.SecurityContext;
import java.time.DayOfWeek;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.Map;

@Path("/appointments")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class AppointmentResource {

    private final AppointmentService appointmentService = new AppointmentService();

    @GET
    @Path("/availabilities")
    public Response listAvailabilities(@QueryParam("userId") Long userId) {
        return Response.ok(appointmentService.listAvailabilities(userId)).build();
    }

    @POST
    @Path("/availabilities")
    @RolesAllowed({RoleName.TEACHER, RoleName.ADMIN_STAFF, RoleName.ADMIN, RoleName.STUDENT})
    public Response addAvailability(Map<String, Object> body, @Context SecurityContext sc) {
        AuthPrincipal principal = (AuthPrincipal) sc.getUserPrincipal();
        var slot = appointmentService.addAvailability(
                principal.getUserId(),
                DayOfWeek.valueOf(body.get("dayOfWeek").toString().toUpperCase()),
                LocalTime.parse(body.get("startTime").toString()),
                LocalTime.parse(body.get("endTime").toString()),
                body.get("slotType") != null ? body.get("slotType").toString() : "APPOINTMENT"
        );
        return Response.status(Response.Status.CREATED).entity(slot).build();
    }

    @DELETE
    @Path("/availabilities/{id}")
    @RolesAllowed({RoleName.TEACHER, RoleName.ADMIN_STAFF, RoleName.ADMIN, RoleName.STUDENT})
    public Response deleteAvailability(@PathParam("id") Long id) {
        appointmentService.deleteAvailability(id);
        return Response.noContent().build();
    }

    @GET
    public Response list(@QueryParam("studentId") Long studentId, @QueryParam("staffUserId") Long staffUserId) {
        return Response.ok(appointmentService.listAppointments(studentId, staffUserId)).build();
    }

    @POST
    @RolesAllowed({RoleName.STUDENT})
    public Response book(Map<String, Object> body, @Context SecurityContext sc) {
        AuthPrincipal principal = (AuthPrincipal) sc.getUserPrincipal();
        var appt = appointmentService.bookAppointment(
                principal.getUserId(),
                Long.valueOf(body.get("staffUserId").toString()),
                LocalDateTime.parse(body.get("startTime").toString()),
                LocalDateTime.parse(body.get("endTime").toString()),
                body.get("subject") != null ? body.get("subject").toString() : null,
                body.get("notes") != null ? body.get("notes").toString() : null
        );
        return Response.status(Response.Status.CREATED).entity(appt).build();
    }

    @PATCH
    @Path("/{id}/status")
    @RolesAllowed({RoleName.TEACHER, RoleName.ADMIN_STAFF, RoleName.ADMIN, RoleName.STUDENT})
    public Response updateStatus(@PathParam("id") Long id, Map<String, Object> body) {
        AppointmentStatus st = AppointmentStatus.valueOf(body.get("status").toString().toUpperCase());
        String notes = body.get("notes") != null ? body.get("notes").toString() : null;
        return Response.ok(appointmentService.updateAppointmentStatus(id, st, notes)).build();
    }
}
