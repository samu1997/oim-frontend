import { inject } from "@angular/core";
import { CanActivateFn, Router } from "@angular/router";
import { AuthService } from "../../services/auth/auth.service";

export const authGuard: CanActivateFn = (route, state) => {
  const router = inject(Router);
  const authService = inject(AuthService);
  const token = authService.getToken();

  if (token) {
    router.navigate(["/dashboard"]); // 🔹 Redirect to dashboard if logged in
    return false; // 🔹 Prevent access to auth routes
  }
  return true;
};
