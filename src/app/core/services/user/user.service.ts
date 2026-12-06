import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';

import { User } from '../../models/user.model';
import { MatSnackBar } from '@angular/material/snack-bar';
import { tap } from 'rxjs/operators';
import { environment } from '../../../../environments/environments';

@Injectable({
  providedIn: 'root',
})
export class UserService {
  private readonly apiUrl = `${environment.apiUrl}/user`;

  constructor(
    private http: HttpClient,
    private snackBar: MatSnackBar,
  ) {}

  getCurrentUser(): Observable<User> {
    return this.http.get<User>(`${this.apiUrl}/profile`);
  }

  updateProfile(userData: Partial<User>): Observable<User> {
    const payload: Partial<Pick<User, 'name' | 'department' | 'profileImage'>> = {};
    if (typeof userData.name === 'string' && userData.name.trim().length > 0) {
      payload.name = userData.name.trim();
    }
    if (typeof userData.department === 'string' && userData.department.trim().length > 0) {
      payload.department = userData.department.trim();
    }
    if (typeof userData.profileImage === 'string' && userData.profileImage.trim().length > 0) {
      payload.profileImage = userData.profileImage.trim();
    }

    if (Object.keys(payload).length === 0) {
      return throwError(() => new Error('No profile fields to update'));
    }

    return this.http.put<User>(`${this.apiUrl}/profile`, payload).pipe(
      tap(() => {
        this.snackBar.open('Profile updated successfully', 'Close', { duration: 3000 });
      }),
    );
  }

  // Admin methods
  getAllUsers(): Observable<User[]> {
    return this.http.get<User[]>(this.apiUrl);
  }

  getUserById(id: string): Observable<User> {
    return this.http.get<User>(`${this.apiUrl}/${id}`);
  }

  updateUserRole(userId: string, role: 'admin' | 'employee'): Observable<User> {
    return this.http.put<User>(`${this.apiUrl}/${userId}/role`, { role }).pipe(
      tap(response => {
        this.snackBar.open(`User role updated to ${role}`, 'Close', { duration: 3000 });
      }),
    );
  }
}
