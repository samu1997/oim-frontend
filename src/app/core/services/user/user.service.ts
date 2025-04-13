import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { User } from '../../models/user.model';
import { MatSnackBar } from '@angular/material/snack-bar';
import { tap } from 'rxjs/operators';

@Injectable({
  providedIn: 'root',
})
export class UserService {
  private readonly apiUrl = 'http://localhost:4201';
  private usersUrl = `${this.apiUrl}/users`;

  constructor(
    private http: HttpClient,
    private snackBar: MatSnackBar,
  ) {}

  getCurrentUser(): Observable<User> {
    return this.http.get<User>(`${this.usersUrl}/profile`);
  }

  updateProfile(userData: Partial<User>): Observable<User> {
    return this.http.put<User>(`${this.usersUrl}/profile`, userData).pipe(
      tap(response => {
        this.snackBar.open('Profile updated successfully', 'Close', { duration: 3000 });
      }),
    );
  }

  // Admin methods
  getAllUsers(): Observable<User[]> {
    return this.http.get<User[]>(this.usersUrl);
  }

  getUserById(id: string): Observable<User> {
    return this.http.get<User>(`${this.usersUrl}/${id}`);
  }

  updateUserRole(userId: string, role: 'admin' | 'employee'): Observable<User> {
    return this.http.put<User>(`${this.usersUrl}/${userId}/role`, { role }).pipe(
      tap(response => {
        this.snackBar.open(`User role updated to ${role}`, 'Close', { duration: 3000 });
      }),
    );
  }
}
