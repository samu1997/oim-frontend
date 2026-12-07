import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

import { InventoryItem } from '../../models/inventory.model';
import { environment } from '../../../../environments/environments';

export type ReportPreset = 'dept_usage' | 'top_items' | 'slow_moving' | 'needs_reorder';

export interface MonthlyTrendPoint {
  month: string;
  orders: number;
  items: number;
}

export interface CategoryBreakdownPoint {
  category: string;
  totalItems: number;
  lowCount: number;
  outCount: number;
}

export interface DepartmentConsumptionPoint {
  department: string;
  totalItems: number;
  quotaLimit: number;
}

export interface DashboardAnalytics {
  // Employee
  pendingCount?: number;
  deliveredCount?: number;
  avgApprovalHours?: number;
  topItems?: Array<{ name: string; totalQty: number }>;
  departmentQuota?: { department: string; used: number; limit: number };
  // Manager
  deptPendingCount?: number;
  deptOrdersThisMonth?: number;
  deptMonthlyTrend?: MonthlyTrendPoint[];
  deptTopItems?: Array<{ name: string; totalQty: number }>;
  // Warehouse
  outOfStockCount?: number;
  lowStockCount?: number;
  approvedAwaitingDeliveryCount?: number;
  recentAdjustmentsCount?: number;
  lowStockItems?: InventoryItem[];
  // Admin / SuperAdmin
  orderStatusCounts?: Record<string, number>;
  stockoutRiskCount?: number;
  pendingBacklogCount?: number;
  categoryBreakdown?: CategoryBreakdownPoint[];
  monthlyOrderTrend?: MonthlyTrendPoint[];
  departmentConsumption?: DepartmentConsumptionPoint[];
}

export interface ReportFilter {
  preset: ReportPreset;
  startDate?: string;
  endDate?: string;
  department?: string;
}

export interface UsageReportResponse {
  preset: ReportPreset;
  generatedAt: string;
  columns: string[];
  rows: Array<Record<string, unknown>>;
}

@Injectable({
  providedIn: 'root',
})
export class AnalyticsService {
  private readonly analyticsUrl = `${environment.apiUrl}/analytics`;
  private readonly reportsUrl = `${environment.apiUrl}/reports`;

  constructor(private http: HttpClient) {}

  getDashboardAnalytics(): Observable<DashboardAnalytics> {
    return this.http.get<DashboardAnalytics>(`${this.analyticsUrl}/dashboard`);
  }

  getUsageReport(filter: ReportFilter): Observable<UsageReportResponse> {
    let params = new HttpParams().set('preset', filter.preset);
    if (filter.startDate) {
      params = params.set('startDate', filter.startDate);
    }
    if (filter.endDate) {
      params = params.set('endDate', filter.endDate);
    }
    if (filter.department?.trim()) {
      params = params.set('department', filter.department.trim().slice(0, 80));
    }
    return this.http.get<UsageReportResponse>(`${this.reportsUrl}/usage`, { params });
  }
}
