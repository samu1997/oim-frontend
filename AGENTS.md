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
