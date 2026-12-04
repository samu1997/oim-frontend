# AGENTS.md - Agentic Coding Guidelines

This document provides guidelines for agents working in the oim-frontend repository.

## Project Overview

- **Framework**: Angular 21 with Angular Material
- **State Management**: NgRx (Store, Effects, DevTools)
- **Testing**: Karma + Jasmine
- **Formatting**: Prettier
- **TypeScript**: Strict mode enabled

## Build Commands

```bash
# Development
npm start              # Start dev server (ng serve)
npm run watch          # Build with watch mode (development)

# Production
npm run build          # Production build (ng build)

# Testing
npm test               # Run all tests (Karma)
ng test --watch        # Run tests in watch mode
ng test --include="**/filename.spec.ts"  # Run single test file
ng test --include="**/user.service.spec.ts" --watch=false  # Run single test non-watch

# Formatting
npm run prettier:fix   # Format all code (ts, js, json, css, html, scss)
```

## Code Style Guidelines

### General Rules

- Use **strict TypeScript** (strict mode enabled in tsconfig.json)
- Enable all strict compiler options: `strict`, `noImplicitOverride`, `noPropertyAccessFromIndexSignature`, `noImplicitReturns`, `noFallthroughCasesInSwitch`
- Use Angular Material components when possible
- Components use **module-based** architecture (standalone: false)

### Formatting (Prettier)

- **Single quotes** for all strings
- **Semicolons** required
- **Tab width**: 2 spaces
- **Trailing commas**: all
- **Print width**: 100 characters
- **Arrow functions**: avoid parentheses around single parameters

### TypeScript Conventions

```typescript
// Use explicit types for function parameters and return types
function getUser(id: string): User {
  return this.users.find(u => u.id === id);
}

// Use interface for object shapes
interface User {
  id: string;
  name: string;
  email: string;
}

// Use type for unions, intersections, primitives
type UserRole = 'admin' | 'user' | 'guest';
```

### Naming Conventions

- **Files**: kebab-case (e.g., `user.service.ts`, `list-inventory.component.ts`)
- **Classes**: PascalCase (e.g., `UserService`, `DashboardComponent`)
- **Interfaces**: PascalCase with optional "I" prefix discouraged
- **Constants**: SCREAMING_SNAKE_CASE
- **Component selector**: kebab-case with `app-` prefix (configured as `app`)

### Angular Patterns

#### Services

- Place in `core/services/` or feature-specific directories
- Use providedIn: 'root' for singleton services
- Name: `[feature].service.ts`

#### Components

- Use standalone: false (module-based)
- Feature components in feature directories
- Shared components in `shared/components/`
- Name: `[feature].component.ts`

#### NgRx

- Actions: `[Feature] ActionName`
- Reducers: Feature state management
- Effects: Handle side effects
- Selectors: Memoized state selectors

### Import Order

```typescript
// 1. Angular core
import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';

// 2. Third-party
import { Store } from '@ngrx/store';
import { MatButtonModule } from '@angular/material/button';

// 3. Internal - absolute imports
import { UserService } from 'src/app/core/services/user/user.service';

// 4. Internal - relative imports
import { User } from '../../models/user.model';
```

### Error Handling

- Use Angular's ErrorHandler for global error handling
- Use HTTP interceptors for API error handling (already configured in `core/interceptor/`)
- Handle errors in services and display user-friendly messages via NotificationService

### Template Guidelines

- Use Angular Material components when available
- Use async pipe for observable subscriptions
- Use *ngIf and *ngFor with modern @if and @for syntax where appropriate

### Testing

- Unit tests: `*.spec.ts` files alongside components/services
- Use Jasmine for test assertions
- Run single test with `--include` flag
- Follow AAA pattern: Arrange, Act, Assert

### Component Structure

```typescript
@Component({
  selector: 'app-feature',
  templateUrl: './feature.component.html',
  styleUrls: ['./feature.component.scss'],
  providers: [], // Add component-level providers if needed
})
export class FeatureComponent implements OnInit {
  // Inject dependencies via constructor
  constructor(private service: Service) {}

  ngOnInit(): void {
    // Initialize component
  }
}
```

## Project Structure

```
src/
├── app/
│   ├── admin/           # Admin module
│   ├── auth/            # Authentication (login, signup, forget-password)
│   ├── core/            # Core services, guards, interceptors
│   │   ├── services/
│   │   ├── guards/
│   │   └── interceptor/
│   ├── dashboard/       # Main dashboard module
│   ├── inventory/       # Inventory management
│   ├── shared/          # Shared components, pipes, directives
│   └── user/            # User module
├── assets/              # Static assets
├── environments/        # Environment configs
└── styles.scss          # Global styles
```

## Budget Limits

- Initial bundle: 500kB warning, 1MB error
- Component styles: 4kB warning, 8kB error
