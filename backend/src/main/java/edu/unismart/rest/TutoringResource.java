package edu.unismart.rest;

import edu.unismart.model.enums.RoleName;
import edu.unismart.security.AuthPrincipal;
import edu.unismart.security.RolesAllowed;
import edu.unismart.service.TutoringService;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.Context;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.core.SecurityContext;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@Path("/tutoring")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class TutoringResource {

    private final TutoringService tutoringService = new TutoringService();

    @GET
    @Path("/tutors")
    public Response listTutors(@QueryParam("courseId") Long courseId) {
        return Response.ok(tutoringService.searchTutors(courseId)).build();
    }

    @GET
    @Path("/tutors/{studentId}/skills")
    public Response tutorSkills(@PathParam("studentId") Long studentId) {
        return Response.ok(tutoringService.getTutorSkills(studentId)).build();
    }

    @POST
    @Path("/become-tutor")
    @RolesAllowed({RoleName.STUDENT})
    @SuppressWarnings("unchecked")
    public Response becomeTutor(Map<String, Object> body, @Context SecurityContext sc) {
        AuthPrincipal principal = (AuthPrincipal) sc.getUserPrincipal();
        String bio = body.get("bio") != null ? body.get("bio").toString() : "";
        String note = body.get("proficiencyNote") != null ? body.get("proficiencyNote").toString() : null;
        List<Long> courseIds = body.get("courseIds") instanceof List<?> list
                ? list.stream().map(o -> Long.valueOf(o.toString())).toList()
                : List.of();
        return Response.ok(tutoringService.activateTutorProfile(principal.getUserId(), bio, courseIds, note)).build();
    }

    @GET
    @Path("/requests")
    public Response listRequests(@QueryParam("studentId") Long studentId) {
        return Response.ok(tutoringService.listRequests(studentId)).build();
    }

    @POST
    @Path("/requests")
    @RolesAllowed({RoleName.STUDENT})
    public Response createRequest(Map<String, Object> body, @Context SecurityContext sc) {
        AuthPrincipal principal = (AuthPrincipal) sc.getUserPrincipal();
        Long tutorStudentId = Long.valueOf(body.get("tutorStudentId").toString());
        Long courseId = Long.valueOf(body.get("courseId").toString());
        String msg = body.get("message") != null ? body.get("message").toString() : "";
        LocalDateTime pref = body.get("preferredDate") != null && !body.get("preferredDate").toString().isBlank()
                ? LocalDateTime.parse(body.get("preferredDate").toString()) : null;
        return Response.status(Response.Status.CREATED)
                .entity(tutoringService.createRequest(principal.getUserId(), tutorStudentId, courseId, msg, pref))
                .build();
    }

    @PATCH
    @Path("/requests/{id}/respond")
    @RolesAllowed({RoleName.STUDENT})
    public Response respond(@PathParam("id") Long id, Map<String, Object> body, @Context SecurityContext sc) {
        AuthPrincipal principal = (AuthPrincipal) sc.getUserPrincipal();
        boolean accept = Boolean.parseBoolean(body.get("accept").toString());
        LocalDateTime scheduledAt = body.get("scheduledAt") != null && !body.get("scheduledAt").toString().isBlank()
                ? LocalDateTime.parse(body.get("scheduledAt").toString()) : null;
        String location = body.get("location") != null ? body.get("location").toString() : null;
        return Response.ok(tutoringService.respondToRequest(id, principal.getUserId(), accept, scheduledAt, location)).build();
    }

    @GET
    @Path("/sessions")
    public Response listSessions(@QueryParam("studentId") Long studentId) {
        return Response.ok(tutoringService.listSessions(studentId)).build();
    }

    @POST
    @Path("/sessions/{id}/evaluate")
    @RolesAllowed({RoleName.STUDENT})
    public Response evaluateSession(@PathParam("id") Long id, Map<String, Object> body, @Context SecurityContext sc) {
        AuthPrincipal principal = (AuthPrincipal) sc.getUserPrincipal();
        Integer rating = Integer.valueOf(body.get("rating").toString());
        String feedback = body.get("feedback") != null ? body.get("feedback").toString() : "";
        return Response.ok(tutoringService.evaluateSession(id, principal.getUserId(), rating, feedback)).build();
    }
}
