-- Setup SQL for Travel app (Supabase / PostgreSQL)
-- Created to match src/lib/types.ts

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Users
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  role TEXT NOT NULL,
  company_id TEXT,
  avatar_url TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Companies
CREATE TABLE IF NOT EXISTS companies (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  rfc TEXT,
  address TEXT,
  is_verified BOOLEAN DEFAULT FALSE,
  admin_id TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Travel requests
CREATE TABLE IF NOT EXISTS travel_requests (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  destination TEXT,
  start_date DATE,
  end_date DATE,
  estimated_budget NUMERIC,
  status TEXT NOT NULL,
  requester_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  company_id TEXT REFERENCES companies(id) ON DELETE SET NULL,
  approvers TEXT[] DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Comments (for travel requests)
CREATE TABLE IF NOT EXISTS comments (
  id TEXT PRIMARY KEY,
  travel_request_id TEXT REFERENCES travel_requests(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  author_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  author_name TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Documents (generic)
CREATE TABLE IF NOT EXISTS documents (
  id TEXT PRIMARY KEY,
  travel_request_id TEXT REFERENCES travel_requests(id) ON DELETE CASCADE,
  filename TEXT,
  url TEXT,
  mime_type TEXT,
  size INTEGER,
  uploaded_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Expenses
CREATE TABLE IF NOT EXISTS expenses (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  amount NUMERIC,
  currency TEXT,
  category TEXT,
  expense_date DATE,
  status TEXT NOT NULL,
  travel_request_id TEXT REFERENCES travel_requests(id) ON DELETE SET NULL,
  user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  company_id TEXT REFERENCES companies(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Receipts (linked to expenses)
CREATE TABLE IF NOT EXISTS receipts (
  id TEXT PRIMARY KEY,
  expense_id TEXT REFERENCES expenses(id) ON DELETE CASCADE,
  filename TEXT,
  url TEXT,
  mime_type TEXT,
  size INTEGER,
  uploaded_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Fiscal validations
CREATE TABLE IF NOT EXISTS fiscal_validations (
  id TEXT PRIMARY KEY,
  expense_id TEXT REFERENCES expenses(id) ON DELETE CASCADE,
  uuid TEXT,
  rfc TEXT,
  total NUMERIC,
  is_valid BOOLEAN DEFAULT FALSE,
  errors TEXT[],
  validated_at TIMESTAMP WITH TIME ZONE
);

-- Notifications
CREATE TABLE IF NOT EXISTS notifications (
  id TEXT PRIMARY KEY,
  title TEXT,
  message TEXT,
  type TEXT,
  user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
  is_read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_tr_requests_company ON travel_requests(company_id);
CREATE INDEX IF NOT EXISTS idx_expenses_company ON expenses(company_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id);

-- Sample seed (optional) comments: remove or adapt as needed
-- INSERT INTO users (id, email, name, role, company_id) VALUES ('user-1','superadmin@sistema.com','Super Admin','SUPER_ADMIN',NULL);

-- --------------------------------------------------
-- Row Level Security (RLS) policies
-- --------------------------------------------------

-- Helper: allow super-admin check using users table
-- Note: this assumes a user row exists for the authenticated user

-- Users table policies
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
CREATE POLICY users_select_self_or_super ON users FOR SELECT USING (
  auth.uid() = id OR EXISTS(SELECT 1 FROM users u WHERE u.id = auth.uid() AND u.role = 'SUPER_ADMIN')
);
CREATE POLICY users_insert_self_or_super ON users FOR INSERT WITH CHECK (
  auth.uid() = id OR EXISTS(SELECT 1 FROM users u WHERE u.id = auth.uid() AND u.role = 'SUPER_ADMIN')
);
CREATE POLICY users_update_self_or_super ON users FOR UPDATE USING (
  auth.uid() = id OR EXISTS(SELECT 1 FROM users u WHERE u.id = auth.uid() AND u.role = 'SUPER_ADMIN')
) WITH CHECK (
  auth.uid() = id OR EXISTS(SELECT 1 FROM users u WHERE u.id = auth.uid() AND u.role = 'SUPER_ADMIN')
);
CREATE POLICY users_delete_super_only ON users FOR DELETE USING (
  EXISTS(SELECT 1 FROM users u WHERE u.id = auth.uid() AND u.role = 'SUPER_ADMIN')
);

-- Companies policies
ALTER TABLE companies ENABLE ROW LEVEL SECURITY;
CREATE POLICY companies_select_admin_or_super ON companies FOR SELECT USING (
  admin_id = auth.uid() OR EXISTS(SELECT 1 FROM users u WHERE u.id = auth.uid() AND u.role = 'SUPER_ADMIN')
);
CREATE POLICY companies_insert_admin_or_super ON companies FOR INSERT WITH CHECK (
  admin_id = auth.uid() OR EXISTS(SELECT 1 FROM users u WHERE u.id = auth.uid() AND u.role = 'SUPER_ADMIN')
);
CREATE POLICY companies_update_admin_or_super ON companies FOR UPDATE USING (
  admin_id = auth.uid() OR EXISTS(SELECT 1 FROM users u WHERE u.id = auth.uid() AND u.role = 'SUPER_ADMIN')
) WITH CHECK (
  admin_id = auth.uid() OR EXISTS(SELECT 1 FROM users u WHERE u.id = auth.uid() AND u.role = 'SUPER_ADMIN')
);
CREATE POLICY companies_delete_super_only ON companies FOR DELETE USING (
  EXISTS(SELECT 1 FROM users u WHERE u.id = auth.uid() AND u.role = 'SUPER_ADMIN')
);

-- Travel requests policies
ALTER TABLE travel_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY tr_select_owner_company_approver_or_super ON travel_requests FOR SELECT USING (
  requester_id = auth.uid()
  OR auth.uid() = ANY(approvers)
  OR company_id = (SELECT company_id FROM users WHERE id = auth.uid())
  OR EXISTS(SELECT 1 FROM users u WHERE u.id = auth.uid() AND u.role = 'SUPER_ADMIN')
);
CREATE POLICY tr_insert_requester_or_super ON travel_requests FOR INSERT WITH CHECK (
  requester_id = auth.uid() OR EXISTS(SELECT 1 FROM users u WHERE u.id = auth.uid() AND u.role = 'SUPER_ADMIN')
);
CREATE POLICY tr_update_owner_approver_or_super ON travel_requests FOR UPDATE USING (
  requester_id = auth.uid() OR auth.uid() = ANY(approvers) OR EXISTS(SELECT 1 FROM users u WHERE u.id = auth.uid() AND u.role = 'SUPER_ADMIN')
) WITH CHECK (
  requester_id = auth.uid() OR auth.uid() = ANY(approvers) OR EXISTS(SELECT 1 FROM users u WHERE u.id = auth.uid() AND u.role = 'SUPER_ADMIN')
);
CREATE POLICY tr_delete_super_only ON travel_requests FOR DELETE USING (
  EXISTS(SELECT 1 FROM users u WHERE u.id = auth.uid() AND u.role = 'SUPER_ADMIN')
);

-- Comments policies (tied to travel_requests)
ALTER TABLE comments ENABLE ROW LEVEL SECURITY;
CREATE POLICY comments_select_on_parent_or_author_or_super ON comments FOR SELECT USING (
  travel_request_id IN (SELECT id FROM travel_requests WHERE requester_id = auth.uid() OR auth.uid() = ANY(approvers) OR company_id = (SELECT company_id FROM users WHERE id = auth.uid()))
  OR author_id = auth.uid()
  OR EXISTS(SELECT 1 FROM users u WHERE u.id = auth.uid() AND u.role = 'SUPER_ADMIN')
);
CREATE POLICY comments_insert_author_or_super ON comments FOR INSERT WITH CHECK (
  author_id = auth.uid() OR EXISTS(SELECT 1 FROM users u WHERE u.id = auth.uid() AND u.role = 'SUPER_ADMIN')
);
CREATE POLICY comments_update_author_or_super ON comments FOR UPDATE USING (
  author_id = auth.uid() OR EXISTS(SELECT 1 FROM users u WHERE u.id = auth.uid() AND u.role = 'SUPER_ADMIN')
) WITH CHECK (
  author_id = auth.uid() OR EXISTS(SELECT 1 FROM users u WHERE u.id = auth.uid() AND u.role = 'SUPER_ADMIN')
);

-- Documents policies (documents linked to travel_requests)
ALTER TABLE documents ENABLE ROW LEVEL SECURITY;
CREATE POLICY documents_select_on_parent_or_super ON documents FOR SELECT USING (
  travel_request_id IN (SELECT id FROM travel_requests WHERE requester_id = auth.uid() OR auth.uid() = ANY(approvers) OR company_id = (SELECT company_id FROM users WHERE id = auth.uid()))
  OR EXISTS(SELECT 1 FROM users u WHERE u.id = auth.uid() AND u.role = 'SUPER_ADMIN')
);
CREATE POLICY documents_insert_owner_or_super ON documents FOR INSERT WITH CHECK (
  travel_request_id IN (SELECT id FROM travel_requests WHERE requester_id = auth.uid() OR auth.uid() = ANY(approvers) OR company_id = (SELECT company_id FROM users WHERE id = auth.uid()))
  OR EXISTS(SELECT 1 FROM users u WHERE u.id = auth.uid() AND u.role = 'SUPER_ADMIN')
);

-- Expenses policies
ALTER TABLE expenses ENABLE ROW LEVEL SECURITY;
CREATE POLICY expenses_select_owner_company_or_super ON expenses FOR SELECT USING (
  user_id = auth.uid()
  OR company_id = (SELECT company_id FROM users WHERE id = auth.uid())
  OR EXISTS(SELECT 1 FROM users u WHERE u.id = auth.uid() AND u.role = 'SUPER_ADMIN')
);
CREATE POLICY expenses_insert_user_or_super ON expenses FOR INSERT WITH CHECK (
  user_id = auth.uid() OR EXISTS(SELECT 1 FROM users u WHERE u.id = auth.uid() AND u.role = 'SUPER_ADMIN')
);
CREATE POLICY expenses_update_owner_or_super ON expenses FOR UPDATE USING (
  user_id = auth.uid() OR EXISTS(SELECT 1 FROM users u WHERE u.id = auth.uid() AND u.role = 'SUPER_ADMIN')
) WITH CHECK (
  user_id = auth.uid() OR EXISTS(SELECT 1 FROM users u WHERE u.id = auth.uid() AND u.role = 'SUPER_ADMIN')
);

-- Receipts policies (linked to expenses)
ALTER TABLE receipts ENABLE ROW LEVEL SECURITY;
CREATE POLICY receipts_select_on_expense_owner_or_super ON receipts FOR SELECT USING (
  expense_id IN (SELECT id FROM expenses WHERE user_id = auth.uid() OR company_id = (SELECT company_id FROM users WHERE id = auth.uid()))
  OR EXISTS(SELECT 1 FROM users u WHERE u.id = auth.uid() AND u.role = 'SUPER_ADMIN')
);
CREATE POLICY receipts_insert_on_expense_owner_or_super ON receipts FOR INSERT WITH CHECK (
  expense_id IN (SELECT id FROM expenses WHERE user_id = auth.uid() OR company_id = (SELECT company_id FROM users WHERE id = auth.uid()))
  OR EXISTS(SELECT 1 FROM users u WHERE u.id = auth.uid() AND u.role = 'SUPER_ADMIN')
);

-- Fiscal validations (admins or super)
ALTER TABLE fiscal_validations ENABLE ROW LEVEL SECURITY;
CREATE POLICY fiscal_validations_select_admin_or_super ON fiscal_validations FOR SELECT USING (
  EXISTS(SELECT 1 FROM users u WHERE u.id = auth.uid() AND (u.role = 'ACCOUNTANT' OR u.role = 'SUPER_ADMIN'))
);
CREATE POLICY fiscal_validations_insert_admin_or_super ON fiscal_validations FOR INSERT WITH CHECK (
  EXISTS(SELECT 1 FROM users u WHERE u.id = auth.uid() AND (u.role = 'ACCOUNTANT' OR u.role = 'SUPER_ADMIN'))
);

-- Notifications policies
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY notifications_select_owner_or_super ON notifications FOR SELECT USING (
  user_id = auth.uid() OR EXISTS(SELECT 1 FROM users u WHERE u.id = auth.uid() AND u.role = 'SUPER_ADMIN')
);
CREATE POLICY notifications_insert_owner_or_super ON notifications FOR INSERT WITH CHECK (
  user_id = auth.uid() OR EXISTS(SELECT 1 FROM users u WHERE u.id = auth.uid() AND u.role = 'SUPER_ADMIN')
);
CREATE POLICY notifications_update_owner_or_super ON notifications FOR UPDATE USING (
  user_id = auth.uid() OR EXISTS(SELECT 1 FROM users u WHERE u.id = auth.uid() AND u.role = 'SUPER_ADMIN')
) WITH CHECK (
  user_id = auth.uid() OR EXISTS(SELECT 1 FROM users u WHERE u.id = auth.uid() AND u.role = 'SUPER_ADMIN')
);

-- --------------------------------------------------
-- Additional indexes to improve common queries
-- --------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_expenses_user ON expenses(user_id);
CREATE INDEX IF NOT EXISTS idx_tr_requests_requester ON travel_requests(requester_id);
CREATE INDEX IF NOT EXISTS idx_comments_trid ON comments(travel_request_id);
CREATE INDEX IF NOT EXISTS idx_receipts_expense ON receipts(expense_id);
CREATE INDEX IF NOT EXISTS idx_fiscal_validations_expense ON fiscal_validations(expense_id);

