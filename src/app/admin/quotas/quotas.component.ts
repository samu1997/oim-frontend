import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';

import { DepartmentQuota } from '../../core/models/user.model';
import { GovernanceService } from '../../core/services/governance/governance.service';

@Component({
  selector: 'app-quotas',
  standalone: false,
  templateUrl: './quotas.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './quotas.component.scss',
})
export class QuotasComponent implements OnInit {
  quotas: DepartmentQuota[] = [];
  isLoading = true;
  isSaving = false;
  quotaForm: FormGroup;

  constructor(
    private governanceService: GovernanceService,
    private fb: FormBuilder,
  ) {
    this.quotaForm = this.fb.group({
      department: ['', [Validators.required, Validators.maxLength(80)]],
      monthlyItemLimit: [50, [Validators.required, Validators.min(0)]],
    });
  }

  ngOnInit(): void {
    this.loadQuotas();
  }

  loadQuotas(): void {
    this.isLoading = true;
    this.governanceService.getQuotas().subscribe({
      next: list => {
        this.quotas = list;
        this.isLoading = false;
      },
      error: () => {
        this.quotas = [];
        this.isLoading = false;
      },
    });
  }

  editQuota(quota: DepartmentQuota): void {
    this.quotaForm.patchValue({
      department: quota.department,
      monthlyItemLimit: quota.monthlyItemLimit,
    });
  }

  saveQuota(): void {
    if (this.quotaForm.invalid) {
      return;
    }
    this.isSaving = true;
    const { department, monthlyItemLimit } = this.quotaForm.value;
    this.governanceService.updateQuota(department, Number(monthlyItemLimit)).subscribe({
      next: updated => {
        const idx = this.quotas.findIndex(q => q.department === updated.department);
        if (idx >= 0) {
          this.quotas[idx] = { ...this.quotas[idx], ...updated };
        } else {
          this.quotas = [updated, ...this.quotas];
        }
        this.isSaving = false;
      },
      error: () => {
        this.isSaving = false;
      },
    });
  }

  usagePercent(quota: DepartmentQuota): number {
    if (!quota.monthlyItemLimit || quota.monthlyItemLimit <= 0) {
      return 0;
    }
    return Math.min(100, Math.round(((quota.usedThisMonth ?? 0) / quota.monthlyItemLimit) * 100));
  }
}
