import { Inject, Injectable, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { BehaviorSubject, Observable } from 'rxjs';

export type ThemeMode = 'dark' | 'light';

const STORAGE_KEY = 'oim-mode';

@Injectable({
  providedIn: 'root',
})
export class ThemeService {
  private readonly isBrowser: boolean;
  private readonly modeSubject: BehaviorSubject<ThemeMode>;
  readonly mode$: Observable<ThemeMode>;

  constructor(@Inject(PLATFORM_ID) platformId: object) {
    this.isBrowser = isPlatformBrowser(platformId);
    const initial = this.readInitialMode();
    this.modeSubject = new BehaviorSubject<ThemeMode>(initial);
    this.mode$ = this.modeSubject.asObservable();
    this.applyMode(initial);
  }

  get currentMode(): ThemeMode {
    return this.modeSubject.value;
  }

  toggleMode(): void {
    const next: ThemeMode = this.modeSubject.value === 'dark' ? 'light' : 'dark';
    this.setMode(next);
  }

  setMode(mode: ThemeMode): void {
    this.modeSubject.next(mode);
    this.applyMode(mode);
    if (this.isBrowser) {
      try {
        localStorage.setItem(STORAGE_KEY, mode);
      } catch {
        // Ignore storage errors in restricted browsing contexts
      }
    }
  }

  private readInitialMode(): ThemeMode {
    if (!this.isBrowser) {
      return 'dark';
    }
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === 'light' || saved === 'dark') {
        return saved;
      }
    } catch {
      // Ignore storage errors
    }
    const existing = document.documentElement.dataset['mode'];
    return existing === 'light' ? 'light' : 'dark';
  }

  private applyMode(mode: ThemeMode): void {
    if (this.isBrowser) {
      document.documentElement.dataset['mode'] = mode;
    }
  }
}
