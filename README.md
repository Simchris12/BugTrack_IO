# BugTrack_IO

[![Backend CI](https://github.com/Simchris12/BugTrack_IO/actions/workflows/ci.yml/badge.svg)](https://github.com/Simchris12/BugTrack_IO/actions/workflows/ci.yml)
![Java](https://img.shields.io/badge/Java-21-orange)
![Spring Boot](https://img.shields.io/badge/Spring%20Boot-4.2.1-brightgreen)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-blue)
![Docker](https://img.shields.io/badge/Docker-Multi--Stage-2496ED)

**BugTrack_IO** is a production-oriented RESTful backend for crowd-testing and software bug lifecycle management. Built with **Java 21**, **Spring Boot 4.2.1**, and **PostgreSQL 16**, it focuses on clean domain modeling, stateless JWT security with role-based access control (RBAC), asynchronous event-driven notifications, and automated CI verification.

---

## Engineering Highlights

* **Domain-Driven State Machine:** Bug lifecycle transitions (`OPEN`, `IN_PROGRESS`, `RESOLVED`, `CLOSED`, `REOPENED`) are encapsulated directly inside the `BugStatus` domain model, preventing invalid state jumps with `409 Conflict` responses and keeping service methods free of sprawling conditionals.
* **Asynchronous Observer Pattern (`AFTER_COMMIT`):** Status updates publish an immutable `BugStatusChangedEvent` (carrying only IDs and status values to avoid detached JPA entity issues across threads). Independent observers (`EmailNotificationListener` and `InAppNotificationListener`) run on a bounded `ThreadPoolTaskExecutor` (`core=4`, `max=10`, `queue=100`, `CallerRunsPolicy`) only after PostgreSQL commits the transaction, with isolated `try/catch` fault boundaries so email failures never impact in-app persistence or HTTP latency.
* **Stateless Security & Anti-IDOR Enforcement:** Authentication uses signed JWT bearer tokens with method-level RBAC (`@PreAuthorize`) across `ADMIN`, `TESTER`, and `DEVELOPER` roles. Reporter and comment author identities are always extracted from `@AuthenticationPrincipal`, and notification updates enforce ownership checks (`findByIdAndUserId`).
* **Query & Pagination Optimization:** Dynamic filtering (`projectId`, `status`, `severity`) is implemented via JPA Criteria API (`BugSpecifications`), paired with `@EntityGraph` fetch plans to prevent N+1 queries and server-side pagination capped at 50 items per page.
* **Production Readiness:** Includes parameterized CORS, public health probes via Spring Boot Actuator (`/actuator/health`), a non-root multi-stage Alpine `Dockerfile`, Docker Compose orchestration with healthchecks, and a GitHub Actions CI pipeline running 42 automated tests against PostgreSQL 16.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Language & Runtime** | Java 21 (Eclipse Temurin) |
| **Framework** | Spring Boot 4.2.1 (Web, Data JPA, Security, Validation, Actuator) |
| **Database** | PostgreSQL 16, Hibernate ORM |
| **Security** | Stateless JWT (Bearer), BCrypt, Method-Level RBAC (`@PreAuthorize`) |
| **API Documentation** | Springdoc OpenAPI 3.0.0 (Swagger UI with Bearer Auth) |
| **Testing** | JUnit 5, Mockito, MockMvc, Awaitility |
| **DevOps & CI/CD** | Docker (Multi-Stage), Docker Compose, GitHub Actions, Maven Wrapper |

---

## API Endpoints Overview

| Module | Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- | :--- |
| **Auth** | `POST` | `/api/v1/auth/register` | Public | Register a new user account |
| **Auth** | `POST` | `/api/v1/auth/login` | Public | Authenticate and receive a JWT bearer token |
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
* **Java 21** and a local **PostgreSQL 16** instance.

### Option 1: Run with Docker Compose

1. Clone the repository:

```bash
git clone https://github.com/Simchris12/BugTrack_IO.git
cd BugTrack_IO
```

2. Build and start PostgreSQL and the backend container:

```bash
docker compose up --build
```

3. Verify the API is live:
   * Health Check: `http://localhost:8080/actuator/health`
   * Swagger UI: `http://localhost:8080/swagger-ui/index.html`

### Option 2: Run Locally with Maven Wrapper

1. Create a PostgreSQL database (for example, `bugtrack_db`).
2. Configure the required environment variables (see table below).
3. Start the application from the `backend` directory:

```bash
cd backend
./mvnw spring-boot:run
```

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
| `SERVER_PORT` | No | `8080` | HTTP server port |

---

## Testing & CI Pipeline

The test suite contains **42 automated tests** covering every architectural layer:

* **Domain Unit Tests (`BugStatusTest`):** Exhaustive validation of valid and invalid state machine transitions (19 tests).
* **Service Unit Tests (`BugServiceTest`):** Isolated business logic, pagination capping, and `ApplicationEventPublisher` verification with Mockito (7 tests).
* **Security & Auth Integration Tests (`AuthIntegrationTest`):** Registration, login, JWT validation, and `401 Unauthorized` handling (7 tests).
* **Core Business Integration Tests (`CoreWorkflowIntegrationTest`):** End-to-end RBAC (`403 Forbidden`), assignee role validation (`400 Bad Request`), state conflicts (`409 Conflict`), dynamic filtering, and comments ordering (5 tests).
* **Async Observer Integration Tests (`AsyncNotificationIntegrationTest`):** Real `AFTER_COMMIT` dispatch on `notif-exec-*` threads, rollback non-dispatch, SMTP fault isolation, and anti-IDOR checks using Awaitility (3 tests).
* **Application Context Test (`BugtrackBackendApplicationTests`):** Verifies full Spring context wiring against PostgreSQL (1 test).

### Run the Test Suite Locally

Set `TEST_DB_URL`, `TEST_DB_USER`, and `TEST_DB_PASSWORD` pointing to your test PostgreSQL database, then run:

```bash
cd backend
./mvnw clean verify
```

Every push and pull request targeting `main` automatically runs this full suite inside GitHub Actions with an ephemeral `postgres:16-alpine` service container.

---

## Project Structure

```text
BugTrack_IO/
├── .github/workflows/
│   └── ci.yml                 # GitHub Actions CI pipeline (Java 21 + PostgreSQL 16)
├── backend/
│   ├── src/main/java/com/bugtrackio/
│   │   ├── config/            # AsyncConfig, CorsConfig, OpenApiConfig
│   │   ├── controller/        # REST controllers (Auth, Project, Bug, Comment, Notification)
│   │   ├── dto/               # Java record request/response payloads
│   │   ├── event/             # Immutable domain events (BugStatusChangedEvent)
│   │   ├── exception/         # GlobalExceptionHandler and custom exceptions
│   │   ├── listener/          # Asynchronous AFTER_COMMIT observers
│   │   ├── mapper/            # Entity-to-DTO mappers
│   │   ├── model/             # JPA entities and BugStatus state machine
│   │   ├── repository/        # Spring Data JPA repositories and Specifications
│   │   ├── security/          # JWT filter, JwtService, SecurityConfig, RBAC handlers
│   │   └── service/           # Business services and EmailSender abstraction
│   ├── src/test/java/         # 42 unit and integration tests
│   ├── Dockerfile             # Multi-stage Alpine build with non-root user
│   └── pom.xml
├── docker-compose.yml         # Full-stack local orchestration
└── README.md
```

---

## License

This project is licensed under the terms specified in the [LICENSE](LICENSE) file.
