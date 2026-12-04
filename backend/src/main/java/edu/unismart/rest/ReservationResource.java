package edu.unismart.rest;

import edu.unismart.model.enums.RoleName;
import edu.unismart.security.AuthPrincipal;
import edu.unismart.security.RolesAllowed;
import edu.unismart.service.RoomReservationService;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.Context;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.core.SecurityContext;
import java.time.LocalDateTime;
import java.util.Map;

@Path("/reservations")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class ReservationResource {

    private final RoomReservationService roomService = new RoomReservationService();

    @GET
    public Response list() {
        return Response.ok(roomService.listReservations()).build();
    }

    @POST
    @RolesAllowed({RoleName.ADMIN, RoleName.TEACHER, RoleName.ADMIN_STAFF})
    public Response reserve(Map<String, Object> body, @Context SecurityContext sc) {
        AuthPrincipal principal = (AuthPrincipal) sc.getUserPrincipal();
        Long roomId = Long.valueOf(body.get("roomId").toString());
        Long courseId = body.get("courseId") != null && !body.get("courseId").toString().isBlank()
                ? Long.valueOf(body.get("courseId").toString()) : null;
        var created = roomService.reserveRoom(
                roomId,
                principal.getUserId(),
                courseId,
                LocalDateTime.parse(body.get("startTime").toString()),
                LocalDateTime.parse(body.get("endTime").toString()),
                body.get("purpose") != null ? body.get("purpose").toString() : null
        );
        return Response.status(Response.Status.CREATED).entity(created).build();
    }

    @PATCH
    @Path("/{id}/cancel")
    @RolesAllowed({RoleName.ADMIN, RoleName.TEACHER, RoleName.ADMIN_STAFF})
    public Response cancel(@PathParam("id") Long id) {
        return Response.ok(roomService.cancelReservation(id)).build();
    }
}
