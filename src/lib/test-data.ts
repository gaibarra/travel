import { User, Company, UserRole } from './types';

// Empty stubs to remove embedded mock/test data while preserving exports.
// Components and hooks import these symbols; keep them available but harmless.

export const TEST_COMPANIES: Company[] = [];
export const TEST_USERS: User[] = [];

export type TestCredentialEntry = {
  password: string;
  user?: User | null;
  description?: string;
};

export const TEST_CREDENTIALS: Record<string, TestCredentialEntry> = {};

export function getUserByEmail(_email: string): User | null {
  return null;
}

export function getCompanyById(_companyId: string): Company | null {
  return null;
}

export function validateCredentials(_email: string, _password: string): User | null {
  return null;
}

// Minimal role permissions: return a conservative default (USER) when requested.
export function getRolePermissions(_role?: UserRole) {
  return {
    canCreateExpenses: true,
    canViewOwnData: true,
    canUploadReceipts: true,
  };
}