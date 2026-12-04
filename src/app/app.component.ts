import { Component, ChangeDetectionStrategy } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from './core/services/auth/auth.service';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  standalone: false,
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './app.component.scss',
})
export class AppComponent {
  showNavbar: boolean = true;
  title = 'Office Inventory Management';
  isAuthenticated = false;

  constructor(
    private router: Router,
    private authService: AuthService,
  ) {
    this.router.events.subscribe(() => {
      this.showNavbar = !this.router.url.startsWith('/auth'); // Hide navbar for auth routes
    });

    this.authService.isAuthenticated$.subscribe(isAuthenticated => {
      this.isAuthenticated = isAuthenticated;
    });

    // Check if user is already logged in (e.g., from previous session)
    this.authService.checkAuthStatus();
  }
}
