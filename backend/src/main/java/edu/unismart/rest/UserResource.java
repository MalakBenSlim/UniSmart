package edu.unismart.rest;

import edu.unismart.exception.ResourceNotFoundException;
import edu.unismart.model.User;
import edu.unismart.model.enums.RoleName;
import edu.unismart.repository.AcademicRepository;
import edu.unismart.repository.OperationsRepository;
import edu.unismart.repository.StudentRepository;
import edu.unismart.repository.TeacherRepository;
import edu.unismart.repository.UserRepository;
import edu.unismart.security.RolesAllowed;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import java.util.LinkedHashMap;
import java.util.Map;

@Path("/users")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class UserResource {

    private final UserRepository userRepo = new UserRepository();
    private final StudentRepository studentRepo = new StudentRepository();
    private final TeacherRepository teacherRepo = new TeacherRepository();
    private final AcademicRepository academicRepo = new AcademicRepository();
    private final OperationsRepository opsRepo = new OperationsRepository();

    @GET
    @RolesAllowed({RoleName.ADMIN})
    public Response listUsers() {
        return Response.ok(userRepo.findAll()).build();
    }

    @GET
    @Path("/staff")
    @RolesAllowed({RoleName.ADMIN, RoleName.STUDENT, RoleName.TEACHER, RoleName.ADMIN_STAFF})
    public Response listInterlocutors() {
        var staff = userRepo.findAll().stream()
                .filter(u -> u.getRoles().stream().anyMatch(r ->
                        r.getName() == RoleName.TEACHER || r.getName() == RoleName.ADMIN_STAFF))
                .toList();
        return Response.ok(staff).build();
    }

    @PATCH
    @Path("/{id}/toggle-active")
    @RolesAllowed({RoleName.ADMIN})
    public Response toggleActive(@PathParam("id") Long id) {
        User u = userRepo.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur introuvable : " + id));
        u.setActive(!Boolean.TRUE.equals(u.getActive()));
        return Response.ok(userRepo.update(u)).build();
    }

    @GET
    @Path("/stats")
    @RolesAllowed({RoleName.ADMIN, RoleName.ADMIN_STAFF})
    public Response globalStats() {
        Map<String, Object> stats = new LinkedHashMap<>();
        stats.put("totalUsers", userRepo.count());
        stats.put("totalStudents", studentRepo.count());
        stats.put("totalTeachers", teacherRepo.count());
        stats.put("totalDepartments", academicRepo.findAllDepartments().size());
        stats.put("totalCourses", academicRepo.findAllCourses().size());
        stats.put("pendingRequests", opsRepo.findAllAdministrativeRequests(edu.unismart.model.enums.RequestStatus.PENDING).size());
        var alerts = opsRepo.findAllAlerts();
        stats.put("totalAlerts", alerts.size());
        stats.put("activeAlerts", alerts.stream().filter(a -> !Boolean.TRUE.equals(a.getResolved())).count());
        return Response.ok(stats).build();
    }
}
