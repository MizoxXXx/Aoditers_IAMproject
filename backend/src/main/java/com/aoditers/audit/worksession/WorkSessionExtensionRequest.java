package com.aoditers.audit.worksession;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "work_session_extension_requests")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class WorkSessionExtensionRequest {
    @Id
    private UUID id;

    @Column(name = "requester_sub", nullable = false, length = 255)
    private String requesterSub;

    @Column(name = "requester_name", nullable = false, length = 255)
    private String requesterName;

    @Column(name = "requested_hours", nullable = false)
    private int requestedHours;

    @Column(nullable = false, length = 1000)
    private String reason;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 24)
    private ExtensionRequestStatus status;

    @Column(name = "requested_at", nullable = false)
    private Instant requestedAt;

    @Column(name = "reviewer_sub", length = 255)
    private String reviewerSub;

    @Column(name = "reviewer_name", length = 255)
    private String reviewerName;

    @Column(name = "reviewed_at")
    private Instant reviewedAt;

    public static WorkSessionExtensionRequest create(
            String requesterSub, String requesterName, int requestedHours, String reason, Instant now) {
        WorkSessionExtensionRequest request = new WorkSessionExtensionRequest();
        request.id = UUID.randomUUID();
        request.requesterSub = requesterSub;
        request.requesterName = requesterName;
        request.requestedHours = requestedHours;
        request.reason = reason;
        request.status = ExtensionRequestStatus.PENDING;
        request.requestedAt = now;
        return request;
    }

    public void approve(String reviewerSub, String reviewerName, Instant now) {
        review(ExtensionRequestStatus.APPROVED, reviewerSub, reviewerName, now);
    }

    public void reject(String reviewerSub, String reviewerName, Instant now) {
        review(ExtensionRequestStatus.REJECTED, reviewerSub, reviewerName, now);
    }

    private void review(ExtensionRequestStatus newStatus, String reviewerSub, String reviewerName, Instant now) {
        if (status != ExtensionRequestStatus.PENDING) {
            throw new IllegalStateException("Only pending requests can be reviewed.");
        }
        if (requesterSub.equals(reviewerSub)) {
            throw new IllegalArgumentException("A requester cannot review their own request.");
        }
        status = newStatus;
        this.reviewerSub = reviewerSub;
        this.reviewerName = reviewerName;
        reviewedAt = now;
    }
}
