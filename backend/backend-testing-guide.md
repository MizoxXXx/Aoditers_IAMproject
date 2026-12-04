# Backend Testing Guide

## 1. Scope and current implementation

This guide covers the Spring Boot backend in this folder. It explains how to
validate the build, start the required services, exercise the API with Postman,
test authentication and CSRF protection, and verify authorization boundaries.

The backend currently implements:

- Keycloak OIDC login and server-side session management.
- PostgreSQL persistence managed by Flyway.
- Mission creation, listing, member assignment, and status changes.
- Work-session creation, extension requests, administrative approval/rejection,
  and direct administrative extensions.
- Public health and CSRF-token endpoints.
- Audit-event writes for important mission and work-session mutations.
- Defensive session-role validation that rejects missing, ambiguous, or
  unrecognized application authorities.

The live OAuth flow requires an active Keycloak realm and a test user with
exactly one recognized application role. The application role names are:

| Keycloak role | Backend authority | Main capability |
|---|---|---|
| `admin_plateforme` or `admin_pam` | `ROLE_ADMIN_PAM` | Administrative work-session approval and all mission access |
| `auditor_lead` | `ROLE_AUDITOR_LEAD` | Create and manage owned missions |
| `auditor_staff` | `ROLE_AUDITOR_STAFF` | Authenticated read access and work-session requests |
| `third_party_auditor` | `ROLE_THIRD_PARTY_AUDITOR` | Read-only access |
| `guest_observer` | `ROLE_GUEST_OBSERVER` | Read-only access |

Users with no recognized role, or more than one recognized role, are rejected
during OIDC login.

## 2. Prerequisites

Use the versions declared by the project:

- Java 25 or newer.
- Maven 3.9 or newer.
- PostgreSQL 15 or newer.
- A running Keycloak instance with the `AuditPlateform-Realm` realm.
- Postman for manual API testing.

On Windows, confirm that Maven uses the same JDK as the project:

```powershell
$env:JAVA_HOME = "C:\Program Files\Java\jdk-25"
$env:Path = "$env:JAVA_HOME\bin;$env:Path"
java -version
mvn --version
```

The `java -version` and Maven Java runtime must both report Java 25. A machine
with `javac` 25 but Maven running on Java 17 will produce misleading
Surefire errors such as “class file version 69.0”.

Docker is optional. If Docker is available, the supplied `compose.yaml` starts
PostgreSQL:

```powershell
docker compose up -d postgres
```

If Docker is unavailable, use an installed PostgreSQL service and verify that
the database, role, and password match the Spring configuration.

## 3. Configuration

Copy the example values into the shell that launches Spring Boot. Spring does
not automatically load a `.env` file.

```powershell
$env:SERVER_PORT = "8081"
$env:FRONTEND_ORIGIN = "http://localhost:3000"
$env:OIDC_ISSUER = "http://127.0.0.1:8080/realms/AuditPlateform-Realm"
$env:OIDC_CLIENT_ID = "audit-dashboard-app"
$env:OIDC_REDIRECT_URI = "http://localhost:3000/login/oauth2/code/keycloak"
$env:DB_URL = "jdbc:postgresql://localhost:5432/audit_platform"
$env:DB_USERNAME = "audit_app"
$env:DB_PASSWORD = "<the actual password for audit_app>"
```

The password must be the password configured for the existing PostgreSQL role,
not necessarily the development value in `compose.yaml`. A wrong password
prevents Flyway and JPA initialization, so the application will not start.

Keycloak client requirements:

1. Client ID: `audit-dashboard-app`.
2. Client type: public.
3. Standard authorization-code flow enabled.
4. PKCE method: S256.
5. Redirect URI matching `OIDC_REDIRECT_URI`.
6. Direct access grants and service accounts disabled unless explicitly needed.

## Keycloak administrator management

The application administrator role is assigned in Keycloak, not in PostgreSQL:

1. Open `AuditPlateform-Realm` in the Keycloak Administration Console.
2. Open **Users**, create or select the person who should administer the
   platform, and assign exactly one audit application realm role.
3. Use `admin_plateforme` for the PAM/work-session approval role. Use
   `auditor_lead`, `auditor_staff`, `third_party_auditor`, or
   `guest_observer` for the corresponding application role.
