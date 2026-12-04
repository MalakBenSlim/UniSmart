package edu.unismart.security;

import edu.unismart.model.enums.RoleName;
import jakarta.annotation.Priority;
import jakarta.ws.rs.Priorities;
import jakarta.ws.rs.container.ContainerRequestContext;
import jakarta.ws.rs.container.ContainerRequestFilter;
import jakarta.ws.rs.container.ResourceInfo;
import jakarta.ws.rs.core.Context;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.ext.Provider;
import java.util.Arrays;
import java.util.Map;

/**
 * Filtre JAX-RS appliquant le contrôle d'accès basé sur les rôles (RBAC) côté serveur.
 */
@Provider
@Priority(Priorities.AUTHORIZATION)
public class RbacFilter implements ContainerRequestFilter {

    @Context
    private ResourceInfo resourceInfo;

    @Override
    public void filter(ContainerRequestContext requestContext) {
        if ("OPTIONS".equalsIgnoreCase(requestContext.getMethod()) || resourceInfo == null) {
            return;
        }

        RolesAllowed allowed = null;
        if (resourceInfo.getResourceMethod() != null) {
            allowed = resourceInfo.getResourceMethod().getAnnotation(RolesAllowed.class);
        }
        if (allowed == null && resourceInfo.getResourceClass() != null) {
            allowed = resourceInfo.getResourceClass().getAnnotation(RolesAllowed.class);
        }
        if (allowed == null) {
            return;
        }

        if (!(requestContext.getSecurityContext().getUserPrincipal() instanceof AuthPrincipal principal)) {
            abortForbidden(requestContext, "Accès refusé : utilisateur non authentifié.");
            return;
        }

        boolean authorized = Arrays.stream(allowed.value())
                .anyMatch(principal::hasRole);
        if (!authorized) {
            abortForbidden(requestContext, "Accès refusé : rôle insuffisant pour cette opération.");
        }
    }

    private void abortForbidden(ContainerRequestContext ctx, String message) {
        ctx.abortWith(Response.status(Response.Status.FORBIDDEN)
                .type(MediaType.APPLICATION_JSON)
                .entity(Map.of("status", 403, "error", "Forbidden", "message", message))
                .build());
    }
}
