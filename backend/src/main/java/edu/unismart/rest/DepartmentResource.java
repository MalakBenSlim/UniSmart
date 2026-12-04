package edu.unismart.rest;

import edu.unismart.model.enums.RoleName;
import edu.unismart.security.PublicEndpoint;
import edu.unismart.security.RolesAllowed;
import edu.unismart.service.AcademicManagementService;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import java.util.Map;

@Path("/departments")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class DepartmentResource {

    private final AcademicManagementService academicService = new AcademicManagementService();

    @GET
    @PublicEndpoint
    public Response list() {
        return Response.ok(academicService.listDepartments()).build();
    }

    @POST
    @RolesAllowed({RoleName.ADMIN})
    public Response create(Map<String, Object> body) {
        var d = academicService.createDepartment(
                str(body, "code"),
                str(body, "name"),
                str(body, "description")
        );
        return Response.status(Response.Status.CREATED).entity(d).build();
    }

    @PUT
    @Path("/{id}")
    @RolesAllowed({RoleName.ADMIN})
    public Response update(@PathParam("id") Long id, Map<String, Object> body) {
        return Response.ok(academicService.updateDepartment(
                id, str(body, "code"), str(body, "name"), str(body, "description")
        )).build();
    }

    @DELETE
    @Path("/{id}")
    @RolesAllowed({RoleName.ADMIN})
    public Response delete(@PathParam("id") Long id) {
        academicService.deleteDepartment(id);
        return Response.noContent().build();
    }

    private String str(Map<String, Object> body, String key) {
        return body != null && body.get(key) != null ? body.get(key).toString() : null;
    }
}
