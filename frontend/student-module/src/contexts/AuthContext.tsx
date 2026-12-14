import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Student, AuthResponse } from '../types';
import socketService from '../services/socket';
import { authService } from '../services/api';

interface AuthContextType {
  student: Student | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (response: AuthResponse) => void;
  logout: () => Promise<void>;
  updateStudent: (studentData: Partial<Student>) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [student, setStudent] = useState<Student | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    localStorage.removeItem('student_token');
    localStorage.removeItem('student_data');
    authService.getProfile()
      .then((profile) => { if (active) setStudent(profile); })
      .catch(() => {})
      .finally(() => { if (active) setIsLoading(false); });
    return () => { active = false; };
  }, []);

  const studentId = student?._id;
  useEffect(() => {
    if (!studentId) return;
    socketService.connect();
    return () => socketService.disconnect();
  }, [studentId]);

  const login = (response: AuthResponse) => setStudent(response.student);

  const logout = async () => {
    await authService.logout();
    setStudent(null);
  };

  const updateStudent = (studentData: Partial<Student>) => {
    setStudent((current) => current && { ...current, ...studentData });
  };

  const value: AuthContextType = {
    student,
    isAuthenticated: !!student,
    isLoading,
    login,
    logout,
    updateStudent,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
