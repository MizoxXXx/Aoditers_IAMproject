package com.aoditers.audit.auth;

import org.junit.jupiter.api.Test;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.core.oidc.OidcIdToken;
import org.springframework.security.oauth2.core.oidc.OidcUserInfo;
import org.springframework.security.oauth2.core.oidc.user.DefaultOidcUser;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.Map;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class SessionControllerTest {
    private final SessionController controller = new SessionController();

    @Test
    void returnsOneRecognizedApplicationRole() {
        OidcUser user = oidcUser(
                Set.<GrantedAuthority>of(new SimpleGrantedAuthority("ROLE_AUDITOR_LEAD")),
                "subject-1");

        SessionController.SessionResponse response = controller.session(user);

        assertThat(response.authenticated()).isTrue();
        assertThat(response.role()).isEqualTo("auditor_lead");
        assertThat(response.permissions().get("canCreateMission")).isTrue();
        assertThat(response.permissions().get("canSignOff")).isTrue();
    }

    @Test
    void rejectsAmbiguousApplicationRoles() {
        OidcUser user = oidcUser(Set.<GrantedAuthority>of(
                new SimpleGrantedAuthority("ROLE_AUDITOR_LEAD"),
                new SimpleGrantedAuthority("ROLE_GUEST_OBSERVER")), "subject-1");

        assertThatThrownBy(() -> controller.session(user))
                .isInstanceOf(ResponseStatusException.class)
                .hasMessageContaining("exactly one recognized application role");
    }

    @Test
    void rejectsSessionWithoutRecognizedApplicationRole() {
        OidcUser user = oidcUser(
                Set.<GrantedAuthority>of(new SimpleGrantedAuthority("ROLE_UNRECOGNIZED")),
                "subject-1");

        assertThatThrownBy(() -> controller.session(user))
                .isInstanceOf(ResponseStatusException.class);
    }

    private static OidcUser oidcUser(Set<? extends GrantedAuthority> authorities, String subject) {
        Instant now = Instant.now();
        Map<String, Object> claims = Map.of(
                "sub", subject,
                "preferred_username", "lead.auditor",
                "email", "lead@example.com",
                "name", "Lead Auditor");
        OidcIdToken idToken = new OidcIdToken("token", now, now.plusSeconds(300), claims);
        return new DefaultOidcUser(authorities, idToken, new OidcUserInfo(claims));
    }
}
