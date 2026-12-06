# oim-frontend

Office Inventory Management (OIM) web frontend built with Angular 22, Angular Material, NgRx 22, and Express 5 SSR.

## Features

- **Authentication & Session Lifecycle:** JWT login (`/auth/login`), account activation and password reset (`/auth/forgetPassword`), cross-tab session synchronization, and automatic logout on token expiry or `401` responses.
- **Inventory Management:** Searchable, paginated inventory catalog (`/inventory/list`) backed by NgRx Store and Effects, plus admin item creation (`/inventory/add`).
- **Employee Dashboard, Cart & Orders:** Workspace overview (`/dashboard`), per-user scoped shopping cart (`/dashboard/cart`), and order history (`/dashboard/orders`).
- **User Profile:** Profile management at `/user`.
- **Admin Portal:** Order management (`/admin/orders`) and user role administration (`/admin/users`) restricted to `admin` and `superAdmin` roles.
- **Design System & Theming:** Console Graphite (dark default) and Console Paper (light) modes powered by OKLCH tokens (`src/styles/tokens.css`, [design.md](design.md)) and toggled via `ThemeService`.

## Tech Stack

- **Framework:** Angular `^22.3.2` & Angular Material / CDK `^22.3.2` (module-based, `standalone: false`)
- **State Management:** NgRx `^22.0.1` (`Store`, `Effects`, `StoreDevtools`)
- **SSR & Server:** Angular SSR (`@angular/ssr ^22.3.0`) + Express `^5.3.0` (`src/server.ts`, `RenderMode.Client`)
- **Language & Reactive:** TypeScript `~6.0.3` (strict compiler and template checks) & RxJS `~7.8.0`
- **Testing:** Vitest `^5.0.0` + `jsdom` via `@angular/build:unit-test`
- **Formatting:** Prettier `^3.10.2`

## Prerequisites & Getting Started

- **Node.js** and **npm**
- **OIM Backend API** running at `http://localhost:4201` (default development `apiUrl`)

```bash
npm install
npm start
```

The development server runs at `http://localhost:4200`.

## Environment Configuration

- `src/environments/environments.ts` — Development configuration (`apiUrl: 'http://localhost:4201'`).
- `src/environments/environments.prod.ts` — Production configuration, swapped automatically via `angular.json` `fileReplacements` during `npm run build`. Update `apiUrl` to your production HTTPS endpoint before deploying.

## Scripts & Commands

```bash
# Development & SSR
npm start                                           # Start dev server (ng serve)
npm run watch                                       # Development build in watch mode
npm run build                                       # Production browser & SSR build (dist/oim-frontend)
npm run serve:ssr:oim-frontend                      # Run Express 5 SSR server (PORT env var or 4000)

# Testing (Vitest + jsdom)
npm test                                            # Run unit tests in watch mode
npx ng test --watch=false                           # Run full test suite once
npx ng test --include="**/filename.spec.ts" --watch=false

# Formatting (Prettier)
npm run prettier:fix                                # Format src/**/*.{ts,js,json,css,html,scss}
npx prettier --write README.md                      # Format root Markdown files
```

## Routes & Access Control

| Route                  | Access / Guards                                                             |
| ---------------------- | --------------------------------------------------------------------------- |
| `/auth/login`          | `authGuard` (unauthenticated users)                                         |
| `/auth/forgetPassword` | `authGuard` (unauthenticated users)                                         |
| `/dashboard`           | `authenticatedGuard`                                                        |
| `/dashboard/cart`      | `authenticatedGuard`                                                        |
| `/dashboard/orders`    | `authenticatedGuard`                                                        |
| `/inventory/list`      | `authenticatedGuard`                                                        |
| `/inventory/add`       | `authenticatedGuard`, `roleGuard` (`admin`, `superAdmin`)                   |
| `/user`                | `authenticatedGuard`                                                        |
| `/admin/orders`        | `roleMatchGuard`, `authenticatedGuard`, `roleGuard` (`admin`, `superAdmin`) |
| `/admin/users`         | `roleMatchGuard`, `authenticatedGuard`, `roleGuard` (`admin`, `superAdmin`) |

## Project Structure

```text
├── AGENTS.md                # Agentic coding, testing, and security guidelines
├── design.md                # Locked design system (Console Graphite / Paper)
├── LICENSE                  # Apache License 2.0
├── public/                  # Static public assets
└── src/
    ├── environments/        # environments.ts (dev) & environments.prod.ts (prod)
    ├── styles/              # tokens.css, base.css, material-bridge.scss, patterns.scss
    ├── server.ts            # Express 5 SSR server & security headers middleware
    └── app/
        ├── admin/           # Admin orders and user role management
        ├── auth/            # Login and password reset / activation
        ├── core/
        │   ├── guards/      # authGuard, authenticatedGuard, roleGuard, roleMatchGuard
        │   ├── interceptor/ # jwtInterceptor and errorHandlingInterceptor
        │   ├── models/      # Domain interfaces and types
        │   ├── redux/       # NgRx actions, effects, reducers, selectors
        │   └── services/    # Singleton services (auth, api, inventory, order, theme, user, etc.)
        ├── dashboard/       # Dashboard, cart, and user order history
        ├── inventory/       # Inventory listing and admin item creation
        ├── shared/          # Shared components, navigation, footer
        └── user/            # User profile management
```

## Security & Deployment Notes

- Client-side route guards and input validation act as UX and defense-in-depth; the backend API must independently enforce RBAC and JWT verification/revocation.
- `jwtInterceptor` attaches bearer tokens only to requests matching `environment.apiUrl` (excluding `/auth/login` and `/auth/activate`) and guards `401` auto-logout against cross-tab token clobbering.
- `src/server.ts` disables `x-powered-by` and applies `X-Frame-Options: DENY`, `Content-Security-Policy: frame-ancestors 'none'`, `X-Content-Type-Options: nosniff`, and `Referrer-Policy: strict-origin-when-cross-origin`. Review `trustProxyHeaders` before production deployment.

## Documentation & License

- [design.md](design.md) — Visual design system, OKLCH tokens, typography, and motion rules.
- [AGENTS.md](AGENTS.md) — Coding standards, test workflow, and security invariants.
- Licensed under the [Apache License 2.0](LICENSE).
