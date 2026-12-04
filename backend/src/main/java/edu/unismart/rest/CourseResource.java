package edu.unismart.rest;

import edu.unismart.model.enums.RoleName;
import edu.unismart.security.RolesAllowed;
import edu.unismart.service.AcademicManagementService;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import java.util.Map;

@Path("/courses")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class CourseResource {

    private final AcademicManagementService academicService = new AcademicManagementService();

    @GET
    public Response list() {
        return Response.ok(academicService.listCourses()).build();
    }

    @POST
    @RolesAllowed({RoleName.ADMIN})
    public Response create(Map<String, Object> body) {
        Integer credits = body.get("credits") != null ? Integer.valueOf(body.get("credits").toString()) : 3;
        Double coeff = body.get("coefficient") != null ? Double.valueOf(body.get("coefficient").toString()) : 1.0;
        Integer sem = body.get("semester") != null ? Integer.valueOf(body.get("semester").toString()) : 1;
        Long deptId = Long.valueOf(body.get("departmentId").toString());

        var created = academicService.createCourse(
                body.get("code").toString(),
                body.get("title").toString(),
                body.get("description") != null ? body.get("description").toString() : null,
                credits,
                coeff,
                sem,
                deptId
        );
        return Response.status(Response.Status.CREATED).entity(created).build();
    }

    @PUT
    @Path("/{id}")
    @RolesAllowed({RoleName.ADMIN})
    public Response update(@PathParam("id") Long id, Map<String, Object> body) {
        Integer credits = body.get("credits") != null ? Integer.valueOf(body.get("credits").toString()) : null;
        Double coeff = body.get("coefficient") != null ? Double.valueOf(body.get("coefficient").toString()) : null;
        Integer sem = body.get("semester") != null ? Integer.valueOf(body.get("semester").toString()) : null;
        return Response.ok(academicService.updateCourse(
                id,
                body.get("title") != null ? body.get("title").toString() : null,
                body.get("description") != null ? body.get("description").toString() : null,
                credits, coeff, sem
        )).build();
    }

    @DELETE
    @Path("/{id}")
    @RolesAllowed({RoleName.ADMIN})
    public Response delete(@PathParam("id") Long id) {
        academicService.deleteCourse(id);
        return Response.noContent().build();
    }
}
