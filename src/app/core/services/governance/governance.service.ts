import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { MatSnackBar } from '@angular/material/snack-bar';

import { AuditCategory, AuditLogEntry, DepartmentQuota } from '../../models/user.model';
import { environment } from '../../../../environments/environments';

export interface AuditLogFilter {
  category?: AuditCategory | '';
  actorId?: string;
  startDate?: string;
  endDate?: string;
  page?: number;
  limit?: number;
}

@Injectable({
  providedIn: 'root',
})
export class GovernanceService {
  private readonly quotasUrl = `${environment.apiUrl}/quotas`;
  private readonly auditUrl = `${environment.apiUrl}/audit-logs`;

  constructor(
    private http: HttpClient,
    private snackBar: MatSnackBar,
  ) {}

  getQuotas(): Observable<DepartmentQuota[]> {
    return this.http.get<DepartmentQuota[]>(this.quotasUrl);
  }

  updateQuota(department: string, monthlyItemLimit: number): Observable<DepartmentQuota> {
    const cleanDept = department.trim();
    const clampedLimit = Math.max(0, Math.floor(monthlyItemLimit));
    return this.http
      .put<DepartmentQuota>(`${this.quotasUrl}/${encodeURIComponent(cleanDept)}`, {
        monthlyItemLimit: clampedLimit,
      })
      .pipe(
        tap(() => {
          this.snackBar.open(`Quota updated for ${cleanDept}`, 'Close', { duration: 3000 });
        }),
      );
  }

  getAuditLogs(filter?: AuditLogFilter): Observable<AuditLogEntry[]> {
    let params = new HttpParams();
    if (filter?.category) {
      params = params.set('category', filter.category);
    }
    if (filter?.actorId?.trim()) {
      params = params.set('actorId', filter.actorId.trim());
    }
    if (filter?.startDate) {
      params = params.set('startDate', filter.startDate);
    }
    if (filter?.endDate) {
      params = params.set('endDate', filter.endDate);
    }
    const page = Math.max(1, Math.floor(filter?.page ?? 1));
    const limit = Math.min(100, Math.max(1, Math.floor(filter?.limit ?? 50)));
    params = params.set('page', String(page)).set('limit', String(limit));

    return this.http.get<AuditLogEntry[]>(this.auditUrl, { params });
  }
}
