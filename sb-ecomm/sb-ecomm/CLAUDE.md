# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Layout

The git root is `E-Comm-App/sb-ecomm/`, but the Maven project is the nested `sb-ecomm/sb-ecomm/` (run all commands from there). `images/` (product uploads, `project.images=images/`) lives at the outer level.

Spring Boot, Java 21, Maven, PostgreSQL, Spring Security + JWT (jjwt), ModelMapper, Lombok, springdoc, spring-retry. Base package `com.ecomm.sb_ecomm`.

## Commands

```
./mvnw spring-boot:run                                   # runs with the "dev" profile by default
./mvnw test                                              # all tests
./mvnw test -Dtest=JwtUtilsTest                          # one class
./mvnw test -Dtest=JwtUtilsTest#methodName               # one method
./mvnw package
```

No linter is configured. Dev needs a local Postgres at `localhost:5432/ecommerce` (see `application-dev.properties`); tests use `src/test/resources/application.properties` (also Postgres dialect, `create-drop`).

## Profiles and config

- `spring.profiles.default=dev`. `application.properties` holds only `${ENV}` placeholders for secrets (`DB_URL`, `DB_USERNAME`, JWT secret, gateway keys); any non-dev profile fails fast if they are missing, and runs with `ddl-auto=validate` (no migrations tool — schema is only auto-created in dev/test).
- `application-dev.properties` is local-only: `create-drop` schema, `cookieSecure=false`, swagger enabled, `app.seed-data.enabled=true` (seeds user1/seller1/admin), and `mock.gateway.enabled=true`. Never rely on it outside local runs.
- Jackson is set to `fail-on-unknown-properties=true`: extra JSON fields → 400.

## Architecture

Package-by-feature (`address, auth, cart, category, order, payment, product`), each with `controllers / services (interface + Impl) / repository / model / payload (DTOs)`. Shared: `common` (`BaseEntity`, `ApiResponse`), `config`, `exceptions`, `validators`, `gateway`.

- **API paths**: everything is versioned under `/api/v1`, with role-based prefixes enforced in the auth security config via `requestMatchers`: `/api/v1/admin/**` → ADMIN, `/api/v1/user/**` → USER/ADMIN, `/api/v1/public/**` open, `/api/v1/auth/**` open except `/auth/user`. Add new endpoints under the right prefix rather than adding per-method security. Not versioned: `/api/webhooks/**` (open, authenticated by HMAC signature) and `/api/mock-gateway/**` (ADMIN).
- **Auth**: stateless JWT carried in an HTTP cookie (name `spring.app.ecom.jwtCookeName`) rather than an Authorization header; `auth/jwt/AuthTokenFilter` runs before `UsernamePasswordAuthenticationFilter`. CSRF is disabled. `config/AuthUtils` resolves the current user; user-scoped endpoints must check ownership (see `UserScopedEndpointsTest`, `PaymentOwnershipTest`).
- **Order/payment flow** (spans several files):
  1. Order placement creates the order and a payment via the mock gateway (`gateway/`, only active when `mock.gateway.enabled=true`).
  2. The gateway calls `payment/webhook/WebhookController`; `SignatureUtil` verifies the HMAC with `mock.gateway.signing-secret`, and `WebhookEvent` rows claim each event for idempotency.
  3. A successful payment publishes `PaymentSucceededEvent`; `order/event/PaymentSucceededEventListener` handles it in `BEFORE_COMMIT`, so order confirmation runs in the same transaction as the payment update and webhook claim. A failure rolls everything back, the webhook returns 500, and the gateway retries. Keep that handler transactional and idempotent.
  `RetryConfig` enables spring-retry for contention-prone paths.
- **Tests**: all under `src/test/.../security`, covering config profiles, JWT, hardening, request validation, ownership, and mock-gateway gating. `docs/bug-reports/SECURITY_FIX_REPORT.md` records the security fixes behind them.

## Conventions

Recent commits follow Conventional Commits (`fix(order): ...`, `refactor(api): ...`); use correct HTTP verbs (PUT full update, PATCH partial).
