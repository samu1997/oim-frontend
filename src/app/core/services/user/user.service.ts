import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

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
    return this.http.put<User>(`${this.apiUrl}/profile`, userData).pipe(
      tap(response => {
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
