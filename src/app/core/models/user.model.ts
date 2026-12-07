export type UserRole = 'employee' | 'manager' | 'warehouse' | 'admin' | 'superAdmin';

export interface User {
  _id: string;
  id?: string;
  name: string;
  email: string;
  role: UserRole;
  department?: string;
  profileImage?: string;
  isActive?: boolean;
  invitedAt?: Date;
  deactivatedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface InviteUserPayload {
  name: string;
  email: string;
  role: UserRole;
  department: string;
}

export interface BulkRoleUpdateResult {
  updated: User[];
  skipped: Array<{ id: string; reason: string }>;
}

export interface DepartmentQuota {
  _id?: string;
  department: string;
  monthlyItemLimit: number;
  usedThisMonth?: number;
  updatedBy?: string;
  updatedAt?: Date;
}

export type AuditCategory = 'role' | 'user' | 'inventory' | 'quota';

export interface AuditLogEntry {
  _id: string;
  category: AuditCategory;
  action: string;
  actorId: string;
  actorName: string;
  targetType: string;
  targetId: string;
  targetLabel: string;
  metadata?: Record<string, unknown>;
  createdAt: Date;
}
