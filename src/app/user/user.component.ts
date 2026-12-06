import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';

import { UserService } from '../core/services/user/user.service';
import { AuthService } from '../core/services/auth/auth.service';
import { User } from '../core/models/user.model';

import { MatSnackBar } from '@angular/material/snack-bar';

@Component({
  selector: 'app-user',
  standalone: false,
  templateUrl: './user.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './user.component.scss',
})
export class UserComponent implements OnInit {
  profileForm: FormGroup;
  currentUser: User | null = null;
  isLoading = true;
  isUpdating = false;
  isEditing = false;
  selectedAvatar: string | null = null;

  // Profile avatars for selection
  profileAvatars = [
    'https://images.unsplash.com/photo-1438761681033-6461ffad8d80',
    'https://images.unsplash.com/photo-1544724107-6d5c4caaff30',
    'https://images.unsplash.com/photo-1544725176-7c40e5a71c5e',
    'https://images.unsplash.com/photo-1568602471122-7832951cc4c5',
  ];

  constructor(
    private userService: UserService,
    private authService: AuthService,
    private formBuilder: FormBuilder,
    private snackBar: MatSnackBar,
  ) {
    this.profileForm = this.formBuilder.group({
      name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(50)]],
      email: [{ value: '', disabled: true }],
      department: ['', [Validators.maxLength(100)]],
      profileImage: ['', [Validators.maxLength(500)]],
    });
  }

  ngOnInit(): void {
    this.loadUserProfile();
  }

  loadUserProfile(): void {
    this.isLoading = true;
    this.userService.getCurrentUser().subscribe({
      next: user => {
        this.currentUser = user;
        this.selectedAvatar = user.profileImage || null;

        this.profileForm.patchValue({
          name: user.name,
          email: user.email,
          department: user.department || '',
          profileImage: user.profileImage || '',
        });

        this.isLoading = false;
      },
      error: error => {
        console.error('Error loading user profile:', error);
        this.snackBar.open('Failed to load profile', 'Close', { duration: 3000 });
        this.isLoading = false;
      },
    });
  }

  toggleEditMode(): void {
    this.isEditing = !this.isEditing;

    // Reset form when canceling edit
    if (!this.isEditing && this.currentUser) {
      this.profileForm.patchValue({
        name: this.currentUser.name,
        department: this.currentUser.department || '',
        profileImage: this.currentUser.profileImage || '',
      });
      this.selectedAvatar = this.currentUser.profileImage || null;
    }
  }

  selectAvatar(avatar: string): void {
    this.selectedAvatar = avatar;
    this.profileForm.patchValue({
      profileImage: avatar,
    });
  }

  updateProfile(): void {
    if (this.profileForm.invalid) {
      return;
    }

    const formValues = this.profileForm.getRawValue();
    const payload: Partial<Pick<User, 'name' | 'department' | 'profileImage'>> = {};
    if (typeof formValues.name === 'string' && formValues.name.trim().length > 0) {
      payload.name = formValues.name.trim();
    }
    if (typeof formValues.department === 'string' && formValues.department.trim().length > 0) {
      payload.department = formValues.department.trim();
    }
    if (typeof this.selectedAvatar === 'string' && this.selectedAvatar.trim().length > 0) {
      payload.profileImage = this.selectedAvatar.trim();
    }

    if (Object.keys(payload).length === 0) {
      return;
    }

    this.isUpdating = true;

    this.userService.updateProfile(payload).subscribe({
      next: updatedUser => {
        this.currentUser = updatedUser;
        this.isUpdating = false;
        this.isEditing = false;

        // Update the auth service with the new user information
        this.authService.checkAuthStatus();

        this.snackBar.open('Profile updated successfully', 'Close', { duration: 3000 });
      },
      error: error => {
        console.error('Error updating profile:', error);
        this.isUpdating = false;
        this.snackBar.open('Failed to update profile', 'Close', { duration: 3000 });
      },
    });
  }
}
