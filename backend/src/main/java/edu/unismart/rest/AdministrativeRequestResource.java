package edu.unismart.rest;

import edu.unismart.model.enums.RequestStatus;
import edu.unismart.model.enums.RequestType;
import edu.unismart.model.enums.RoleName;
import edu.unismart.security.AuthPrincipal;
import edu.unismart.security.RolesAllowed;
import edu.unismart.service.AdministrativeRequestService;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.Context;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.core.SecurityContext;
import java.util.Map;

@Path("/requests")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class AdministrativeRequestResource {

    private final AdministrativeRequestService requestService = new AdministrativeRequestService();

    @GET
    @RolesAllowed({RoleName.ADMIN, RoleName.ADMIN_STAFF, RoleName.STUDENT})
    public Response list(@QueryParam("status") String status, @QueryParam("studentId") Long studentId) {
        RequestStatus st = status != null && !status.isBlank() ? RequestStatus.valueOf(status.toUpperCase()) : null;
        return Response.ok(requestService.listRequests(st, studentId)).build();
    }

    @POST
    @RolesAllowed({RoleName.STUDENT})
    public Response submit(Map<String, Object> body, @Context SecurityContext sc) {
        AuthPrincipal principal = (AuthPrincipal) sc.getUserPrincipal();
        RequestType type = RequestType.valueOf(body.get("requestType").toString().toUpperCase());
        String description = body.get("description") != null ? body.get("description").toString() : null;
        return Response.status(Response.Status.CREATED)
                .entity(requestService.submitRequest(principal.getUserId(), type, description))
                .build();
    }

    @PATCH
    @Path("/{id}/process")
    @RolesAllowed({RoleName.ADMIN, RoleName.ADMIN_STAFF})
    public Response process(@PathParam("id") Long id, Map<String, Object> body, @Context SecurityContext sc) {
        AuthPrincipal principal = (AuthPrincipal) sc.getUserPrincipal();
        RequestStatus newStatus = RequestStatus.valueOf(body.get("status").toString().toUpperCase());
        String comment = body.get("adminComment") != null ? body.get("adminComment").toString() : null;
        return Response.ok(requestService.processRequest(id, principal.getUserId(), newStatus, comment)).build();
    }
}
