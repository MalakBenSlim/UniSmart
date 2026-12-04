export type RoleName = 'ADMIN' | 'TEACHER' | 'STUDENT' | 'ADMIN_STAFF';

export interface AuthSession {
  token: string;
  userId: number;
  email: string;
  firstName: string;
  lastName: string;
  fullName: string;
  phone?: string;
  roles: RoleName[];
  primaryRole: RoleName;
  studentId?: number;
  studentNumber?: string;
  isTutor?: boolean;
  classId?: number;
  className?: string;
  teacherId?: number;
  employeeCode?: string;
  departmentName?: string;
}

export interface ToastMessage {
  id: number;
  type: 'success' | 'error' | 'warning' | 'info';
  text: string;
}
