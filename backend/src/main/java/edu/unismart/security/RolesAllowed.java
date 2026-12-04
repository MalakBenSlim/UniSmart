package edu.unismart.security;

import edu.unismart.model.enums.RoleName;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/**
 * Spécifie les rôles autorisés à invoquer une ressource ou méthode JAX-RS.
 */
@Retention(RetentionPolicy.RUNTIME)
@Target({ElementType.TYPE, ElementType.METHOD})
public @interface RolesAllowed {
    RoleName[] value();
}
