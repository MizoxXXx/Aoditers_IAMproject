package com.aoditers.audit.auth;

public enum ApplicationRole {
    ADMIN_PAM("admin_pam"),
    AUDITOR_LEAD("auditor_lead"),
    AUDITOR_STAFF("auditor_staff"),
    THIRD_PARTY_AUDITOR("third_party_auditor"),
    GUEST_OBSERVER("guest_observer");

    private final String key;

    ApplicationRole(String key) {
        this.key = key;
    }

    public String key() {
        return key;
    }

    public String authority() {
        return "ROLE_" + name();
    }

    public static ApplicationRole fromKeycloakRole(String role) {
        if (role == null) return null;
        return switch (role) {
            case "admin_pam", "admin_plateforme" -> ADMIN_PAM;
            case "auditor_lead" -> AUDITOR_LEAD;
            case "auditor_staff" -> AUDITOR_STAFF;
            case "third_party_auditor" -> THIRD_PARTY_AUDITOR;
            case "guest_observer" -> GUEST_OBSERVER;
            default -> null;
        };
    }
}
