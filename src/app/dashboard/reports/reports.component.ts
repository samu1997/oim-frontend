import { isPlatformBrowser } from '@angular/common';
import { Component, Inject, OnInit, PLATFORM_ID, ChangeDetectionStrategy } from '@angular/core';
import { FormBuilder, FormGroup } from '@angular/forms';

import {
  AnalyticsService,
  ReportPreset,
  UsageReportResponse,
} from '../../core/services/analytics/analytics.service';
import { AuthService } from '../../core/services/auth/auth.service';
import { downloadCsvFile } from '../../core/utils/export.utils';

@Component({
  selector: 'app-reports',
  standalone: false,
  templateUrl: './reports.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './reports.component.scss',
})
export class ReportsComponent implements OnInit {
  filterForm: FormGroup;
  report: UsageReportResponse | null = null;
  isLoading = false;
  isWarehouse = false;
  isManager = false;

  readonly presets: Array<{ value: ReportPreset; label: string; description: string }> = [
    {
      value: 'dept_usage',
      label: 'Monthly Department Usage',
      description: 'Item consumption and order volume grouped by department.',
    },
    {
      value: 'top_items',
      label: 'Top Consumed Items',
      description: 'Most frequently requested supplies across the selected period.',
    },
    {
      value: 'slow_moving',
      label: 'Slow-Moving / Dead Stock',
      description: 'Inventory items with minimal or zero request activity.',
    },
    {
      value: 'needs_reorder',
      label: 'Needs Reorder',
      description: 'Items at or below their low-stock threshold or out of stock.',
    },
  ];

  constructor(
    private analyticsService: AnalyticsService,
    private authService: AuthService,
    private fb: FormBuilder,
    @Inject(PLATFORM_ID) private readonly platformId: object,
  ) {
    this.isWarehouse = this.authService.isWarehouse();
    this.isManager = this.authService.isManager();
    const defaultPreset: ReportPreset = this.isWarehouse ? 'needs_reorder' : 'dept_usage';
    this.filterForm = this.fb.group({
      preset: [defaultPreset],
      startDate: [''],
      endDate: [''],
      department: [this.isManager ? (this.authService.currentUser?.department ?? '') : ''],
    });
  }

  ngOnInit(): void {
    this.runReport();
  }

  runReport(): void {
    this.isLoading = true;
    const raw = this.filterForm.value;
    this.analyticsService
      .getUsageReport({
        preset: raw.preset,
        startDate: raw.startDate ? new Date(raw.startDate).toISOString() : undefined,
        endDate: raw.endDate ? new Date(raw.endDate).toISOString() : undefined,
        department: raw.department || undefined,
      })
      .subscribe({
        next: res => {
          this.report = res;
          this.isLoading = false;
        },
        error: () => {
          this.report = null;
          this.isLoading = false;
        },
      });
  }

  printReport(): void {
    if (isPlatformBrowser(this.platformId)) {
      window.print();
    }
  }

  exportCsv(): void {
    if (!this.report || !isPlatformBrowser(this.platformId)) {
      return;
    }
    const cols = this.report.columns;
    const rows = this.report.rows.map(row => cols.map(col => row[col] ?? ''));
    const dateTag = new Date().toISOString().slice(0, 10);
    downloadCsvFile(`report-${this.report.preset}-${dateTag}.csv`, cols, rows);
  }
}
