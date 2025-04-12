import { inject } from "@angular/core";
import { CanActivateFn, Router } from "@angular/router";
import { AuthService } from "../../services/auth/auth.service";

export const authenticatedGuard: CanActivateFn = (route, state) => {
  const router = inject(Router);
  const authService = inject(AuthService);
  const token = authService.getToken();

  if (!token && authService.isTokenExpired()) {
    router.navigate(["/auth/login"]); // 🔹 Redirect to login if NOT logged in
    return false;
  }

  return true;
};
