package com.aoditers.audit.users;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "app_users")
@Getter
@Setter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class AppUser {
    @Id
    private UUID id;

    @Column(name = "keycloak_sub", nullable = false, unique = true, length = 255)
    private String keycloakSub;

    @Column(nullable = false, length = 120)
    private String username;

    @Column(length = 320)
    private String email;

    @Column(name = "display_name", nullable = false, length = 255)
    private String displayName;

    @Column(length = 160)
    private String department;

    @Column(name = "job_title", length = 160)
    private String jobTitle;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    public static AppUser create(String subject, String username, String displayName) {
        AppUser user = new AppUser();
        user.id = UUID.randomUUID();
        user.keycloakSub = subject;
        user.username = username;
        user.displayName = displayName;
        user.createdAt = Instant.now();
        user.updatedAt = user.createdAt;
        return user;
    }
}
