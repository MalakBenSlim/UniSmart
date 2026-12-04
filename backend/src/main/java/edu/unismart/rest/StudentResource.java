package edu.unismart.rest;

import edu.unismart.model.enums.RoleName;
import edu.unismart.security.RolesAllowed;
import edu.unismart.service.AcademicManagementService;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import java.time.LocalDate;
import java.util.Map;

@Path("/students")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class StudentResource {

    private final AcademicManagementService academicService = new AcademicManagementService();

    @GET
    @RolesAllowed({RoleName.ADMIN, RoleName.TEACHER, RoleName.ADMIN_STAFF})
    public Response search(@QueryParam("q") String query,
                           @QueryParam("classId") Long classId,
                           @QueryParam("departmentId") Long departmentId,
                           @QueryParam("level") String level) {
        return Response.ok(academicService.searchStudents(query, classId, departmentId, level)).build();
    }

    @GET
    @Path("/{id}")
    @RolesAllowed({RoleName.ADMIN, RoleName.TEACHER, RoleName.ADMIN_STAFF, RoleName.STUDENT})
    public Response getById(@PathParam("id") Long id) {
        return Response.ok(academicService.getStudentById(id)).build();
    }

    @GET
    @Path("/{id}/record")
    @RolesAllowed({RoleName.ADMIN, RoleName.TEACHER, RoleName.ADMIN_STAFF, RoleName.STUDENT})
    public Response getAcademicRecord(@PathParam("id") Long id) {
        return Response.ok(academicService.getStudentAcademicRecord(id)).build();
    }

    @POST
    @RolesAllowed({RoleName.ADMIN})
    public Response create(Map<String, Object> body) {
        LocalDate birthDate = body.get("birthDate") != null && !body.get("birthDate").toString().isBlank()
                ? LocalDate.parse(body.get("birthDate").toString()) : null;
        Long classId = Long.valueOf(body.get("classId").toString());
        var created = academicService.createStudent(
                str(body, "email"),
                str(body, "password"),
                str(body, "firstName"),
                str(body, "lastName"),
                str(body, "phone"),
                str(body, "studentNumber"),
                birthDate,
                classId
        );
        return Response.status(Response.Status.CREATED).entity(created).build();
    }

    @PUT
    @Path("/{id}")
    @RolesAllowed({RoleName.ADMIN})
    public Response update(@PathParam("id") Long id, Map<String, Object> body) {
        Long classId = body.get("classId") != null ? Long.valueOf(body.get("classId").toString()) : null;
        var updated = academicService.updateStudent(
                id,
                str(body, "firstName"),
                str(body, "lastName"),
                str(body, "phone"),
                classId
        );
        return Response.ok(updated).build();
    }

    @DELETE
    @Path("/{id}")
    @RolesAllowed({RoleName.ADMIN})
    public Response delete(@PathParam("id") Long id) {
        academicService.deleteStudent(id);
        return Response.noContent().build();
    }

    private String str(Map<String, Object> body, String key) {
        return body.get(key) != null ? body.get(key).toString() : null;
    }
}
