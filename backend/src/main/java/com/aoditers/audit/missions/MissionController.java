package com.aoditers.audit.missions;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/missions")
public class MissionController {
    private final MissionService missionService;

    public MissionController(MissionService missionService) {
        this.missionService = missionService;
    }

    @GetMapping
    public List<MissionService.MissionResponse> list(@AuthenticationPrincipal OidcUser user) {
        boolean administrator = user.getAuthorities().stream()
                .anyMatch(authority -> authority.getAuthority().equals("ROLE_ADMIN_PAM"));
        return missionService.list(user.getSubject(), administrator).stream()
                .map(MissionService.MissionResponse::from)
                .toList();
    }

    @GetMapping("/{missionId}")
    public MissionService.MissionResponse get(
            @PathVariable UUID missionId, @AuthenticationPrincipal OidcUser user) {
        boolean administrator = hasRole(user, "ROLE_ADMIN_PAM");
        return MissionService.MissionResponse.from(
                missionService.get(missionId, user.getSubject(), administrator));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAnyAuthority('ROLE_ADMIN_PAM', 'ROLE_AUDITOR_LEAD')")
    public MissionService.MissionResponse create(
            @Valid @RequestBody MissionService.CreateMissionRequest request,
            @AuthenticationPrincipal OidcUser user) {
        return MissionService.MissionResponse.from(missionService.create(request, user.getSubject()));
    }

    @PutMapping("/{missionId}/members/{userSub}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasAnyAuthority('ROLE_ADMIN_PAM', 'ROLE_AUDITOR_LEAD')")
    public void assign(
            @PathVariable UUID missionId, @PathVariable String userSub,
            @AuthenticationPrincipal OidcUser user) {
        missionService.assign(missionId, userSub, user.getSubject(), hasRole(user, "ROLE_ADMIN_PAM"));
    }

    @PatchMapping("/{missionId}/status")
    public MissionService.MissionResponse changeStatus(
            @PathVariable UUID missionId,
            @RequestBody StatusRequest request,
            @AuthenticationPrincipal OidcUser user) {
        String role = user.getAuthorities().stream()
                .map(authority -> authority.getAuthority())
                .filter(authority -> authority.startsWith("ROLE_"))
                .findFirst().orElse("");
        if (!role.equals("ROLE_ADMIN_PAM") && !role.equals("ROLE_AUDITOR_LEAD")) {
            throw new org.springframework.security.access.AccessDeniedException("Mission status update is not permitted.");
        }
        if (request.status() == null
                || !List.of("DRAFT", "IN_PROGRESS", "UNDER_REVIEW", "COMPLETED").contains(request.status())) {
            throw new org.springframework.web.server.ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid mission status.");
        }
        return MissionService.MissionResponse.from(missionService.changeStatus(
                missionId, request.status(), user.getSubject(), role.equals("ROLE_ADMIN_PAM")));
    }

    private static boolean hasRole(OidcUser user, String role) {
        return user.getAuthorities().stream().anyMatch(authority -> authority.getAuthority().equals(role));
    }

    public record StatusRequest(@jakarta.validation.constraints.NotBlank String status) {}
}
