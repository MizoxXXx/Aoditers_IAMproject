package com.aoditers.audit.worksession;

import com.aoditers.audit.audittrail.AuditEvent;
import com.aoditers.audit.audittrail.AuditEventRepository;
import com.aoditers.audit.config.AppProperties;
import com.aoditers.audit.users.AppUserRepository;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Service
public class WorkSessionService {
    private final WorkSessionRepository workSessionRepository;
    private final WorkSessionExtensionRequestRepository requestRepository;
    private final AuditEventRepository auditEventRepository;
    private final AppUserRepository appUserRepository;
    private final Duration initialDuration;

    public WorkSessionService(
            WorkSessionRepository workSessionRepository,
            WorkSessionExtensionRequestRepository requestRepository,
            AuditEventRepository auditEventRepository,
            AppUserRepository appUserRepository,
            AppProperties appProperties) {
        this.workSessionRepository = workSessionRepository;
        this.requestRepository = requestRepository;
        this.auditEventRepository = auditEventRepository;
        this.appUserRepository = appUserRepository;
        this.initialDuration = appProperties.workSession().duration();
    }

    @Transactional
    public WorkSessionResponse getOrStart(String userSub, String displayName) {
        WorkSession session = workSessionRepository.findByUserSubForUpdate(userSub)
                .orElseGet(() -> {
                    Instant now = Instant.now();
                    WorkSession started = WorkSession.start(userSub, now, now.plus(initialDuration));
                    auditEventRepository.save(AuditEvent.of(userSub, "WORK_SESSION_STARTED",
                            "work_session", userSub));
                    return workSessionRepository.save(started);
                });
        return WorkSessionResponse.from(session, Instant.now());
    }

    @Transactional
    public ExtensionRequestResponse requestExtension(
            String requesterSub, String requesterName, int hours, String reason) {
        validateHours(hours);
        if (requestRepository.existsByRequesterSubAndStatus(requesterSub, ExtensionRequestStatus.PENDING)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "A pending extension request already exists.");
        }
        Instant now = Instant.now();
        WorkSessionExtensionRequest request = WorkSessionExtensionRequest.create(
                requesterSub, requesterName, hours, reason.trim(), now);
        requestRepository.save(request);
        auditEventRepository.save(AuditEvent.of(requesterSub, "WORK_SESSION_EXTENSION_REQUESTED",
                "work_session_extension_request", request.getId().toString()));
        return ExtensionRequestResponse.from(request);
    }

    @Transactional(readOnly = true)
    public List<ExtensionRequestResponse> pendingRequests() {
        return requestRepository.findAllByStatus(ExtensionRequestStatus.PENDING,
                        Sort.by(Sort.Direction.ASC, "requestedAt"))
                .stream().map(ExtensionRequestResponse::from).toList();
    }

    @Transactional
    public ExtensionRequestResponse approve(UUID requestId, String reviewerSub, String reviewerName) {
        WorkSessionExtensionRequest request = lockPendingRequest(requestId);
        if (request.getRequesterSub().equals(reviewerSub)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You cannot approve your own request.");
        }
        Instant now = Instant.now();
        WorkSession session = workSessionRepository.findByUserSubForUpdate(request.getRequesterSub())
                .orElseGet(() -> WorkSession.start(request.getRequesterSub(), now, now));
        session.extend(request.getRequestedHours(), now);
        request.approve(reviewerSub, reviewerName, now);
        workSessionRepository.save(session);
        auditEventRepository.save(AuditEvent.of(reviewerSub, "WORK_SESSION_EXTENSION_APPROVED",
                "work_session_extension_request", requestId.toString()));
        return ExtensionRequestResponse.from(request);
    }

    @Transactional
    public ExtensionRequestResponse reject(UUID requestId, String reviewerSub, String reviewerName) {
        WorkSessionExtensionRequest request = lockPendingRequest(requestId);
        if (request.getRequesterSub().equals(reviewerSub)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You cannot review your own request.");
        }
        Instant now = Instant.now();
        request.reject(reviewerSub, reviewerName, now);
        auditEventRepository.save(AuditEvent.of(reviewerSub, "WORK_SESSION_EXTENSION_REJECTED",
                "work_session_extension_request", requestId.toString()));
        return ExtensionRequestResponse.from(request);
    }

    @Transactional
    public WorkSessionResponse addHours(String userSub, int hours, String reason, String administratorSub) {
        validateHours(hours);
        if (reason == null || reason.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "A reason is required.");
        }
        if (!appUserRepository.existsByKeycloakSub(userSub)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found.");
        }
        Instant now = Instant.now();
        WorkSession session = workSessionRepository.findByUserSubForUpdate(userSub)
                .orElseGet(() -> WorkSession.start(userSub, now, now));
        session.extend(hours, now);
        workSessionRepository.save(session);
        auditEventRepository.save(AuditEvent.of(administratorSub, "WORK_SESSION_EXTENDED",
                "work_session", userSub));
        return WorkSessionResponse.from(session, now);
    }

    private WorkSessionExtensionRequest lockPendingRequest(UUID requestId) {
        WorkSessionExtensionRequest request = requestRepository.findByIdForUpdate(requestId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        if (request.getStatus() != ExtensionRequestStatus.PENDING) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "The request has already been reviewed.");
        }
        return request;
    }

    private static void validateHours(int hours) {
        if (hours < 1 || hours > 8) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Hours must be an integer from 1 to 8.");
        }
    }

    public record WorkSessionResponse(
            String userSub, Instant startedAt, Instant expiresAt, long remainingSeconds) {
        static WorkSessionResponse from(WorkSession session, Instant now) {
            return new WorkSessionResponse(session.getUserSub(), session.getStartedAt(),
                    session.getExpiresAt(), Math.max(0, Duration.between(now, session.getExpiresAt()).toSeconds()));
        }
    }

    public record ExtensionRequestResponse(
            UUID id, String requesterSub, String requesterName, int requestedHours,
            String reason, ExtensionRequestStatus status, Instant requestedAt,
            String reviewerSub, String reviewerName, Instant reviewedAt) {
        static ExtensionRequestResponse from(WorkSessionExtensionRequest request) {
            return new ExtensionRequestResponse(request.getId(), request.getRequesterSub(),
                    request.getRequesterName(), request.getRequestedHours(), request.getReason(),
                    request.getStatus(), request.getRequestedAt(), request.getReviewerSub(),
                    request.getReviewerName(), request.getReviewedAt());
        }
    }

    public record ExtensionRequestBody(
            @jakarta.validation.constraints.Min(1) @jakarta.validation.constraints.Max(8) int hours,
            @jakarta.validation.constraints.NotBlank @jakarta.validation.constraints.Size(max = 1000) String reason) {}

    public record DirectExtensionBody(
            @jakarta.validation.constraints.Min(1) @jakarta.validation.constraints.Max(8) int hours,
            @jakarta.validation.constraints.NotBlank @jakarta.validation.constraints.Size(max = 1000) String reason) {}
}