4. Prefer the matching realm groups: `Administrators`, `Seniors & Lead staff`,
   `Junior_Auditers`, `assessors`, or `guest_observers`.
5. Do not assign multiple audit application roles to one account.

The backend maps `admin_plateforme` to `ROLE_ADMIN_PAM`. Keycloak grants or
revokes that authority, while Spring defines the approval workflow:

- Administrators list pending work-session requests.
- Administrators approve or reject a request.
- Administrators may directly extend 1–8 hours for a user.
- A requester cannot approve itself.
- A request can only be reviewed once.

## 4. Canonical automated checks

Run these commands from `backend\`:

```powershell
$env:JAVA_HOME = "C:\Program Files\Java\jdk-25"
$env:Path = "$env:JAVA_HOME\bin;$env:Path"
mvn test
mvn -DskipTests package
```

Expected result:

- `mvn test`: 9 tests, 0 failures, 0 errors, 0 skipped.
- Package build: `BUILD SUCCESS`.

The current automated tests cover role-claim mapping and work-session domain
invariants. They do not replace a full Spring context test, a real PostgreSQL
migration test, or a live Keycloak browser/OIDC flow.

## 5. Start and readiness checks

Start the application after PostgreSQL and Keycloak are ready:

```powershell
mvn spring-boot:run
```

In another PowerShell window:

```powershell
Invoke-WebRequest http://localhost:8081/actuator/health -UseBasicParsing
```

Expected response: HTTP `200` with a body containing `"status":"UP"`.

If startup fails, inspect the first root-cause error in the Spring log. Common
causes are:

- PostgreSQL authentication failure: correct `DB_PASSWORD`, username, or URL.
- Flyway migration failure: check PostgreSQL version and migration SQL.
- Keycloak discovery failure: check `OIDC_ISSUER` and realm availability.
- Port conflict: change `SERVER_PORT` and use the same port in Postman.

Do not treat a reachable PostgreSQL TCP port as proof that the application
database credentials work.

## 6. Postman setup

Create a Postman environment named `Aoditers Backend - Local`:

| Variable | Initial value |
|---|---|
| `baseUrl` | `http://localhost:8081` |
| `missionId` | empty |
| `requestId` | empty |
| `userSub` | empty |
| `csrfToken` | empty |

Postman must retain cookies between requests. The backend uses an HTTP-only
session cookie named `AODITERS_SESSION` and a readable `XSRF-TOKEN` cookie.
Do not paste the HTTP-only session value into application code.

### 6.1 Obtain a session

The supported flow is browser-based OIDC, not a password grant:

1. Open `GET {{baseUrl}}/api/v1/auth/login` in a browser.
2. Complete login in Keycloak.
3. Allow the callback to return to the configured frontend redirect.
4. Use the same browser session or import its cookies into Postman.

For manual Postman testing, the most reliable approach is to run the browser
flow first, then use Postman's cookie manager for `localhost` and confirm that
`AODITERS_SESSION` is present.

Verify the authenticated session:

```http
GET {{baseUrl}}/api/v1/session
```

Expected: `200` and JSON containing `authenticated`, `user`, `role`, and
`permissions`.

An unauthenticated request to this endpoint must return `401`.

### 6.2 Obtain a CSRF token

Before any state-changing request, send:

```http
GET {{baseUrl}}/api/v1/csrf
```

Expected: `200` with JSON similar to:

```json
{
  "token": "token-value",
  "headerName": "X-XSRF-TOKEN"
}
```

Save `token` as the Postman `csrfToken` variable. Add this header to every
POST, PUT, PATCH, or DELETE request:

```text
X-XSRF-TOKEN: {{csrfToken}}
```

The exact header name is returned by the endpoint and should be used rather
than hard-coded if a client supports dynamic scripting.

## 7. Postman functional collection

Run the following requests in order for a complete happy-path flow.

### 7.1 Health and session

```http
GET {{baseUrl}}/actuator/health
GET {{baseUrl}}/api/v1/session
GET {{baseUrl}}/api/v1/csrf
```

Assertions:

- Health is `200`.
- Session is `200` only after OIDC login.
- CSRF response is `200` and includes a non-empty token.

### 7.2 Create a mission

Required role: `admin_pam` or `auditor_lead`.

