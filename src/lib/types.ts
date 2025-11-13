export type UserRole = 'SUPER_ADMIN' | 'COMPANY_ADMIN' | 'ACCOUNTANT' | 'MANAGER' | 'EMPLOYEE' | 'USER';

export type ExpenseStatus = 'DRAFT' | 'PENDING' | 'APPROVED' | 'REJECTED' | 'REIMBURSED';

export type TravelRequestStatus = 'DRAFT' | 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  companyId: string;
  avatarUrl?: string;
  isActive: boolean;
  createdAt: string;
}

export interface Company {
  id: string;
  name: string;
  rfc: string;
  address: string;
  isVerified: boolean;
  adminId: string;
  createdAt: string;
}

export interface TravelRequest {
  id: string;
  title: string;
  description: string;
  destination: string;
  startDate: string;
  endDate: string;
  estimatedBudget: number;
  status: TravelRequestStatus;
  requesterId: string;
  companyId: string;
  approvers: string[];
  comments: Comment[];
  documents: Document[];
  createdAt: string;
}

export interface Expense {
  id: string;
  title: string;
  description: string;
  amount: number;
  currency: string;
  category: string;
  expenseDate: string;
  status: ExpenseStatus;
  travelRequestId?: string;
  userId: string;
  companyId: string;
  receipts: Receipt[];
  fiscalValidation?: FiscalValidation;
  createdAt: string;
}

export interface Receipt {
  id: string;
  filename: string;
  url: string;
  mimeType: string;
  size: number;
  uploadedAt: string;
}

export interface FiscalValidation {
  uuid: string;
  rfc: string;
  total: number;
  isValid: boolean;
  errors: string[];
  validatedAt: string;
}

export interface Comment {
  id: string;
  content: string;
  authorId: string;
  authorName: string;
  createdAt: string;
}

export interface Document {
  id: string;
  filename: string;
  url: string;
  mimeType: string;
  size: number;
  uploadedAt: string;
}

export interface Notification {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
  userId: string;
  isRead: boolean;
  createdAt: string;
}