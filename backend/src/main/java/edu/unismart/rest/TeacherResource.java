package edu.unismart.rest;

import edu.unismart.model.Course;
import edu.unismart.model.Teacher;
import edu.unismart.model.enums.RoleName;
import edu.unismart.security.RolesAllowed;
import edu.unismart.service.AcademicManagementService;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.Map;

@Path("/teachers")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class TeacherResource {

    private final AcademicManagementService academicService = new AcademicManagementService();

    @GET
    @RolesAllowed({RoleName.ADMIN, RoleName.TEACHER, RoleName.STUDENT, RoleName.ADMIN_STAFF})
    public Response list() {
        return Response.ok(academicService.listTeachers().stream().map(this::toResponse).toList()).build();
    }

    @POST
    @RolesAllowed({RoleName.ADMIN})
    public Response create(Map<String, Object> body) {
        Long departmentId = Long.valueOf(body.get("departmentId").toString());
        var created = academicService.createTeacher(
                str(body, "email"),
                str(body, "password"),
                str(body, "firstName"),
                str(body, "lastName"),
                str(body, "phone"),
                str(body, "employeeCode"),
                str(body, "grade"),
                str(body, "specialization"),
                departmentId
        );
        return Response.status(Response.Status.CREATED).entity(toResponse(created)).build();
    }

    @POST
    @Path("/{teacherId}/courses/{courseId}")
    @RolesAllowed({RoleName.ADMIN})
    public Response assignCourse(@PathParam("teacherId") Long teacherId, @PathParam("courseId") Long courseId) {
        return Response.ok(toResponse(academicService.assignCourseToTeacher(teacherId, courseId))).build();
    }

    @DELETE
    @Path("/{id}")
    @RolesAllowed({RoleName.ADMIN})
    public Response delete(@PathParam("id") Long id) {
        academicService.deleteTeacher(id);
        return Response.noContent().build();
    }

    private String str(Map<String, Object> body, String key) {
        return body.get(key) != null ? body.get(key).toString() : null;
    }

    private Map<String, Object> toResponse(Teacher teacher) {
        Map<String, Object> response = new LinkedHashMap<>();
        response.put("id", teacher.getId());
        response.put("user", teacher.getUser());
        response.put("employeeCode", teacher.getEmployeeCode());
        response.put("grade", teacher.getGrade());
        response.put("specialization", teacher.getSpecialization());
        response.put("department", teacher.getDepartment());
        response.put("courses", teacher.getCourses().stream()
                .sorted(Comparator.comparing(Course::getCode))
                .map(course -> Map.of(
                        "id", course.getId(),
                        "code", course.getCode(),
                        "title", course.getTitle()))
                .toList());
        return response;
    }
}
