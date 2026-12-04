package com.aoditers.audit.auth;

import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

class KeycloakRoleMapperTest {
    @Test
    void mapsRolesPresentInAuditRealmExport() {
        Map<String, Object> claims = Map.of("realm_access", Map.of(
                "roles", List.of("offline_access", "uma_authorization", "auditor_lead")));

        assertThat(KeycloakRoleMapper.applicationRoles(claims))
                .containsExactlyInAnyOrder(ApplicationRole.AUDITOR_LEAD);
    }

    @Test
    void mapsExportedPlatformAdministratorRoleToPamApprovalAuthority() {
        Map<String, Object> claims = Map.of("realm_access", Map.of(
                "roles", List.of("admin_plateforme")));

        assertThat(KeycloakRoleMapper.applicationRoles(claims))
                .containsExactlyInAnyOrder(ApplicationRole.ADMIN_PAM);
    }

    @Test
    void ignoresRolesFromAdminRealmAndUnrecognizedRoles() {
        Map<String, Object> claims = Map.of("realm_access", Map.of(
                "roles", List.of("pam_super_admin", "pam_operator", "Admin_Aoditers")));

        assertThat(KeycloakRoleMapper.applicationRoles(claims)).isEmpty();
    }

    @Test
    void doesNotInventRoleWhenClaimIsMissingOrMalformed() {
        assertThat(KeycloakRoleMapper.applicationRoles(Map.of())).isEmpty();
        assertThat(KeycloakRoleMapper.applicationRoles(Map.of("realm_access", "not-an-object"))).isEmpty();
    }

    @Test
    void identifiesAmbiguousMultiRoleAssignmentsForCallerToReject() {
        Map<String, Object> claims = Map.of("realm_access", Map.of(
                "roles", List.of("auditor_staff", "guest_observer")));

        assertThat(KeycloakRoleMapper.applicationRoles(claims))
                .containsExactlyInAnyOrder(ApplicationRole.AUDITOR_STAFF, ApplicationRole.GUEST_OBSERVER);
    }
}
