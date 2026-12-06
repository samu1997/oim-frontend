import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { environment } from '../../../../environments/environments';
import { User } from '../../models/user.model';
import { UserService } from './user.service';

describe('UserService', () => {
  let service: UserService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(UserService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('updateProfile() sends only trimmed non-empty { name, department, profileImage }', () => {
    const dirtyPayload = {
      _id: 'user-1',
      email: 'evil@example.com',
      role: 'superAdmin',
      isActive: true,
      name: '  Alice  ',
      department: '   ',
      profileImage: ' https://example.com/a.png ',
    } as Partial<User> & Record<string, unknown>;

    service.updateProfile(dirtyPayload).subscribe();

    const req = httpMock.expectOne(`${environment.apiUrl}/user/profile`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({
      name: 'Alice',
      profileImage: 'https://example.com/a.png',
    });
    req.flush({});
  });

  it('updateProfile() errors without HTTP call when no allowlisted field is non-empty', () => {
    let errored = false;
    service.updateProfile({ name: '   ', department: '' }).subscribe({
      error: () => {
        errored = true;
      },
    });

    httpMock.expectNone(`${environment.apiUrl}/user/profile`);
    expect(errored).toBe(true);
  });

  it('updateUserRole() sends only { role }', () => {
    service.updateUserRole('user-1', 'admin').subscribe();

    const req = httpMock.expectOne(`${environment.apiUrl}/user/user-1/role`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ role: 'admin' });
    req.flush({});
  });
});
