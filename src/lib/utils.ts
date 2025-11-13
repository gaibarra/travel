import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import { User } from "./types"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// Utility function to safely access user properties
export function safeUser(user: User | null | undefined): User | null {
  if (!user) return null;
  
  // Ensure all required properties exist and are of correct type
  if (!user.id || typeof user.id !== 'string' ||
      !user.name || typeof user.name !== 'string' ||
      !user.email || typeof user.email !== 'string' ||
      !user.role || typeof user.role !== 'string' ||
      !user.companyId || typeof user.companyId !== 'string' ||
      typeof user.isActive !== 'boolean' ||
      !user.createdAt || typeof user.createdAt !== 'string' ||
      user.id.length === 0 ||
      user.name.length === 0 ||
      user.email.length === 0 ||
      user.role.length === 0 ||
      user.companyId.length === 0) {
    return null;
  }
  
  return user;
}

// Get user initials safely
export function getUserInitials(user: User | null | undefined): string {
  const validUser = safeUser(user);
  if (!validUser || !validUser.name) return 'U';
  
  try {
    return validUser.name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase();
  } catch {
    return 'U';
  }
}
