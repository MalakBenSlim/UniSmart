import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly base = environment.apiUrl;

  constructor(private http: HttpClient) {}

  // --- Statistiques & Utilisateurs ---
  getGlobalStats(): Observable<any> { return this.http.get(`${this.base}/users/stats`); }
  listUsers(): Observable<any[]> { return this.http.get<any[]>(`${this.base}/users`); }
  listInterlocutors(): Observable<any[]> { return this.http.get<any[]>(`${this.base}/users/staff`); }
  toggleUserActive(id: number): Observable<any> { return this.http.patch(`${this.base}/users/${id}/toggle-active`, {}); }

  // --- Référentiels académiques ---
  listDepartments(): Observable<any[]> { return this.http.get<any[]>(`${this.base}/departments`); }
  createDepartment(body: any): Observable<any> { return this.http.post(`${this.base}/departments`, body); }
  deleteDepartment(id: number): Observable<any> { return this.http.delete(`${this.base}/departments/${id}`); }

  listClasses(): Observable<any[]> { return this.http.get<any[]>(`${this.base}/classes`); }
  createClass(body: any): Observable<any> { return this.http.post(`${this.base}/classes`, body); }
  deleteClass(id: number): Observable<any> { return this.http.delete(`${this.base}/classes/${id}`); }

  listCourses(): Observable<any[]> { return this.http.get<any[]>(`${this.base}/courses`); }
  createCourse(body: any): Observable<any> { return this.http.post(`${this.base}/courses`, body); }
  deleteCourse(id: number): Observable<any> { return this.http.delete(`${this.base}/courses/${id}`); }

  searchStudents(q?: string, classId?: number, departmentId?: number, level?: string): Observable<any[]> {
    let params = new HttpParams();
    if (q) params = params.set('q', q);
    if (classId) params = params.set('classId', classId);
    if (departmentId) params = params.set('departmentId', departmentId);
    if (level) params = params.set('level', level);
    return this.http.get<any[]>(`${this.base}/students`, { params });
  }
  getStudentRecord(id: number): Observable<any> { return this.http.get(`${this.base}/students/${id}/record`); }
  createStudent(body: any): Observable<any> { return this.http.post(`${this.base}/students`, body); }
  deleteStudent(id: number): Observable<any> { return this.http.delete(`${this.base}/students/${id}`); }

  listTeachers(): Observable<any[]> { return this.http.get<any[]>(`${this.base}/teachers`); }
  createTeacher(body: any): Observable<any> { return this.http.post(`${this.base}/teachers`, body); }
  assignTeacherCourse(teacherId: number, courseId: number): Observable<any> {
    return this.http.post(`${this.base}/teachers/${teacherId}/courses/${courseId}`, {});
  }
  deleteTeacher(id: number): Observable<any> { return this.http.delete(`${this.base}/teachers/${id}`); }

  listEnrollments(studentId?: number): Observable<any[]> {
    const url = studentId ? `${this.base}/enrollments?studentId=${studentId}` : `${this.base}/enrollments`;
    return this.http.get<any[]>(url);
  }
  createEnrollment(body: any): Observable<any> { return this.http.post(`${this.base}/enrollments`, body); }

  listGrades(studentId?: number): Observable<any[]> {
    const url = studentId ? `${this.base}/grades?studentId=${studentId}` : `${this.base}/grades`;
    return this.http.get<any[]>(url);
  }
  createGrade(body: any): Observable<any> { return this.http.post(`${this.base}/grades`, body); }

  listAbsences(studentId?: number): Observable<any[]> {
    const url = studentId ? `${this.base}/absences?studentId=${studentId}` : `${this.base}/absences`;
    return this.http.get<any[]>(url);
  }
  createAbsence(body: any): Observable<any> { return this.http.post(`${this.base}/absences`, body); }
  justifyAbsence(id: number, justificationNote: string): Observable<any> {
    return this.http.patch(`${this.base}/absences/${id}/justify`, { justificationNote });
  }

  listSchedules(classId?: number, teacherId?: number): Observable<any[]> {
    let params = new HttpParams();
    if (classId) params = params.set('classId', classId);
    if (teacherId) params = params.set('teacherId', teacherId);
    return this.http.get<any[]>(`${this.base}/schedules`, { params });
  }

  // --- Smart Academic Advisor ---
  getAdvisorDashboard(): Observable<any> { return this.http.get(`${this.base}/advisor/dashboard`); }
  getStudentAdvisorAlerts(studentId: number): Observable<any[]> {
    return this.http.get<any[]>(`${this.base}/advisor/student/${studentId}`);
  }
  evaluateStudent(studentId: number): Observable<any[]> {
    return this.http.post<any[]>(`${this.base}/advisor/evaluate/${studentId}`, {});
  }
  resolveAlert(alertId: number): Observable<any> {
    return this.http.patch(`${this.base}/advisor/alerts/${alertId}/resolve`, {});
  }

  // --- Tutorat ---
  listTutors(courseId?: number): Observable<any[]> {
    const url = courseId ? `${this.base}/tutoring/tutors?courseId=${courseId}` : `${this.base}/tutoring/tutors`;
    return this.http.get<any[]>(url);
  }
  becomeTutor(body: any): Observable<any> { return this.http.post(`${this.base}/tutoring/become-tutor`, body); }
  listTutoringRequests(studentId?: number): Observable<any[]> {
    const url = studentId ? `${this.base}/tutoring/requests?studentId=${studentId}` : `${this.base}/tutoring/requests`;
    return this.http.get<any[]>(url);
  }
  createTutoringRequest(body: any): Observable<any> { return this.http.post(`${this.base}/tutoring/requests`, body); }
  respondTutoringRequest(id: number, body: any): Observable<any> {
    return this.http.patch(`${this.base}/tutoring/requests/${id}/respond`, body);
  }
  listTutoringSessions(studentId?: number): Observable<any[]> {
    const url = studentId ? `${this.base}/tutoring/sessions?studentId=${studentId}` : `${this.base}/tutoring/sessions`;
    return this.http.get<any[]>(url);
  }
  evaluateTutoringSession(id: number, rating: number, feedback: string): Observable<any> {
    return this.http.post(`${this.base}/tutoring/sessions/${id}/evaluate`, { rating, feedback });
  }

  // --- Demandes Administratives ---
  listAdminRequests(studentId?: number, status?: string): Observable<any[]> {
    let params = new HttpParams();
    if (studentId) params = params.set('studentId', studentId);
    if (status) params = params.set('status', status);
    return this.http.get<any[]>(`${this.base}/requests`, { params });
  }
  submitAdminRequest(body: any): Observable<any> { return this.http.post(`${this.base}/requests`, body); }
  processAdminRequest(id: number, status: string, adminComment: string): Observable<any> {
    return this.http.patch(`${this.base}/requests/${id}/process`, { status, adminComment });
  }

  // --- Rendez-vous ---
  listAvailabilities(userId?: number): Observable<any[]> {
    const url = userId ? `${this.base}/appointments/availabilities?userId=${userId}` : `${this.base}/appointments/availabilities`;
    return this.http.get<any[]>(url);
  }
  addAvailability(body: any): Observable<any> { return this.http.post(`${this.base}/appointments/availabilities`, body); }
  deleteAvailability(id: number): Observable<any> { return this.http.delete(`${this.base}/appointments/availabilities/${id}`); }
  listAppointments(studentId?: number, staffUserId?: number): Observable<any[]> {
    let params = new HttpParams();
    if (studentId) params = params.set('studentId', studentId);
    if (staffUserId) params = params.set('staffUserId', staffUserId);
    return this.http.get<any[]>(`${this.base}/appointments`, { params });
  }
  bookAppointment(body: any): Observable<any> { return this.http.post(`${this.base}/appointments`, body); }
  updateAppointmentStatus(id: number, status: string, notes?: string): Observable<any> {
    return this.http.patch(`${this.base}/appointments/${id}/status`, { status, notes });
  }

  // --- Salles & Réservations ---
  listRooms(): Observable<any[]> { return this.http.get<any[]>(`${this.base}/rooms`); }
  createRoom(body: any): Observable<any> { return this.http.post(`${this.base}/rooms`, body); }
  listReservations(): Observable<any[]> { return this.http.get<any[]>(`${this.base}/reservations`); }
  createReservation(body: any): Observable<any> { return this.http.post(`${this.base}/reservations`, body); }
  cancelReservation(id: number): Observable<any> { return this.http.patch(`${this.base}/reservations/${id}/cancel`, {}); }

  // --- Notifications ---
  listNotifications(): Observable<any[]> { return this.http.get<any[]>(`${this.base}/notifications`); }
  markNotificationRead(id: number): Observable<any> { return this.http.patch(`${this.base}/notifications/${id}/read`, {}); }

  // --- XML / XSD / XPath ---
  validateAllXml(): Observable<any> { return this.http.get(`${this.base}/xml/validate-all`); }
  validateCustomXml(schemaName: string, xmlContent: string): Observable<any> {
    return this.http.post(`${this.base}/xml/validate`, { schemaName, xmlContent });
  }
  runDemoXPath(): Observable<any> { return this.http.get(`${this.base}/xml/xpath-demo`); }
  evaluateXPath(documentName: string, expression: string): Observable<string[]> {
    return this.http.post<string[]>(`${this.base}/xml/xpath`, { documentName, expression });
  }
}
