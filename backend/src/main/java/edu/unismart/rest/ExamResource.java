package edu.unismart.rest;

import edu.unismart.model.enums.RoleName;
import edu.unismart.security.AuthPrincipal;
import edu.unismart.security.RolesAllowed;
import edu.unismart.service.ExamGeneratorService;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.Context;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.core.SecurityContext;
import java.util.Map;

@Path("/exams")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class ExamResource {

    private final ExamGeneratorService examService = new ExamGeneratorService();

    @GET
    @RolesAllowed({RoleName.ADMIN, RoleName.TEACHER, RoleName.STUDENT})
    public Response list(@Context SecurityContext sc) {
        AuthPrincipal p = (AuthPrincipal) sc.getUserPrincipal();
        boolean publishedOnly = !p.hasRole(RoleName.ADMIN) && !p.hasRole(RoleName.TEACHER);
        return Response.ok(examService.listQuizzes(publishedOnly)).build();
    }

    @GET
    @Path("/{id}")
    @RolesAllowed({RoleName.ADMIN, RoleName.TEACHER, RoleName.STUDENT})
    public Response get(@PathParam("id") Long id) {
        return Response.ok(examService.getQuiz(id)).build();
    }

    @POST
    @RolesAllowed({RoleName.ADMIN, RoleName.TEACHER})
    public Response create(Map<String, Object> body, @Context SecurityContext sc) {
        AuthPrincipal p = (AuthPrincipal) sc.getUserPrincipal();
        return Response.status(Response.Status.CREATED)
                .entity(examService.createOrUpdateQuiz(null, body, p.getUserId()))
                .build();
    }

    @PUT
    @Path("/{id}")
    @RolesAllowed({RoleName.ADMIN, RoleName.TEACHER})
    public Response update(@PathParam("id") Long id, Map<String, Object> body, @Context SecurityContext sc) {
        AuthPrincipal p = (AuthPrincipal) sc.getUserPrincipal();
        return Response.ok(examService.createOrUpdateQuiz(id, body, p.getUserId())).build();
    }

    @PATCH
    @Path("/{id}/publish")
    @RolesAllowed({RoleName.ADMIN, RoleName.TEACHER})
    public Response publish(@PathParam("id") Long id, Map<String, Object> body) {
        boolean published = body == null || !Boolean.FALSE.equals(body.get("published"));
        return Response.ok(examService.setPublished(id, published)).build();
    }

    @DELETE
    @Path("/{id}")
    @RolesAllowed({RoleName.ADMIN, RoleName.TEACHER})
    public Response delete(@PathParam("id") Long id) {
        examService.deleteQuiz(id);
        return Response.noContent().build();
    }

    @POST
    @Path("/{id}/submit")
    @RolesAllowed({RoleName.STUDENT, RoleName.ADMIN})
    @SuppressWarnings("unchecked")
    public Response submit(@PathParam("id") Long id, Map<String, Object> body, @Context SecurityContext sc) {
        AuthPrincipal p = (AuthPrincipal) sc.getUserPrincipal();
        Long studentId = body != null && body.get("studentId") != null
                ? Long.valueOf(body.get("studentId").toString())
                : p.getStudentId();
        Map<String, Object> answers = body != null && body.get("answers") instanceof Map
                ? (Map<String, Object>) body.get("answers")
                : Map.of();
        return Response.ok(examService.submitQuiz(id, studentId, answers)).build();
    }

    @GET
    @Path("/submissions/my")
    @RolesAllowed({RoleName.STUDENT, RoleName.ADMIN, RoleName.TEACHER})
    public Response mySubmissions(@Context SecurityContext sc) {
        AuthPrincipal p = (AuthPrincipal) sc.getUserPrincipal();
        if (p.getStudentId() == null) {
            return Response.ok(java.util.List.of()).build();
        }
        return Response.ok(examService.listStudentSubmissions(p.getStudentId())).build();
    }
}
