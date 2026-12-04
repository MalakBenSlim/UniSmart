package edu.unismart.rest;

import edu.unismart.model.enums.RoleName;
import edu.unismart.security.PublicEndpoint;
import edu.unismart.security.RolesAllowed;
import edu.unismart.service.AcademicManagementService;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import java.util.Map;

@Path("/classes")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class ClassResource {

    private final AcademicManagementService academicService = new AcademicManagementService();

    @GET
    @PublicEndpoint
    public Response list() {
        return Response.ok(academicService.listClasses()).build();
    }

    @POST
    @RolesAllowed({RoleName.ADMIN})
    public Response create(Map<String, Object> body) {
        var created = academicService.createClass(
                body.get("code").toString(),
                body.get("name").toString(),
                body.get("academicLevel").toString(),
                body.get("academicYear") != null ? body.get("academicYear").toString() : "2025-2026",
                Long.valueOf(body.get("departmentId").toString())
        );
        return Response.status(Response.Status.CREATED).entity(created).build();
    }

    @DELETE
    @Path("/{id}")
    @RolesAllowed({RoleName.ADMIN})
    public Response delete(@PathParam("id") Long id) {
        academicService.deleteClass(id);
        return Response.noContent().build();
    }
}
