# AGENTS.md - Agentic Coding Guidelines

Guidelines for coding agents working in `oim-frontend`.

## Project Overview

- **Framework:** Angular 22 (`^22.3.2`) with Angular Material (`^22.3.2`)
- **State Management:** NgRx 22 (`Store`, `Effects`, `StoreDevtools`)
- **Rendering:** Angular SSR with Express 5 (`src/server.ts`, `RenderMode.Client` in `src/app/app.routes.server.ts`)
- **Testing:** Vitest 5 + `jsdom` via `@angular/build:unit-test`
- **Formatting:** Prettier 3 (`.prettierrc`)
- **TypeScript:** TypeScript 6 with strict compiler and template checks enabled (`tsconfig.json`)

## Commands

```bash
# Development & SSR
npm start                                           # Dev server (ng serve)
npm run watch                                       # Development build in watch mode
npm run build                                       # Production build (ng build)
npm run serve:ssr:oim-frontend                      # Run built Express SSR server

# Testing (Vitest + jsdom)
npm test                                            # Run unit tests (watch mode)
ng test --watch=false                               # Run full test suite once
ng test --include="**/filename.spec.ts" --watch=false

# Formatting (run Prettier after every change)
npm run prettier:fix                                # Formats src/**/*.{ts,js,json,css,html,scss}
npx prettier --write AGENTS.md                      # Formats root/Markdown files (not covered by prettier:fix)
```

## Architecture & Code Style

- **TypeScript:** Keep all strict checks passing (`strict`, `noImplicitOverride`, `noPropertyAccessFromIndexSignature`, `noImplicitReturns`, `noFallthroughCasesInSwitch`) along with Angular `strictTemplates`, `strictInjectionParameters`, and `strictInputAccessModifiers`. Prefer explicit parameter and return types, `interface` for object shapes, and `type` for unions/primitives.
- **Formatting (Prettier):** Single quotes, semicolons, 2-space indentation, trailing commas (`all`), print width 100, and `arrowParens: 'avoid'`. Run Prettier after every edit.
- **Module-Based Angular:** Components, directives, and pipes use `standalone: false` (configured in `angular.json`). Use the `app-` component selector prefix, singular `styleUrl`, and `ChangeDetectionStrategy.Eager` where declared.
- **Functional Primitives:** Implement route guards as `CanActivateFn` / `CanMatchFn` and HTTP interceptors as `HttpInterceptorFn`.
- **Naming:** `kebab-case` filenames (`list-inventory.component.ts`, `user.service.ts`), `PascalCase` classes and interfaces (without an `I` prefix), and `SCREAMING_SNAKE_CASE` constants.
- **Import Order:** Angular packages (`@angular/*`), then third-party (`@ngrx/*`, `rxjs`, `jwt-decode`), then internal imports.
- **Services & State:** Place singleton services (`providedIn: 'root'`) under `src/app/core/services/`. Keep NgRx actions (`[Feature] ActionName`), reducers, effects, and memoized selectors in `src/app/core/redux/`.
- **Templates:** Use Angular Material components, the `async` pipe for subscriptions, and modern `@if` / `@for` control flow.

## UI & Design System

Read `design.md` before changing layouts, colors, typography, motion, or theme behavior.

- **Themes:** Console Graphite (dark default) and Console Paper (light), toggled by `ThemeService` (`src/app/core/services/theme/theme.service.ts`) via `data-mode` and `localStorage['oim-mode']`.
- **Stylesheets:** OKLCH design tokens live in `src/styles/tokens.css`, base/pattern rules in `src/styles/base.css` and `src/styles/patterns.scss`, and the Angular Material M3 bridge in `src/styles/material-bridge.scss`.

## Error Handling

- `AppModule` registers `jwtInterceptor` and `errorHandlingInterceptor` (`src/app/core/interceptor/error-handling/error-handling.interceptor.ts`) via `provideHttpClient(withInterceptors(...))`.
- Use `extractHttpErrorMessage()` to derive user-facing messages from `error.error.message` only (never `error.error.error` or stack traces). `errorHandlingInterceptor` automatically surfaces `413` (`Payload too large (max 100KB)`) and `429` (`Too many requests`) via `MatSnackBar`.

## Testing

- Unit tests use **Vitest 5** with `jsdom` (`vi.fn()`, `vi.mock()`, `HttpTestingController`, `provideHttpClientTesting()`).
- Place `*.spec.ts` files alongside their source files and structure tests using Arrange, Act, Assert (AAA).
- Verify targeted specs with `ng test --include="**/file.spec.ts" --watch=false` and run the full suite (`ng test --watch=false`) before completing code changes.

## Security Guidelines

These invariants come from security audit `run-1` and subsequent remediations. Treat client-side guards and validation as UX and defense-in-depth only; the backend API must independently enforce RBAC, JWT verification/revocation, and activation-token claim binding.

