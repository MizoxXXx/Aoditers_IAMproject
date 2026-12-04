CREATE TABLE app_users (
    id UUID PRIMARY KEY,
    keycloak_sub VARCHAR(255) NOT NULL UNIQUE,
    username VARCHAR(120) NOT NULL,
    email VARCHAR(320),
    display_name VARCHAR(255) NOT NULL,
    department VARCHAR(160),
    job_title VARCHAR(160),
    created_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL
);

CREATE TABLE missions (
    id UUID PRIMARY KEY,
    mission_code VARCHAR(80) NOT NULL UNIQUE,
    target_organization VARCHAR(255) NOT NULL,
    sector VARCHAR(120) NOT NULL,
    framework VARCHAR(160) NOT NULL,
    status VARCHAR(32) NOT NULL,
    scope TEXT NOT NULL,
    created_by_sub VARCHAR(255) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL
);

CREATE TABLE mission_members (
    id UUID PRIMARY KEY,
    mission_id UUID NOT NULL REFERENCES missions(id) ON DELETE CASCADE,
    user_sub VARCHAR(255) NOT NULL,
    added_by_sub VARCHAR(255) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL,
    CONSTRAINT uq_mission_member UNIQUE (mission_id, user_sub)
);

CREATE TABLE work_sessions (
    id UUID PRIMARY KEY,
    user_sub VARCHAR(255) NOT NULL UNIQUE,
    started_at TIMESTAMPTZ NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL
);

CREATE TABLE work_session_extension_requests (
    id UUID PRIMARY KEY,
    requester_sub VARCHAR(255) NOT NULL,
    requester_name VARCHAR(255) NOT NULL,
    requested_hours INTEGER NOT NULL CHECK (requested_hours BETWEEN 1 AND 8),
    reason VARCHAR(1000) NOT NULL,
    status VARCHAR(24) NOT NULL,
    requested_at TIMESTAMPTZ NOT NULL,
    reviewer_sub VARCHAR(255),
    reviewer_name VARCHAR(255),
    reviewed_at TIMESTAMPTZ,
    CONSTRAINT ck_work_request_status CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED'))
);

CREATE TABLE audit_events (
    id UUID PRIMARY KEY,
    actor_sub VARCHAR(255) NOT NULL,
    action VARCHAR(120) NOT NULL,
    resource_type VARCHAR(120) NOT NULL,
    resource_id VARCHAR(255) NOT NULL,
    occurred_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX idx_missions_creator ON missions(created_by_sub);
CREATE INDEX idx_mission_members_user ON mission_members(user_sub);
CREATE INDEX idx_work_requests_status_date ON work_session_extension_requests(status, requested_at);
CREATE INDEX idx_audit_events_resource ON audit_events(resource_type, resource_id, occurred_at);
CREATE UNIQUE INDEX uq_pending_work_session_requester
    ON work_session_extension_requests(requester_sub)
    WHERE status = 'PENDING';
