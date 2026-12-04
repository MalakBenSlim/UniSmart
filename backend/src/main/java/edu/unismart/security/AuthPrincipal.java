package edu.unismart.security;

import edu.unismart.model.enums.RoleName;
import java.security.Principal;
import java.util.Set;

public class AuthPrincipal implements Principal {

    private final Long userId;
    private final String email;
    private final Set<RoleName> roles;

    public AuthPrincipal(Long userId, String email, Set<RoleName> roles) {
        this.userId = userId;
        this.email = email;
        this.roles = roles;
    }

    @Override
    public String getName() {
        return email;
    }

    public Long getUserId() {
        return userId;
    }

    public String getEmail() {
        return email;
    }

    public Set<RoleName> getRoles() {
        return roles;
    }

    public boolean hasRole(RoleName role) {
        return roles != null && roles.contains(role);
    }
}
