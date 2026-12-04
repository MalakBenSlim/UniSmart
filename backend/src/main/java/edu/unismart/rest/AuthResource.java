package edu.unismart.rest;

import edu.unismart.security.AuthPrincipal;
import edu.unismart.security.PublicEndpoint;
import edu.unismart.service.AuthService;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.Context;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.core.SecurityContext;
import java.util.Map;

@Path("/auth")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class AuthResource {

    private final AuthService authService = new AuthService();

    @POST
    @Path("/login")
    @PublicEndpoint
    public Response login(Map<String, Object> body) {
        String email = body != null && body.get("email") != null ? body.get("email").toString() : null;
        String password = body != null && body.get("password") != null ? body.get("password").toString() : null;
        boolean rememberMe = body != null && Boolean.TRUE.equals(body.get("rememberMe"));
        return Response.ok(authService.login(email, password, rememberMe)).build();
    }

    @POST
    @Path("/register")
    @PublicEndpoint
    public Response register(Map<String, Object> body) {
        String email = str(body, "email");
        String password = str(body, "password");
        String firstName = str(body, "firstName");
        String lastName = str(body, "lastName");
        String phone = str(body, "phone");
        Long classId = body != null && body.get("classId") != null
                ? Long.valueOf(body.get("classId").toString()) : null;
        return Response.status(Response.Status.CREATED)
                .entity(authService.registerStudent(email, password, firstName, lastName, phone, classId))
                .build();
    }

    @POST
    @Path("/forgot-password")
    @PublicEndpoint
    public Response forgotPassword(Map<String, Object> body) {
        return Response.ok(authService.initiatePasswordReset(str(body, "email"))).build();
    }

    @POST
    @Path("/reset-password")
    @PublicEndpoint
    public Response resetPassword(Map<String, Object> body) {
        authService.resetPassword(str(body, "token"), str(body, "newPassword"));
        return Response.ok(Map.of("message", "Mot de passe réinitialisé avec succès.")).build();
    }

    @GET
    @Path("/me")
    public Response me(@Context SecurityContext securityContext) {
        AuthPrincipal principal = (AuthPrincipal) securityContext.getUserPrincipal();
        return Response.ok(authService.getCurrentProfile(principal.getUserId())).build();
    }

    @GET
    @Path("/health")
    @PublicEndpoint
    public Response health() {
        return Response.ok(Map.of("status", "UP", "service", "UniSmart REST API")).build();
    }

    private String str(Map<String, Object> body, String key) {
        return body != null && body.get(key) != null ? body.get(key).toString() : null;
    }
}
