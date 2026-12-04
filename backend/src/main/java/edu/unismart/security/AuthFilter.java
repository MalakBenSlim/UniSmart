package edu.unismart.security;

import jakarta.annotation.Priority;
import jakarta.ws.rs.Priorities;
import jakarta.ws.rs.container.ContainerRequestContext;
import jakarta.ws.rs.container.ContainerRequestFilter;
import jakarta.ws.rs.container.ResourceInfo;
import jakarta.ws.rs.core.Context;
import jakarta.ws.rs.core.HttpHeaders;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.core.SecurityContext;
import jakarta.ws.rs.ext.Provider;
import java.security.Principal;
import java.util.Map;

/**
 * Filtre JAX-RS d'authentification vérifiant le jeton Bearer JWT.
 */
@Provider
@Priority(Priorities.AUTHENTICATION)
public class AuthFilter implements ContainerRequestFilter {

    private final JwtService jwtService = new JwtService();

    @Context
    private ResourceInfo resourceInfo;

    @Override
    public void filter(ContainerRequestContext requestContext) {
        if ("OPTIONS".equalsIgnoreCase(requestContext.getMethod())) {
            return;
        }
        if (isPublic()) {
            return;
        }

        String authHeader = requestContext.getHeaderString(HttpHeaders.AUTHORIZATION);
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            abortUnauthorized(requestContext, "Authentification requise : jeton Bearer manquant.");
            return;
        }

        String token = authHeader.substring("Bearer ".length()).trim();
        AuthPrincipal principal = jwtService.parseToken(token);
        if (principal == null || principal.getUserId() == null) {
            abortUnauthorized(requestContext, "Jeton JWT invalide ou expiré.");
            return;
        }

        final SecurityContext current = requestContext.getSecurityContext();
        requestContext.setSecurityContext(new SecurityContext() {
            @Override
            public Principal getUserPrincipal() {
                return principal;
            }

            @Override
            public boolean isUserInRole(String role) {
                return principal.getRoles().stream().anyMatch(r -> r.name().equals(role));
            }

            @Override
            public boolean isSecure() {
                return current != null && current.isSecure();
            }

            @Override
            public String getAuthenticationScheme() {
                return "Bearer";
            }
        });
    }

    private boolean isPublic() {
        if (resourceInfo == null) return false;
        if (resourceInfo.getResourceMethod() != null &&
                resourceInfo.getResourceMethod().isAnnotationPresent(PublicEndpoint.class)) {
            return true;
        }
        return resourceInfo.getResourceClass() != null &&
                resourceInfo.getResourceClass().isAnnotationPresent(PublicEndpoint.class);
    }

    private void abortUnauthorized(ContainerRequestContext ctx, String message) {
        ctx.abortWith(Response.status(Response.Status.UNAUTHORIZED)
                .type(MediaType.APPLICATION_JSON)
                .entity(Map.of("status", 401, "error", "Unauthorized", "message", message))
                .build());
    }
}