### Build & Environment

- Keep `angular.json` `fileReplacements` mapped to the plural path `src/environments/environments.ts` -> `src/environments/environments.prod.ts`.
- Configure `src/environments/environments.prod.ts` with an HTTPS `apiUrl` (never `http://localhost:4201`) and confirm `npm run build` emits `production:!0` without localhost URLs.

### Route Authorization & SSR Safety

- Gate privileged routes (`/admin`, `/inventory/add`) with `authenticatedGuard` and `roleGuard`, and attach `canMatch: [roleMatchGuard]` on lazy admin routes with explicit `data: { roles: ['admin', 'superAdmin'] }` (`src/app/core/guards/role/role.guard.ts`).
- Guard all route guards and browser-only APIs (`localStorage`, `window`, `document`) with `isPlatformBrowser(PLATFORM_ID)` so SSR (`RenderMode.Client`) fails closed instead of throwing.
- Keep `superAdmin` edit checks (`canEditUserRole`) in admin UI rather than relying on navigation hiding alone.

### Authentication, JWT & Session Lifecycle

- Fail closed in `AuthService.isTokenExpired()`: treat missing, `0`, non-finite, or malformed `exp` claims as expired.
- Derive `expiresAt` from the JWT `exp * 1000` claim (never a fixed TTL), validate login responses (`token`, `isValidUser`, non-expired token), and normalize `_id`/`id`.
- Issue `POST /auth/logout` in `AuthService.logout()` before clearing local session keys (`token`, `user`, `expiresAt`, and legacy `cart`).
- Synchronize auth state across tabs via a `window` `storage` listener guarded by `isPlatformBrowser` and removed in `ngOnDestroy`.

### HTTP Interceptors

- Scope `jwtInterceptor` (`src/app/core/interceptor/jwt/jwt.interceptor.ts`) strictly to requests matching `environment.apiUrl` origin and path prefix, exclude `/auth/login` and `/auth/activate`, and skip expired tokens.
- Guard `401` auto-logout with `authService.getToken() === requestToken` and exclude `/auth/logout` so a delayed `401` in one tab never clobbers a newer session in another tab.
- Surface HTTP errors through `extractHttpErrorMessage()` (`error.error.message` only, never `error.error.error` or stack traces) and handle `413` (100KB limit) and `429` rate limits cleanly.

### Storage, Input & Payload Hygiene

- Scope per-user `localStorage` keys (e.g., `cart:${userId}`), subscribe to `authService.currentUser$` with `takeUntilDestroyed()` to reset state on logout or account switch, and clear legacy unscoped keys.
- Wrap all `JSON.parse` and `jwtDecode` calls in `try/catch` (as in `OrderService.safeParseCart` and `ForgetPasswordComponent`) and verify `exp` plus required claims before enabling token-backed submission.
- Build explicit allowlisted payloads in mutation services (`UserService.updateProfile`, `InventoryService.createInventoryItem`) instead of forwarding raw `Partial<T>` objects.
- Enforce client input bounds (orders: 1–50 items and integer quantity >= 1; search <= 100 chars; pagination `limit` clamped 1–100) and URL-encode dynamic path segments with `encodeURIComponent` when adding or modifying parameterized endpoints.

### Templates & Express SSR (`src/server.ts`)

- Rely on Angular interpolation and built-in sanitization; avoid `innerHTML`, `bypassSecurityTrust*`, `eval`, `postMessage`, and `javascript:void(0)` links (use `<button type="button">` or `routerLink`).
- Preserve `app.disable('x-powered-by')` and `applySecurityHeaders` in `src/server.ts` (`X-Frame-Options: DENY`, `Content-Security-Policy: frame-ancestors 'none'`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`), and review `trustProxyHeaders`/`allowedHosts` before production deployment.

## Project Structure

```text
├── design.md                # Locked design system (Console Graphite / Paper)
├── public/                  # Static public assets
└── src/
    ├── environments/        # environments.ts (dev) & environments.prod.ts (prod)
    ├── styles/              # tokens.css, base.css, material-bridge.scss, patterns.scss
    ├── server.ts            # Express 5 SSR server & security headers middleware
    └── app/
        ├── admin/           # Admin orders and user role management
        ├── auth/            # Login, activation/password reset, signup
        ├── core/            # guards/, interceptor/, models/, redux/, services/
        ├── dashboard/       # Dashboard, cart, and user order history
        ├── inventory/       # Inventory listing and admin item creation
        ├── shared/          # Shared components, navigation, footer
        └── user/            # User profile management
```

## Budget Limits

- **Initial bundle:** `1MB` warning, `1.5MB` error (`angular.json`)
- **Component styles:** `4kB` warning, `8kB` error (`angular.json`)
