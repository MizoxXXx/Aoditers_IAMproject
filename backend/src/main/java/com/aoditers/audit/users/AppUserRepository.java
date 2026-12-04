package com.aoditers.audit.users;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface AppUserRepository extends JpaRepository<AppUser, UUID> {
    Optional<AppUser> findByKeycloakSub(String keycloakSub);

    boolean existsByKeycloakSub(String keycloakSub);
}
