import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { FormBuilder, FormGroup } from '@angular/forms';

import { AuditCategory, AuditLogEntry } from '../../core/models/user.model';
import { GovernanceService } from '../../core/services/governance/governance.service';

@Component({
  selector: 'app-audit-log',
  standalone: false,
  templateUrl: './audit-log.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './audit-log.component.scss',
})
export class AuditLogComponent implements OnInit {
  entries: AuditLogEntry[] = [];
  isLoading = true;
  filterForm: FormGroup;
  readonly categories: AuditCategory[] = ['role', 'user', 'inventory', 'quota'];

  constructor(
    private governanceService: GovernanceService,
    private fb: FormBuilder,
  ) {
    this.filterForm = this.fb.group({
      category: [''],
      startDate: [''],
      endDate: [''],
    });
  }

  ngOnInit(): void {
    this.loadLogs();
  }

  loadLogs(): void {
    this.isLoading = true;
    const raw = this.filterForm.value;
    this.governanceService
      .getAuditLogs({
        category: raw.category || '',
        startDate: raw.startDate ? new Date(raw.startDate).toISOString() : undefined,
        endDate: raw.endDate ? new Date(raw.endDate).toISOString() : undefined,
        limit: 100,
      })
      .subscribe({
        next: logs => {
          this.entries = logs;
          this.isLoading = false;
        },
        error: () => {
          this.entries = [];
          this.isLoading = false;
        },
      });
  }

  resetFilters(): void {
    this.filterForm.reset({ category: '', startDate: '', endDate: '' });
    this.loadLogs();
  }
}
