# BugTrack_IO

[![CI](https://github.com/Simchris12/BugTrack_IO/actions/workflows/ci.yml/badge.svg)](https://github.com/Simchris12/BugTrack_IO/actions/workflows/ci.yml)
![Java](https://img.shields.io/badge/Java-21-orange)
![Spring Boot](https://img.shields.io/badge/Spring%20Boot-4.2.1-brightgreen)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-blue)
![React](https://img.shields.io/badge/React-TypeScript-61DAFB)
![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-4-38BDF8)
![Docker](https://img.shields.io/badge/Docker-Multi--Stage-2496ED)

**BugTrack_IO** is a production-oriented full-stack platform for crowd-testing and software bug lifecycle management. Built with **Java 21**, **Spring Boot 4.2.1**, **PostgreSQL 16**, and a **React + TypeScript** web interface, it focuses on clean domain modeling, stateless JWT security with role-based access control (RBAC), asynchronous event-driven notifications, and automated CI verification.

---

## Engineering Highlights

* **Domain-Driven State Machine:** Bug lifecycle transitions (`OPEN`, `IN_PROGRESS`, `RESOLVED`, `CLOSED`) are encapsulated directly inside the `BugStatus` domain model, preventing invalid state jumps with `409 Conflict` responses and keeping service methods free of sprawling conditionals.
* **Asynchronous Observer Pattern (`AFTER_COMMIT`):** Status updates publish an immutable `BugStatusChangedEvent` (carrying only IDs and status values to avoid detached JPA entity issues across threads). Independent observers (`EmailNotificationListener` and `InAppNotificationListener`) run on a bounded `ThreadPoolTaskExecutor` (`core=4`, `max=10`, `queue=100`, `CallerRunsPolicy`) only after PostgreSQL commits the transaction, with isolated `try/catch` fault boundaries so email failures never impact in-app persistence or HTTP latency.
* **Stateless Security & Anti-IDOR Enforcement:** Authentication uses signed JWT bearer tokens with method-level RBAC (`@PreAuthorize`) across `ADMIN`, `TESTER`, and `DEVELOPER` roles. Reporter and comment author identities are always extracted from `@AuthenticationPrincipal`, and notification updates enforce ownership checks (`findByIdAndUserId`).
* **Query & Pagination Optimization:** Dynamic filtering (`projectId`, `status`, `severity`) is implemented via JPA Criteria API (`BugSpecifications`), paired with `@EntityGraph` fetch plans to prevent N+1 queries and server-side pagination capped at 50 items per page.
* **Type-Safe React Frontend:** Built with React, TypeScript, Vite, and Tailwind CSS (`pnpm`), featuring an Axios JWT interceptor with automatic `401` session handling, role-aware project management, URL-synced bug filters, domain-aligned state transition controls, developer assignment lookup, and an in-app notification bell with unread counter polling.
* **Production Readiness:** Includes parameterized CORS, public health probes via Spring Boot Actuator (`/actuator/health`), multi-stage Alpine `Dockerfile`s for both backend (non-root JRE) and frontend (Nginx with SPA fallback), full-stack Docker Compose orchestration with healthchecks, and a GitHub Actions CI pipeline running 44 backend tests against PostgreSQL 16 alongside frontend linting and production builds.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Backend Language & Runtime** | Java 21 (Eclipse Temurin) |
| **Backend Framework** | Spring Boot 4.2.1 (Web, Data JPA, Security, Validation, Actuator) |
| **Database** | PostgreSQL 16, Hibernate ORM |
| **Frontend** | React, TypeScript, Vite, Tailwind CSS, Axios, React Router, Lucide React, pnpm |
| **Security** | Stateless JWT (Bearer), BCrypt, Method-Level RBAC (`@PreAuthorize`) |
| **API Documentation** | Springdoc OpenAPI 3.0.0 (Swagger UI with Bearer Auth) |
| **Testing & Quality** | JUnit 5, Mockito, MockMvc, Awaitility, ESLint, TypeScript (`tsc -b`) |
| **DevOps & CI/CD** | Docker (Multi-Stage + Nginx), Docker Compose, GitHub Actions, Maven Wrapper |

---

## API Endpoints Overview

| Module | Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- | :--- |
| **Auth** | `POST` | `/api/v1/auth/register` | Public | Register a new user account |
| **Auth** | `POST` | `/api/v1/auth/login` | Public | Authenticate and receive a JWT bearer token |
| **Users** | `GET` | `/api/v1/users` | Authenticated | Read-only user lookup with optional `role` filter (e.g., `?role=DEVELOPER`) |
| **Projects** | `POST` | `/api/v1/projects` | `ADMIN` | Create a new project (uppercase normalized code) |
| **Projects** | `GET` | `/api/v1/projects` | Authenticated | List projects with pagination |
| **Projects** | `GET` | `/api/v1/projects/{id}` | Authenticated | Retrieve project details by ID |
| **Projects** | `PUT` | `/api/v1/projects/{id}` | `ADMIN` | Update project metadata |
| **Projects** | `DELETE` | `/api/v1/projects/{id}` | `ADMIN` | Delete a project |
| **Bugs** | `POST` | `/api/v1/bugs` | `TESTER`, `ADMIN` | Report a new bug (reporter derived from JWT) |
| **Bugs** | `GET` | `/api/v1/bugs` | Authenticated | List bugs with dynamic filters (`projectId`, `status`, `severity`) |
| **Bugs** | `GET` | `/api/v1/bugs/{id}` | Authenticated | Retrieve full bug details |
| **Bugs** | `PATCH` | `/api/v1/bugs/{id}/assign` | `ADMIN` | Assign a bug strictly to a `DEVELOPER` user |
| **Bugs** | `PATCH` | `/api/v1/bugs/{id}/status` | `DEVELOPER`, `ADMIN` | Transition bug status and trigger async notifications |
| **Comments** | `POST` | `/api/v1/bugs/{bugId}/comments` | Authenticated | Add a discussion comment to a bug |
| **Comments** | `GET` | `/api/v1/bugs/{bugId}/comments` | Authenticated | List bug comments in chronological order |
| **Notifications** | `GET` | `/api/v1/notifications` | Authenticated | List current user's in-app notifications |
| **Notifications** | `GET` | `/api/v1/notifications/unread-count` | Authenticated | Get unread notification counter |
| **Notifications** | `PATCH` | `/api/v1/notifications/{id}/read` | Authenticated | Mark a user-owned notification as read |
| **Observability** | `GET` | `/actuator/health` | Public | Application liveness status (`{"status":"UP"}`) |

---

## Getting Started

### Prerequisites

* **Docker & Docker Compose** (recommended for one-command startup), or
* **Java 21**, **Node.js 22+**, **pnpm**, and a local **PostgreSQL 16** instance.

### Option 1: Run with Docker Compose

1. Clone the repository:

```bash
git clone https://github.com/Simchris12/BugTrack_IO.git
cd BugTrack_IO
```

2. Build and start PostgreSQL, the backend container, and the frontend container:

```bash
docker compose up --build
```

3. Verify the services are live:
   * Frontend App: `http://localhost:3000`
   * Health Check: `http://localhost:8080/actuator/health`
   * Swagger UI: `http://localhost:8080/swagger-ui/index.html`

### Option 2: Run Locally (Maven Wrapper + pnpm)

1. Create a PostgreSQL database (for example, `bugtrack_db`).
2. Configure the required environment variables (see table below).
3. Start the backend from the `backend` directory:

```bash
cd backend
./mvnw spring-boot:run
```

4. In a separate terminal, start the frontend from the `frontend` directory:

```bash
cd frontend
cp .env.example .env
pnpm install
pnpm dev
```

The frontend development server will be available at `http://localhost:5173`.

---

## Environment Variables

| Variable | Required | Default | Description |
| :--- | :--- | :--- | :--- |
| `DB_URL` | No | `jdbc:postgresql://localhost:5433/bugtrack_db` | PostgreSQL JDBC connection URL |
| `DB_USER` | Yes | - | Database username |
| `DB_PASSWORD` | Yes | - | Database password |
| `JWT_SECRET` | Yes | - | Signing key for JWT tokens (minimum 32 characters) |
| `JWT_EXPIRATION_MS` | No | `86400000` | JWT expiration time in milliseconds (24 hours) |
| `CORS_ALLOWED_ORIGINS` | No | `http://localhost:3000,http://localhost:5173` | Comma-separated allowed frontend origins |
| `ADMIN_NAME` | No | `System Admin` | Optional bootstrap admin display name |
| `ADMIN_EMAIL` | No | *(empty)* | Optional bootstrap admin email |
| `ADMIN_PASSWORD` | No | *(empty)* | Optional bootstrap admin password |
| `SERVER_PORT` | No | `8080` | Backend HTTP server port |
| `FRONTEND_PORT` | No | `3000` | Host port mapped to the frontend Nginx container |
| `VITE_API_BASE_URL` | No | `http://localhost:8080/api/v1` | Base REST API URL consumed by the React frontend |

---

## Testing & CI Pipeline

The backend test suite contains **44 automated tests** covering every architectural layer:

* **Domain Unit Tests (`BugStatusTest`):** Exhaustive validation of valid and invalid state machine transitions (19 tests).
* **Service Unit Tests (`BugServiceTest`, `UserServiceTest`):** Isolated business logic, pagination capping, `ApplicationEventPublisher` verification, and role-filtered user lookups with Mockito (9 tests).
* **Security & Auth Integration Tests (`AuthIntegrationTest`):** Registration, login, JWT validation, and `401 Unauthorized` handling (7 tests).
* **Core Business Integration Tests (`CoreWorkflowIntegrationTest`):** End-to-end RBAC (`403 Forbidden`), assignee role validation (`400 Bad Request`), state conflicts (`409 Conflict`), dynamic filtering, and comments ordering (5 tests).
* **Async Observer Integration Tests (`AsyncNotificationIntegrationTest`):** Real `AFTER_COMMIT` dispatch on `notif-exec-*` threads, rollback non-dispatch, SMTP fault isolation, and anti-IDOR checks using Awaitility (3 tests).
* **Application Context Test (`BugtrackBackendApplicationTests`):** Verifies full Spring context wiring against PostgreSQL (1 test).

### Run Checks Locally

**Backend:** Set `TEST_DB_URL`, `TEST_DB_USER`, and `TEST_DB_PASSWORD` pointing to your test PostgreSQL database, then run:

```bash
cd backend
./mvnw clean verify
```

**Frontend:** Run ESLint and the TypeScript/Vite production build:

```bash
cd frontend
pnpm lint
pnpm build
```

Every push and pull request targeting `main` automatically runs both pipelines in parallel inside GitHub Actions: the backend test suite against an ephemeral `postgres:16-alpine` service container and the frontend lint + build job on Node.js 22 with `pnpm`.

---

## Project Structure

```text
BugTrack_IO/
├── .github/workflows/
│   └── ci.yml                 # Parallel GitHub Actions CI (Backend Java 21 + Frontend Node 22)
├── backend/
│   ├── src/main/java/com/bugtrackio/
│   │   ├── config/            # AsyncConfig, CorsConfig, OpenApiConfig
│   │   ├── controller/        # REST controllers (Auth, User, Project, Bug, Comment, Notification)
│   │   ├── dto/               # Java record request/response payloads
│   │   ├── event/             # Immutable domain events (BugStatusChangedEvent)
│   │   ├── exception/         # GlobalExceptionHandler and custom exceptions
│   │   ├── listener/          # Asynchronous AFTER_COMMIT observers
│   │   ├── mapper/            # Entity-to-DTO mappers
│   │   ├── model/             # JPA entities and BugStatus state machine
│   │   ├── repository/        # Spring Data JPA repositories and Specifications
│   │   ├── security/          # JWT filter, JwtService, SecurityConfig, RBAC handlers
│   │   └── service/           # Business services and EmailSender abstraction
│   ├── src/test/java/         # 44 unit and integration tests
│   ├── Dockerfile             # Multi-stage Alpine build with non-root user
│   └── pom.xml
├── frontend/
│   ├── src/
│   │   ├── api/               # Axios JWT client and API service modules
│   │   ├── components/        # AppLayout, NotificationBell, modals, badges, ProtectedRoute
│   │   ├── context/           # AuthContext
│   │   ├── pages/             # Login, Register, Projects, Bugs, BugDetail
│   │   ├── types/             # OpenAPI-aligned TypeScript interfaces
│   │   └── utils/             # BugStatus transitions, error parsing, date formatting
│   ├── nginx.conf             # SPA routing fallback and static asset caching
│   ├── Dockerfile             # Multi-stage Node 22 / pnpm -> Nginx Alpine
│   └── package.json
├── docker-compose.yml         # Full-stack local orchestration (PostgreSQL + Backend + Frontend)
└── README.md
```

---

## License

This project is licensed under the terms specified in the [LICENSE](LICENSE) file.
