import { TestBed } from '@angular/core/testing';
import { ThemeService } from './theme.service';

describe('ThemeService', () => {
  beforeEach(() => {
    localStorage.removeItem('oim-mode');
    delete document.documentElement.dataset['mode'];
    TestBed.configureTestingModule({});
  });

  afterEach(() => {
    localStorage.removeItem('oim-mode');
    delete document.documentElement.dataset['mode'];
  });

  it('defaults to Console Graphite (dark) mode when unset', () => {
    const service = TestBed.inject(ThemeService);
    expect(service.currentMode).toBe('dark');
    expect(document.documentElement.dataset['mode']).toBe('dark');
  });

  it('toggles between Graphite (dark) and Paper (light) and persists to localStorage', () => {
    const service = TestBed.inject(ThemeService);
    service.toggleMode();
    expect(service.currentMode).toBe('light');
    expect(document.documentElement.dataset['mode']).toBe('light');
    expect(localStorage.getItem('oim-mode')).toBe('light');

    service.toggleMode();
    expect(service.currentMode).toBe('dark');
    expect(document.documentElement.dataset['mode']).toBe('dark');
    expect(localStorage.getItem('oim-mode')).toBe('dark');
  });
});