```http
POST {{baseUrl}}/api/v1/missions
Content-Type: application/json
X-XSRF-TOKEN: {{csrfToken}}
```

```json
{
  "missionCode": "POSTMAN-{{$randomUUID}}",
  "targetOrganization": "Postman Test Organization",
  "sector": "Energy",
  "framework": "ISO 27001",
  "scope": "API validation scope"
}
```

Expected: `201`. Save the returned `id` as `missionId`.

### 7.3 Read and verify persistence

```http
GET {{baseUrl}}/api/v1/missions
GET {{baseUrl}}/api/v1/missions/{{missionId}}
```

Expected:

- `200` for the creator/member or administrator.
- The created mission appears in the list.
- The detail response matches the submitted mission code and scope.

An unrelated authenticated user must receive `404` for the detail request
rather than a data-leaking `403`.

### 7.4 Assign a member

Required role: `admin_pam` or `auditor_lead`.

```http
PUT {{baseUrl}}/api/v1/missions/{{missionId}}/members/{{userSub}}
X-XSRF-TOKEN: {{csrfToken}}
```

Expected: `204`. Repeating the request should remain successful and must not
create a duplicate member.

### 7.5 Change mission status

Required role: creator lead auditor or administrator.

```http
PATCH {{baseUrl}}/api/v1/missions/{{missionId}}/status
Content-Type: application/json
X-XSRF-TOKEN: {{csrfToken}}
```

```json
{
  "status": "IN_PROGRESS"
}
```

Expected: `200`, with the response status set to `IN_PROGRESS`.

Verify validation with an invalid status such as `CANCELLED`; expected result
is `400`.

### 7.6 Work-session flow

Start or retrieve the current user's session:

```http
GET {{baseUrl}}/api/v1/me/work-session
```

Expected: `200`, with `startedAt`, `expiresAt`, and non-negative
`remainingSeconds`.

Request an extension:

```http
POST {{baseUrl}}/api/v1/me/work-session/extension-requests
Content-Type: application/json
X-XSRF-TOKEN: {{csrfToken}}
```

```json
{
  "hours": 2,
  "reason": "Postman validation of evidence review time"
}
```

Expected: `201`. Save `id` as `requestId`.

The same user cannot create a second pending request: expected `409`.
Hours below 1 or above 8 and a blank reason must return `400`.

Log in as a different administrator and list pending requests:

```http
GET {{baseUrl}}/api/v1/admin/work-session/extension-requests
```

Approve or reject the saved request:

```http
POST {{baseUrl}}/api/v1/admin/work-session/extension-requests/{{requestId}}/approve
X-XSRF-TOKEN: {{csrfToken}}
```

Expected: `200` and status `APPROVED`. A requester attempting to approve its
own request must receive `403`. Reviewing an already reviewed request must
return `409`.

## 8. Authorization and negative test matrix

Run each case with the indicated session:

| Case | Expected |
|---|---|
| No session calls `/api/v1/session` | `401` |
| No CSRF header on logout or a write request | `403` |
| Staff creates a mission | `403` |
| Third-party or guest writes a mission | `403` |
| Non-admin lists admin extension requests | `403` |
| User reads an inaccessible mission | `404` |
| Duplicate mission code | `409` |
| Invalid mission status | `400` |
| Extension hours outside 1–8 | `400` |
| Blank extension reason | `400` |
| Self-approval of extension request | `403` |
| Second review of the same request | `409` |

Confirm that error responses do not disclose database details or credentials.

## 9. Logout

First call `GET {{baseUrl}}/api/v1/csrf`, then:

```http
POST {{baseUrl}}/api/v1/auth/logout
X-XSRF-TOKEN: {{csrfToken}}
```

Expected: successful logout redirect/response, session cookies cleared, and a
subsequent `GET /api/v1/session` returning `401`.

## 10. Evidence to retain

For each validation run, retain:

- Java and Maven versions.
- Exact `mvn test` output and exit code.
- Exact package-build output and exit code.
- Startup command and application log root cause if startup fails.
- Postman collection run summary or exported test results.
- Database migration result.
- Keycloak realm/client configuration used.
- Any known gaps, especially unavailable Docker or browser coverage.

Do not commit passwords, session cookies, access tokens, or exported secrets.
