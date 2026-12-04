package com.aoditers.audit.auth;

import java.util.Collection;
import java.util.LinkedHashSet;
import java.util.Map;
import java.util.Set;

public final class KeycloakRoleMapper {
    private KeycloakRoleMapper() {}

    public static Set<ApplicationRole> applicationRoles(Map<String, Object> claims) {
        Object realmAccessClaim = claims.get("realm_access");
        if (!(realmAccessClaim instanceof Map<?, ?> realmAccess)) return Set.of();
        Object rolesClaim = realmAccess.get("roles");
        if (!(rolesClaim instanceof Collection<?> roles)) return Set.of();

        Set<ApplicationRole> mapped = new LinkedHashSet<>();
        for (Object role : roles) {
            if (role instanceof String roleName) {
                ApplicationRole applicationRole = ApplicationRole.fromKeycloakRole(roleName);
                if (applicationRole != null) mapped.add(applicationRole);
            }
        }
        return Set.copyOf(mapped);
    }
}
