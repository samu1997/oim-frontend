import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';

import { environment } from '../../../../environments/environments';
import { AuthService } from '../../services/auth/auth.service';
import { jwtInterceptor } from './jwt.interceptor';

function createJwt(payload: Record<string, unknown>): string {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = btoa(JSON.stringify(payload));
  return `${header}.${body}.signature`;
}

describe('jwtInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;
  let authServiceMock: {
    getToken: ReturnType<typeof vi.fn>;
    isTokenExpired: ReturnType<typeof vi.fn>;
    logout: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    authServiceMock = {
      getToken: vi.fn(),
      isTokenExpired: vi.fn().mockReturnValue(false),
      logout: vi.fn(),
    };

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([jwtInterceptor])),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: authServiceMock },
      ],
    });

    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    vi.restoreAllMocks();
  });

  it('attaches Authorization header to apiUrl requests when token is valid', () => {
    const token = createJwt({ exp: Math.floor(Date.now() / 1000) + 3600 });
    authServiceMock.getToken.mockReturnValue(token);

    http.get(`${environment.apiUrl}/inventory`).subscribe();

    const req = httpMock.expectOne(`${environment.apiUrl}/inventory`);
    expect(req.request.headers.get('Authorization')).toBe(`Bearer ${token}`);
    req.flush({});
  });

  it('does not attach Authorization header to non-apiUrl origins or /auth/login or /auth/activate', () => {
    const token = createJwt({ exp: Math.floor(Date.now() / 1000) + 3600 });
    authServiceMock.getToken.mockReturnValue(token);

    http.get('https://evil.example.com/collect').subscribe();
    const externalReq = httpMock.expectOne('https://evil.example.com/collect');
    expect(externalReq.request.headers.has('Authorization')).toBe(false);
    externalReq.flush({});

    http.post(`${environment.apiUrl}/auth/login`, {}).subscribe();
    const loginReq = httpMock.expectOne(`${environment.apiUrl}/auth/login`);
    expect(loginReq.request.headers.has('Authorization')).toBe(false);
    loginReq.flush({});

    http.post(`${environment.apiUrl}/auth/activate`, {}).subscribe();
    const activateReq = httpMock.expectOne(`${environment.apiUrl}/auth/activate`);
    expect(activateReq.request.headers.has('Authorization')).toBe(false);
    activateReq.flush({});
  });

  it('does not attach Authorization header to lookalike origin sharing apiUrl prefix', () => {
    const token = createJwt({ exp: Math.floor(Date.now() / 1000) + 3600 });
    authServiceMock.getToken.mockReturnValue(token);

    const lookalikeUrl = `${environment.apiUrl}.evil.com/collect`;
    http.get(lookalikeUrl).subscribe();

    const req = httpMock.expectOne(lookalikeUrl);
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush({});
  });

  it('does not attach Authorization header when token is expired', () => {
    const expiredToken = createJwt({ exp: Math.floor(Date.now() / 1000) - 60 });
    authServiceMock.getToken.mockReturnValue(expiredToken);
    authServiceMock.isTokenExpired.mockReturnValue(true);

    http.get(`${environment.apiUrl}/inventory`).subscribe();

    const req = httpMock.expectOne(`${environment.apiUrl}/inventory`);
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush({});
  });

  it('does not call logout() on 401 if localStorage token changed to a newer session while request was in flight', () => {
    const tokenA = createJwt({ sub: 'session-a', exp: Math.floor(Date.now() / 1000) + 3600 });
    const tokenB = createJwt({ sub: 'session-b', exp: Math.floor(Date.now() / 1000) + 3600 });
    authServiceMock.getToken.mockReturnValueOnce(tokenA).mockReturnValueOnce(tokenB);

    http.get(`${environment.apiUrl}/inventory`).subscribe({ error: () => {} });

    const req = httpMock.expectOne(`${environment.apiUrl}/inventory`);
    expect(req.request.headers.get('Authorization')).toBe(`Bearer ${tokenA}`);

    req.flush({ message: 'Unauthorized' }, { status: 401, statusText: 'Unauthorized' });

    expect(authServiceMock.logout).not.toHaveBeenCalled();
  });

  it('calls logout() on 401 when stored token still matches request token', () => {
    const token = createJwt({ sub: 'session-a', exp: Math.floor(Date.now() / 1000) + 3600 });
    authServiceMock.getToken.mockReturnValue(token);

    http.get(`${environment.apiUrl}/inventory`).subscribe({ error: () => {} });

    const req = httpMock.expectOne(`${environment.apiUrl}/inventory`);
    req.flush({ message: 'Unauthorized' }, { status: 401, statusText: 'Unauthorized' });

    expect(authServiceMock.logout).toHaveBeenCalledTimes(1);
  });
});
