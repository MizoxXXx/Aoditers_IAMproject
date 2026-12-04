# Aoditers.iccn backend (first implementation)

Spring Boot API for Keycloak-backed authentication, scoped audit missions and server-managed work-session extension approvals. PostgreSQL is the application database; Flyway owns the schema.

## Requirements

- Java 25 LTS or newer.
- Maven 3.9+.
- PostgreSQL 15+ (PostgreSQL 18 is installed in the current development environment).
- An imported/configured Keycloak realm at `AuditPlateform-Realm`.

Docker is optional. 

`compose.yaml` starts a local PostgreSQL container if Docker is available; it is not required when using an installed PostgreSQL service.

## Configure Keycloak

The audit application authenticates only against the `AuditPlateform-Realm` issuer:

```text
http://127.0.0.1:8080/realms/AuditPlateform-Realm
```

Configure the existing `audit-dashboard-app` client for the backend-for-frontend flow:

- Keep it a public client; the backend performs Authorization Code + PKCE and does not need a client secret.
- Standard flow: on. Implicit flow: off. Direct Access Grants: **off**. Service account: off.
- PKCE method: S256.
- Redirect URI: `http://localhost:3000/login/oauth2/code/keycloak` (Vite proxies this path to Spring).
- Add the exact production callback when deploying; do not use wildcard redirect URIs.
- Do not add a secret to frontend configuration.

The audit realm export already contains `admin_plateforme`, `auditor_lead`, `auditor_staff`, `third_party_auditor`, and `guest_observer`. The backend maps `admin_plateforme` to its internal `admin_pam` permission set for the admin-approved work timer. It rejects users with no recognized role or more than one application role. Roles from `Admin-Realm` (such as `pam_super_admin`) do not grant audit application access.

The supplied export contains no human users and has the SPA client configured for port 9001 with Direct Access Grants enabled. Those settings must be corrected in Keycloak before a human can log in. Do not edit an exported realm as a substitute for checking the active Keycloak configuration.

## Manage application administrators in Keycloak

1. Open `AuditPlateform-Realm` in the Keycloak Administration Console.
2. Create or open a human user under **Users**.
3. Assign exactly one audit application realm role:
   - `admin_plateforme` for platform administrators/PAM approval authority;
   - `auditor_lead`, `auditor_staff`, `third_party_auditor`, or `guest_observer`
     for the corresponding application role.
4. Prefer assigning users through the `Administrators`, `Seniors & Lead staff`,
   `Junior_Auditers`, `assessors`, or `guest_observers` groups. A user should
   not belong to more than one audit application group.
5. Verify the user's `realm_access.roles` claim contains exactly one recognized
   role. The backend rejects login if it contains no recognized role or multiple
   recognized roles.

Work-session approval is **not** a Keycloak approval workflow. Keycloak grants
the `ROLE_ADMIN_PAM` authority derived from `admin_plateforme`; only that
authority can call:

- `GET /api/v1/admin/work-session/extension-requests`
- `POST /api/v1/admin/work-session/extension-requests/{requestId}/approve`
- `POST /api/v1/admin/work-session/extension-requests/{requestId}/reject`
- `POST /api/v1/admin/work-sessions/{userSub}/extensions`

An administrator cannot approve their own request. The backend also prevents a
pending request from being reviewed twice.

[!] it was the gemma client I created in the beginning, deletion's done!! 

## Configure PostgreSQL

Create a PostgreSQL database and login role, or use `compose.yaml`. Then copy `.env.example` to `.env` for reference and set the variables in the shell that launches Spring. Spring does not automatically load a `.env` file.

PowerShell example:

```powershell
$env:DB_URL = "jdbc:postgresql://localhost:5432/audit_platform"
$env:DB_USERNAME = "audit_app"
$env:DB_PASSWORD = "<local database password>"
$env:OIDC_ISSUER = "http://127.0.0.1:8080/realms/AuditPlateform-Realm"
$env:OIDC_CLIENT_ID = "audit-dashboard-app"
```

Use an application-specific database role with only the permissions needed by the service. Never use a PostgreSQL superuser in the app and never commit real passwords.

## Run and test

From `backend/`:

```powershell
mvn test
mvn spring-boot:run
```

The API listens on port 8081. Open `http://localhost:3000/api/v1/auth/login` to begin the Keycloak flow after the Vite proxy is running. `GET /actuator/health` is public and returns service health; application APIs require an authenticated Keycloak session and a recognized audit-realm role.

The React app checks `GET /api/v1/session` on startup, redirects sign-in to the Keycloak authorization-code flow, and submits logout with the backend CSRF token. It does not collect passwords, store OIDC tokens, or grant guest/Google access locally. The frontend and backend must both be running, and the Keycloak client, database, and user role must match the configuration above for a live login to succeed.

The test suite includes role-mapping and work-session domain tests. The live OIDC flow and PostgreSQL migration still require an operational Keycloak realm with a human user assigned exactly one supported role.

## Implemented endpoints

| Method | Path | Authorization |
|---|---|---|
| GET | `/api/v1/auth/login` | Public; redirects to Keycloak |
| GET | `/api/v1/session` | Authenticated |
| GET | `/api/v1/csrf` | Public; provides the CSRF token for same-origin writes |
| GET | `/api/v1/missions` | Authenticated; creator/member scoped, admin sees all |
| GET | `/api/v1/missions/{id}` | Creator/member scoped, admin sees all |
| POST | `/api/v1/missions` | Lead auditor or platform administrator |
| PUT | `/api/v1/missions/{id}/members/{userSub}` | Lead auditor or platform administrator |
| PATCH | `/api/v1/missions/{id}/status` | Lead auditor or platform administrator; creator or admin |
| GET | `/api/v1/me/work-session` | Authenticated |
| POST | `/api/v1/me/work-session/extension-requests` | Authenticated; 1–8 hours, reason required |
| GET | `/api/v1/admin/work-session/extension-requests` | Platform administrator |
| POST | `/api/v1/admin/work-session/extension-requests/{id}/approve` | Platform administrator; cannot self-approve |
| POST | `/api/v1/admin/work-session/extension-requests/{id}/reject` | Platform administrator |
| POST | `/api/v1/admin/work-sessions/{userSub}/extensions` | Platform administrator; reason required |
| POST | `/api/v1/auth/logout` | Authenticated, CSRF protected |

This is the first backend slice, not yet a full replacement for browser data. Evidence uploads, reports, controls, messages, notes, notifications, recycle-bin behavior and AI conversations remain future modules.
