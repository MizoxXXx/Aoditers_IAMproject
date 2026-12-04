package com.aoditers.audit.worksession;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1")
public class WorkSessionController {
    private final WorkSessionService workSessionService;

    public WorkSessionController(WorkSessionService workSessionService) {
        this.workSessionService = workSessionService;
    }

    @GetMapping("/me/work-session")
    public WorkSessionService.WorkSessionResponse getWorkSession(@AuthenticationPrincipal OidcUser user) {
        return workSessionService.getOrStart(user.getSubject(), displayName(user));
    }

    @PostMapping("/me/work-session/extension-requests")
    @ResponseStatus(HttpStatus.CREATED)
    public WorkSessionService.ExtensionRequestResponse requestExtension(
            @Valid @RequestBody WorkSessionService.ExtensionRequestBody body,
            @AuthenticationPrincipal OidcUser user) {
        return workSessionService.requestExtension(
                user.getSubject(), displayName(user), body.hours(), body.reason());
    }

    @GetMapping("/admin/work-session/extension-requests")
    @PreAuthorize("hasAuthority('ROLE_ADMIN_PAM')")
    public List<WorkSessionService.ExtensionRequestResponse> pendingRequests() {
        return workSessionService.pendingRequests();
    }

    @PostMapping("/admin/work-session/extension-requests/{requestId}/approve")
    @PreAuthorize("hasAuthority('ROLE_ADMIN_PAM')")
    public WorkSessionService.ExtensionRequestResponse approve(
            @PathVariable UUID requestId, @AuthenticationPrincipal OidcUser user) {
        return workSessionService.approve(requestId, user.getSubject(), displayName(user));
    }

    @PostMapping("/admin/work-session/extension-requests/{requestId}/reject")
    @PreAuthorize("hasAuthority('ROLE_ADMIN_PAM')")
    public WorkSessionService.ExtensionRequestResponse reject(
            @PathVariable UUID requestId, @AuthenticationPrincipal OidcUser user) {
        return workSessionService.reject(requestId, user.getSubject(), displayName(user));
    }

    @PostMapping("/admin/work-sessions/{userSub}/extensions")
    @PreAuthorize("hasAuthority('ROLE_ADMIN_PAM')")
    public WorkSessionService.WorkSessionResponse addHours(
            @PathVariable String userSub,
            @Valid @RequestBody WorkSessionService.DirectExtensionBody body,
            @AuthenticationPrincipal OidcUser user) {
        return workSessionService.addHours(userSub, body.hours(), body.reason(), user.getSubject());
    }

    private static String displayName(OidcUser user) {
        String name = user.getClaimAsString("name");
        return name == null || name.isBlank()
                ? user.getClaimAsString("preferred_username")
                : name;
    }
}
