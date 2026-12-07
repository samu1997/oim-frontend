import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';

import { BulkRoleUpdateResult, InviteUserPayload, User, UserRole } from '../../models/user.model';
import { MatSnackBar } from '@angular/material/snack-bar';
import { tap } from 'rxjs/operators';
import { environment } from '../../../../environments/environments';

export interface UserQueryFilter {
  role?: UserRole | '';
  department?: string;
  search?: string;
  includeInactive?: boolean;
}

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
  getAllUsers(filter?: UserQueryFilter): Observable<User[]> {
    let params = new HttpParams();
    if (filter?.role) {
      params = params.set('role', filter.role);
    }
    if (filter?.department?.trim()) {
      params = params.set('department', filter.department.trim().slice(0, 100));
    }
    if (filter?.search?.trim()) {
      params = params.set('search', filter.search.trim().slice(0, 100));
    }
    if (filter?.includeInactive !== undefined) {
      params = params.set('includeInactive', String(filter.includeInactive));
    }
    return this.http.get<User[]>(this.apiUrl, { params });
  }

  getUserById(id: string): Observable<User> {
    return this.http.get<User>(`${this.apiUrl}/${encodeURIComponent(id)}`);
  }

  updateUserRole(userId: string, role: UserRole): Observable<User> {
    return this.http.put<User>(`${this.apiUrl}/${encodeURIComponent(userId)}/role`, { role }).pipe(
      tap(() => {
        this.snackBar.open(`User role updated to ${role}`, 'Close', { duration: 3000 });
      }),
    );
  }

  bulkUpdateRoles(userIds: string[], role: UserRole): Observable<BulkRoleUpdateResult> {
    const cleanIds = userIds.map(id => id.trim()).filter(Boolean);
    if (cleanIds.length === 0) {
      return throwError(() => new Error('Select at least one user'));
    }
    return this.http
      .patch<BulkRoleUpdateResult>(`${this.apiUrl}/bulk-role`, {
        userIds: cleanIds,
        role,
      })
      .pipe(
        tap(result => {
          const count = result.updated?.length ?? 0;
          this.snackBar.open(`Updated ${count} user role(s) to ${role}`, 'Close', {
            duration: 3000,
          });
        }),
      );
  }

  inviteUser(payload: InviteUserPayload): Observable<User> {
    const cleanPayload: InviteUserPayload = {
      name: payload.name.trim(),
      email: payload.email.trim().toLowerCase(),
      role: payload.role,
      department: payload.department.trim(),
    };
    return this.http.post<User>(`${this.apiUrl}/invite`, cleanPayload).pipe(
      tap(() => {
        this.snackBar.open(`Invitation sent to ${cleanPayload.email}`, 'Close', { duration: 3000 });
      }),
    );
  }

  setUserStatus(userId: string, isActive: boolean): Observable<User> {
    return this.http
      .patch<User>(`${this.apiUrl}/${encodeURIComponent(userId)}/status`, { isActive })
      .pipe(
        tap(() => {
          this.snackBar.open(isActive ? 'User reactivated' : 'User deactivated', 'Close', {
            duration: 3000,
          });
        }),
      );
  }
}
