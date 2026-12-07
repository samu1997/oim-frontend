import { isPlatformBrowser } from '@angular/common';
import { Inject, Injectable, PLATFORM_ID } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HttpClient, HttpParams } from '@angular/common/http';
import { BehaviorSubject, EMPTY, Observable, Subscription, interval } from 'rxjs';
import { catchError, switchMap, tap } from 'rxjs/operators';

import { AppNotification } from '../../models/order.model';
import { AuthService } from '../auth/auth.service';
import { environment } from '../../../../environments/environments';

export interface NotificationListResponse {
  notifications: AppNotification[];
  unreadCount: number;
}

@Injectable({
  providedIn: 'root',
})
export class NotificationService {
  private readonly apiUrl = `${environment.apiUrl}/notifications`;
  private readonly notificationsSubject = new BehaviorSubject<AppNotification[]>([]);
  private readonly unreadCountSubject = new BehaviorSubject<number>(0);

  notifications$ = this.notificationsSubject.asObservable();
  unreadCount$ = this.unreadCountSubject.asObservable();

  private pollSub: Subscription | null = null;

  constructor(
    private http: HttpClient,
    private authService: AuthService,
    @Inject(PLATFORM_ID) private readonly platformId: object,
  ) {
    this.authService.currentUser$.pipe(takeUntilDestroyed()).subscribe(user => {
      this.stopPolling();
      if (user?._id && isPlatformBrowser(this.platformId)) {
        this.refresh().subscribe();
        this.pollSub = interval(45000)
          .pipe(switchMap(() => this.refresh()))
          .subscribe();
      } else {
        this.notificationsSubject.next([]);
        this.unreadCountSubject.next(0);
      }
    });
  }

  private stopPolling(): void {
    this.pollSub?.unsubscribe();
    this.pollSub = null;
  }

  refresh(unreadOnly = false): Observable<NotificationListResponse> {
    let params = new HttpParams().set('limit', '30');
    if (unreadOnly) {
      params = params.set('unreadOnly', 'true');
    }
    return this.http.get<NotificationListResponse>(this.apiUrl, { params }).pipe(
      tap(res => {
        const list = res?.notifications ?? [];
        this.notificationsSubject.next(list);
        this.unreadCountSubject.next(
          typeof res?.unreadCount === 'number'
            ? res.unreadCount
            : list.filter(n => !n.isRead).length,
        );
      }),
      catchError(() => EMPTY),
    );
  }

  markAsRead(id: string): Observable<AppNotification> {
    return this.http
      .patch<AppNotification>(`${this.apiUrl}/${encodeURIComponent(id)}/read`, {})
      .pipe(
        tap(() => {
          const updated = this.notificationsSubject.value.map(n =>
            n._id === id ? { ...n, isRead: true } : n,
          );
          this.notificationsSubject.next(updated);
          this.unreadCountSubject.next(updated.filter(n => !n.isRead).length);
        }),
      );
  }

  markAllRead(): Observable<unknown> {
    return this.http.patch(`${this.apiUrl}/read-all`, {}).pipe(
      tap(() => {
        const updated = this.notificationsSubject.value.map(n => ({ ...n, isRead: true }));
        this.notificationsSubject.next(updated);
        this.unreadCountSubject.next(0);
      }),
    );
  }
}
