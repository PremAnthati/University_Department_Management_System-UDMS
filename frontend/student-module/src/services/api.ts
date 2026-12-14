import axios from 'axios';
import type {
  AuthResponse,
  LoginCredentials,
  RegistrationData,
  Student,
  DashboardData,
  Course,
  Notification,
  Grade,
  AttendanceRecord,
  AttendanceSummary,
  Fee,
  Result
} from '../types';

const API_BASE_URL = process.env.REACT_APP_API_URL || '/api/student';

// Create Axios instance
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && !['/auth/login', '/auth/profile', '/auth/logout'].includes(error.config?.url)) {
      window.location.href = `${process.env.PUBLIC_URL || '/student'}/login`;
    }
    return Promise.reject(error);
  }
);

/* ----------------------- AUTH SERVICE ----------------------- */
export const authService = {
  login: async (credentials: LoginCredentials): Promise<AuthResponse> => {
    const response = await api.post<AuthResponse>('/auth/login', credentials);
    return response.data;
  },

  register: async (data: RegistrationData): Promise<{ message: string; student: Student }> => {
    const response = await api.post<{ message: string; student: Student }>('/auth/register', data);
    return response.data;
  },

  logout: async (): Promise<void> => {
    await api.post('/auth/logout');
  },

  getProfile: async (): Promise<Student> => {
    const response = await api.get<Student>('/auth/profile');
    return response.data;
  },

  updateProfile: async (data: Partial<Student>): Promise<Student> => {
    const response = await api.put<Student>('/student/profile', data);
    return response.data;
  },

  changePassword: async (data: { currentPassword: string; newPassword: string }): Promise<{ message: string }> => {
    const response = await api.put<{ message: string }>('/auth/change-password', data);
    return response.data;
  },
};

/* ----------------------- DASHBOARD SERVICE ----------------------- */
export const dashboardService = {
  getDashboard: async (): Promise<DashboardData> => {
    const response = await api.get<DashboardData>('/student/dashboard');
    return response.data;
  },

  getCourses: async (): Promise<Course[]> => {
    const response = await api.get<Course[]>('/student/courses');
    return response.data;
  },

  getGrades: async (): Promise<Grade[]> => {
    const response = await api.get<Grade[]>('/student/results');
    return response.data;
  },

  getNotifications: async (): Promise<Notification[]> => {
    const response = await api.get<Notification[]>('/student/notifications');
    return response.data;
  },

  getAttendance: async (): Promise<{ attendance: AttendanceRecord[]; summary: AttendanceSummary }> => {
    const response = await api.get<AttendanceRecord[] | { attendance: AttendanceRecord[]; summary: AttendanceSummary }>('/student/attendance');
    if (response.data && !Array.isArray(response.data) && 'attendance' in response.data) {
      return response.data;
    }
    const records = Array.isArray(response.data) ? response.data : [];
    const presentCount = records.filter(a => a.status === 'present').length;
    const absentCount = records.filter(a => a.status === 'absent').length;
    const lateCount = records.filter(a => a.status === 'late').length;
    const excusedCount = records.filter(a => a.status === 'excused').length;
    const totalClasses = records.length;

    return {
      attendance: records,
      summary: {
        totalClasses,
        present: presentCount,
        absent: absentCount,
        late: lateCount,
        excused: excusedCount,
        attendancePercentage: totalClasses > 0 ? (presentCount / totalClasses) * 100 : 0
      }
    };
  },

  getFees: async (): Promise<Fee[]> => {
    const response = await api.get<Fee[]>('/student/fees');
    return response.data;
  },

  getResults: async (): Promise<Result[]> => {
    const response = await api.get<Result[]>('/student/results');
    return response.data;
  },
};

/* ----------------------- REGISTRATION SERVICE ----------------------- */
export const registrationService = {
  getDepartments: async (): Promise<string[]> => {
    const response = await api.get<string[]>('/registration/departments');
    return response.data;
  },

  getCoursesByDepartment: async (department: string): Promise<Course[]> => {
    const response = await api.get<Course[]>(`/registration/courses/${encodeURIComponent(department)}`);
    return response.data;
  },

  getCourseDetails: async (courseId: string): Promise<Course> => {
    const response = await api.get<Course>(`/registration/course/${courseId}`);
    return response.data;
  },
};

export default api;
