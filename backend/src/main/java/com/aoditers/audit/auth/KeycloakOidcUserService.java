package com.aoditers.audit.auth;

import com.aoditers.audit.users.AppUser;
import com.aoditers.audit.users.AppUserRepository;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.client.oidc.userinfo.OidcUserService;
import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.oidc.user.DefaultOidcUser;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;

@Service
public class KeycloakOidcUserService extends OidcUserService {
    private final AppUserRepository appUserRepository;

    public KeycloakOidcUserService(AppUserRepository appUserRepository) {
        this.appUserRepository = appUserRepository;
    }

    @Override
    public OidcUser loadUser(
            org.springframework.security.oauth2.client.oidc.userinfo.OidcUserRequest userRequest)
            throws OAuth2AuthenticationException {
        OidcUser user = super.loadUser(userRequest);
        Set<ApplicationRole> roles = KeycloakRoleMapper.applicationRoles(user.getClaims());
        if (roles.size() != 1) {
            throw new OAuth2AuthenticationException(new OAuth2Error(
                    "invalid_user_role",
                    "The account must have exactly one recognized AuditPlateform application role.",
                    null));
        }

        Set<GrantedAuthority> authorities = new HashSet<>(user.getAuthorities());
        roles.forEach(role -> authorities.add(new SimpleGrantedAuthority(role.authority())));
        synchronizeUser(user.getClaims());
        return new DefaultOidcUser(authorities, user.getIdToken(), user.getUserInfo());
    }

    private void synchronizeUser(Map<String, Object> claims) {
        String subject = requiredClaim(claims, "sub");
        String username = optionalClaim(claims, "preferred_username", subject);
        String displayName = optionalClaim(claims, "name", username);
        AppUser appUser = appUserRepository.findByKeycloakSub(subject)
                .orElseGet(() -> AppUser.create(subject, username, displayName));

        appUser.setUsername(username);
        appUser.setEmail(optionalClaim(claims, "email", null));
        appUser.setDisplayName(displayName);
        appUser.setDepartment(optionalClaim(claims, "department", null));
        appUser.setJobTitle(optionalClaim(claims, "job_title", null));
        appUser.setUpdatedAt(Instant.now());
        appUserRepository.save(appUser);
    }

    private static String requiredClaim(Map<String, Object> claims, String name) {
        String value = optionalClaim(claims, name, null);
        if (value == null || value.isBlank()) {
            throw new OAuth2AuthenticationException(new OAuth2Error(
                    "invalid_user_profile", "The identity provider omitted a required claim.", null));
        }
        return value;
    }

    private static String optionalClaim(Map<String, Object> claims, String name, String fallback) {
        Object value = claims.get(name);
        return value instanceof String text && !text.isBlank() ? text : fallback;
    }
}
