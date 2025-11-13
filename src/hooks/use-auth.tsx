import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { User } from '@/lib/types';
import { useKV } from '@github/spark/hooks';
import { validateCredentials, getUserByEmail } from '@/lib/test-data';

// Helper function to check if user object is complete and valid
function isValidUser(user: any): user is User {
  try {
    if (!user || typeof user !== 'object') {
      return false;
    }

    // Check required string fields
    const requiredStringFields = ['id', 'email', 'name', 'role', 'companyId', 'createdAt'];
    for (const field of requiredStringFields) {
      if (typeof user[field] !== 'string' || user[field].trim().length === 0) {
        return false;
      }
    }

    // Check boolean field
    if (typeof user.isActive !== 'boolean') {
      return false;
    }

    // Check optional fields
    if (user.avatarUrl !== undefined && typeof user.avatarUrl !== 'string') {
      return false;
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(user.email)) {
      return false;
    }

    // Validate role
    const validRoles = ['SUPER_ADMIN', 'COMPANY_ADMIN', 'ACCOUNTANT', 'MANAGER', 'EMPLOYEE', 'USER'];
    if (!validRoles.includes(user.role)) {
      return false;
    }

    return true;
  } catch (error) {
    console.error('Error validating user object:', error);
    return false;
  }
}

// Helper function to create a safe user object with validation
function createSafeUser(userData: any): User | null {
  if (!userData) {
    return null;
  }

  try {
    // Create user with safe defaults
    const safeUser: User = {
      id: (userData.id || '').toString().trim(),
      email: (userData.email || '').toString().trim().toLowerCase(),
      name: (userData.name || userData.email?.split('@')[0] || 'Usuario sin nombre').toString().trim(),
      role: (userData.role || 'USER').toString().trim(),
      companyId: (userData.companyId || '').toString().trim(),
      avatarUrl: userData.avatarUrl ? userData.avatarUrl.toString().trim() : undefined,
      isActive: userData.isActive !== undefined ? Boolean(userData.isActive) : true,
      createdAt: (userData.createdAt || new Date().toISOString()).toString().trim(),
    };

    // Validate the created user
    if (isValidUser(safeUser)) {
      return safeUser;
    } else {
      console.error('Failed to create valid user from data:', userData);
      return null;
    }
  } catch (error) {
    console.error('Error creating safe user:', error);
    return null;
  }
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, name: string, companyName?: string) => Promise<void>;
  logout: () => void;
  updateUser: (updates: Partial<User>) => void;
  clearAuthErrors: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useKV<User | null>('current-user', null);
  const [isLoading, setIsLoading] = useState(true);
  const [initializationError, setInitializationError] = useState<string | null>(null);

  useEffect(() => {
    const initializeAuth = async () => {
      try {
        // Small delay to prevent React hydration issues
        await new Promise(resolve => setTimeout(resolve, 100));
        
        // Check if stored user data is valid
        if (user !== null) {
          const validUser = createSafeUser(user);
          if (!validUser) {
            console.warn('Invalid user data detected, clearing storage:', user);
            setUser(null);
          } else if (JSON.stringify(validUser) !== JSON.stringify(user)) {
            console.info('User data normalized:', validUser);
            setUser(validUser);
          }
        }
        
        setIsLoading(false);
        setInitializationError(null);
      } catch (error) {
        console.error('Auth initialization error:', error);
        setInitializationError(error instanceof Error ? error.message : 'Unknown error');
        setUser(null);
        setIsLoading(false);
      }
    };

    initializeAuth();
  }, []); // Remove user dependency to prevent infinite loops

  // Clear auth errors
  const clearAuthErrors = () => {
    setInitializationError(null);
  };

  // If initialization failed, show error state with recovery option
  if (initializationError) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="text-center space-y-4">
          <h2 className="text-lg font-semibold text-destructive mb-2">Authentication Error</h2>
          <p className="text-muted-foreground mb-4">{initializationError}</p>
          <div className="space-x-2">
            <button 
              onClick={clearAuthErrors} 
              className="px-4 py-2 bg-secondary text-secondary-foreground rounded"
            >
              Try Again
            </button>
            <button 
              onClick={() => {
                setUser(null);
                clearAuthErrors();
                window.location.reload();
              }} 
              className="px-4 py-2 bg-primary text-primary-foreground rounded"
            >
              Reset & Reload
            </button>
          </div>
        </div>
      </div>
    );
  }

  const login = async (email: string, password: string) => {
    setIsLoading(true);
    try {
      // Simulate API delay
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Validate credentials against test data
      const validatedUser = validateCredentials(email.trim().toLowerCase(), password);
      
      if (!validatedUser) {
        throw new Error('Credenciales inválidas');
      }

      console.log('Login attempt with user:', validatedUser);

      // Create safe user object
      const safeUser = createSafeUser(validatedUser);
      if (!safeUser) {
        console.error('Invalid user object from validation:', validatedUser);
        throw new Error('Error en la validación del usuario');
      }
      
      setUser(safeUser);
    } catch (error) {
      console.error('Login error:', error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (email: string, password: string, name: string, companyName?: string) => {
    setIsLoading(true);
    try {
      // Simulate API delay
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Check if user already exists
      const existingUser = getUserByEmail(email.trim().toLowerCase());
      if (existingUser) {
        throw new Error('El usuario ya existe');
      }
      
      // For demo purposes, create a new user with EMPLOYEE role
      const newUserData = {
        id: `user-${Date.now()}`,
        email: email.trim().toLowerCase(),
        name: name.trim(),
        role: companyName ? 'COMPANY_ADMIN' : 'EMPLOYEE',
        companyId: 'company-1', // Default to first company for demo
        isActive: true,
        createdAt: new Date().toISOString(),
      };
      
      const safeUser = createSafeUser(newUserData);
      if (!safeUser) {
        throw new Error('Error al crear el usuario');
      }
      
      setUser(safeUser);
    } catch (error) {
      console.error('Register error:', error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    try {
      setUser(null);
    } catch (error) {
      console.error('Logout error:', error);
      // Force clear even if error occurs
      setUser(null);
    }
  };

  const updateUser = (updates: Partial<User>) => {
    try {
      if (!user) {
        console.warn('Attempted to update user when no user is logged in');
        return;
      }

      const updatedUserData = { ...user, ...updates };
      const safeUser = createSafeUser(updatedUserData);
      
      if (safeUser) {
        setUser(safeUser);
      } else {
        console.error('Updated user would be invalid:', updatedUserData);
      }
    } catch (error) {
      console.error('Update user error:', error);
    }
  };

  // Ensure we always return a valid user or null
  const safeUser = user && isValidUser(user) ? user : null;

  return (
    <AuthContext.Provider value={{ 
      user: safeUser, 
      isLoading, 
      login, 
      register, 
      logout, 
      updateUser,
      clearAuthErrors
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}