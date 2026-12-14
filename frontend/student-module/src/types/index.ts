export interface Student {
  _id: string;
  name: string;
  full_name?: string;
  email: string;
  studentId: string;
  department: string;
  year: number;
  semester: string;
  dateOfBirth?: string;
  phone?: string;
  address?: {
    street?: string;
    city?: string;
    state?: string;
    zipCode?: string;
    country?: string;
  };
  emergencyContact?: {
    name?: string;
    relationship?: string;
    phone?: string;
  };
  academicInfo?: {
    gpa?: number;
    totalCredits?: number;
    major?: string;
    minor?: string;
  };
  enrolledCourses: string[];
  completedCourses: any[];
  documents: any[];
  status: 'pending' | 'approved' | 'rejected' | 'graduated' | 'withdrawn';
  registrationDate: string;
  role: string;
  lastLogin?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AuthResponse {
  student: Student;
  role: string;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegistrationData {
  name: string;
  email: string;
  studentId: string;
  department: string;
  year: number;
  semester: string;
  dateOfBirth?: string;
  phone?: string;
  address?: {
    street?: string;
    city?: string;
    state?: string;
    zipCode?: string;
    country?: string;
  };
  emergencyContact?: {
    name?: string;
    relationship?: string;
    phone?: string;
  };
  password: string;
}

export interface DashboardData {
  // Personal Information
  personalInfo: {
    name: string;
    email: string;
    studentId: string;
    dateOfBirth?: string;
    phone?: string;
    address?: {
      street?: string;
      city?: string;
      state?: string;
      zipCode?: string;
      country?: string;
    };
    emergencyContact?: {
      name?: string;
      relationship?: string;
      phone?: string;
    };
  };
  // Academic Information
  academicInfo: {
    department: string;
    year: number;
    semester: string;
    major?: string;
    minor?: string;
    gpa: number;
    totalCredits: number;
  };
  // Enrollment Status
  enrollmentStatus: {
    status: 'pending' | 'approved' | 'rejected' | 'graduated' | 'withdrawn';
    registrationDate: string;
    isActive: boolean;
    lastLogin?: string;
  };
  // Course Registrations
  courseRegistrations: {
    enrolledCourses: {
      _id: string;
      name: string;
      code: string;
      credits: number;
      year: number;
      semester: string;
      department: string;
    }[];
    completedCourses: {
      course: string;
      grade: string;
      gradePoints: number;
      semester: string;
      year: number;
    }[];
  };
  // Grades
  grades: {
    _id: string;
    course: {
      name: string;
      code: string;
    };
    faculty: string;
    assessmentType: string;
    assessmentName: string;
    score: number;
    maxScore: number;
    grade: string;
    gradePoints: number;
    gradedDate: string;
  }[];
  // Attendance
  attendance: {
    totalClasses: number;
    present: number;
    absent: number;
    late: number;
    excused: number;
    attendancePercentage: number;
  };
  // Fees
  fees: {
    semester: string;
    year: number;
    tuitionFee: number;
    labFee: number;
    libraryFee: number;
    otherFees: number;
    totalAmount: number;
    pendingAmount: number;
  } | null;
  // Account Settings
  accountSettings: {
    role: string;
    isActive: boolean;
    createdAt: string;
    updatedAt: string;
  };
  // Documents
  documents: {
    type: string;
    filename: string;
    url: string;
    uploadedAt: string;
  }[];
  // Stats for quick display
  stats: {
    enrolledCourses: number;
    completedCourses: number;
    notifications: number;
  };
  notifications: Notification[];
}

export interface Notification {
  id: string;
  title: string;
  message: string;
  date: string;
  read: boolean;
}

export interface Course {
  _id: string;
  courseCode: string;
  courseName: string;
  department: string;
  credits: number;
  faculty?: {
    _id: string;
    name: string;
    email: string;
  };
  maxStudents: number;
  enrolledStudents: string[];
  semester: string;
  year: number;
  status: string;
}

export interface Grade {
  course: {
    courseCode: string;
    courseName: string;
    credits: number;
  };
  assessmentType: string;
  assessmentName: string;
  score: number;
  maxScore: number;
  grade: string;
  gradePoints: number;
  gradedDate: string;
}

export interface AttendanceRecord {
  _id: string;
  course: {
    courseCode: string;
    courseName: string;
  };
  date: string;
  status: 'present' | 'absent' | 'late' | 'excused';
  classType: string;
  faculty: {
    name: string;
  };
}

export interface AttendanceSummary {
  totalClasses: number;
  present: number;
  absent: number;
  late: number;
  excused: number;
  attendancePercentage: number;
}

export interface Fee {
  _id: string;
  semester: string;
  year: number;
  tuition_fee: number;
  lab_fee: number;
  library_fee: number;
  other_fees: number;
  total_amount: number;
  pending_amount: number;
  status: string;
}

export interface Result {
  _id: string;
  course: {
    courseCode: string;
    courseName: string;
  };
  subject: string;
  grade: string;
  gradePoints: number;
  credits: number;
  semester: string;
  year: number;
}

export interface ApiError {
  error: string;
  message?: string;
}