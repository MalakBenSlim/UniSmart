package edu.unismart.rest;

import edu.unismart.security.AuthPrincipal;
import edu.unismart.service.NotificationService;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.Context;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.core.SecurityContext;

@Path("/notifications")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class NotificationResource {

    private final NotificationService notificationService = new NotificationService();

    @GET
    public Response listMyNotifications(@Context SecurityContext sc) {
        AuthPrincipal principal = (AuthPrincipal) sc.getUserPrincipal();
        return Response.ok(notificationService.getUserNotifications(principal.getUserId())).build();
    }

    @PATCH
    @Path("/{id}/read")
    public Response markRead(@PathParam("id") Long id, @Context SecurityContext sc) {
        AuthPrincipal principal = (AuthPrincipal) sc.getUserPrincipal();
        return Response.ok(notificationService.markAsRead(id, principal.getUserId())).build();
    }
}
