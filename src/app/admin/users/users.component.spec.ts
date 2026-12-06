import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';

import { User } from '../../core/models/user.model';
import { AuthService } from '../../core/services/auth/auth.service';
import { UserService } from '../../core/services/user/user.service';
import { MaterialModule } from '../../material.module';
import { UsersComponent } from './users.component';

function makeUser(role: User['role'], id = 'u-1'): User {
  return {
    _id: id,
    name: `User ${id}`,
    email: `${id}@example.com`,
    role,
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
  };
}

describe('UsersComponent', () => {
  let component: UsersComponent;
  let fixture: ComponentFixture<UsersComponent>;
  let authService: AuthService;
  let userService: UserService;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MaterialModule, ReactiveFormsModule],
      declarations: [UsersComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    authService = TestBed.inject(AuthService);
    userService = TestBed.inject(UserService);
    fixture = TestBed.createComponent(UsersComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('blocks admin from editing superAdmin role, but allows superAdmin', () => {
    const superAdminTarget = makeUser('superAdmin', 'sa-1');
    const employeeTarget = makeUser('employee', 'emp-1');

    vi.spyOn(authService, 'currentUser', 'get').mockReturnValue(makeUser('admin', 'admin-1'));
    expect(component.canEditUserRole(superAdminTarget)).toBe(false);
    expect(component.canEditUserRole(employeeTarget)).toBe(true);

    const updateSpy = vi.spyOn(userService, 'updateUserRole').mockReturnValue(of(superAdminTarget));
    component.selectedUser = superAdminTarget;
    component.updateRoleForm.patchValue({ role: 'admin' });
    component.updateRole();
    expect(updateSpy).not.toHaveBeenCalled();

    vi.spyOn(authService, 'currentUser', 'get').mockReturnValue(makeUser('superAdmin', 'sa-0'));
    expect(component.canEditUserRole(superAdminTarget)).toBe(true);
  });
});
