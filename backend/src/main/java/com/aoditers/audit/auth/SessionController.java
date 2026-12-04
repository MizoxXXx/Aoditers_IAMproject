package com.aoditers.audit.auth;

import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.util.Arrays;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/v1")
public class SessionController {
    @GetMapping("/session")
    public SessionResponse session(@AuthenticationPrincipal OidcUser user) {
        Set<String> recognizedRoles = Arrays.stream(ApplicationRole.values())
                .map(ApplicationRole::key)
                .collect(Collectors.toUnmodifiableSet());
        Set<String> roles = user.getAuthorities().stream()
                .map(GrantedAuthority::getAuthority)
                .filter(authority -> authority.startsWith("ROLE_"))
                .map(authority -> authority.substring("ROLE_".length()).toLowerCase())
                .filter(recognizedRoles::contains)
                .collect(Collectors.toUnmodifiableSet());
        if (roles.size() != 1) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "The session must contain exactly one recognized application role.");
        }
        String role = roles.iterator().next();
        return new SessionResponse(
                true,
                new Profile(user.getSubject(),
                        user.getClaimAsString("preferred_username"),
                        user.getClaimAsString("email"),
                        user.getClaimAsString("name")),
                role,
                permissionsFor(role));
    }

    @GetMapping("/csrf")
    public CsrfResponse csrf(CsrfToken csrfToken) {
        return new CsrfResponse(csrfToken.getToken(), csrfToken.getHeaderName());
    }

    private static Map<String, Boolean> permissionsFor(String role) {
        boolean admin = role.equals("admin_pam");
        boolean lead = role.equals("auditor_lead");
        boolean staff = role.equals("auditor_staff");
        return Map.of(
                "canCreateMission", admin || lead,
                "canUploadEvidence", admin || lead || staff,
                "canSignOff", admin || lead,
                "canApproveWorkSession", admin,
                "readOnly", role.equals("third_party_auditor") || role.equals("guest_observer"));
    }

    public record SessionResponse(boolean authenticated, Profile user, String role, Map<String, Boolean> permissions) {}
    public record Profile(String subject, String username, String email, String fullName) {}
    public record CsrfResponse(String token, String headerName) {}
}
