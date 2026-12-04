import { Routes } from '@angular/router';
import { authGuard, roleGuard } from './core/guards/auth.guard';
import { LandingComponent } from './features/landing/landing.component';
import { LoginComponent } from './features/auth/login.component';
import { ShellComponent } from './layout/shell.component';
import { StudentDashboardComponent } from './features/dashboards/student-dashboard.component';
import { TeacherDashboardComponent } from './features/dashboards/teacher-dashboard.component';
import { AdminDashboardComponent } from './features/dashboards/admin-dashboard.component';
import { StaffDashboardComponent } from './features/dashboards/staff-dashboard.component';
import { AcademicComponent } from './features/modules/academic.component';
import { AdvisorComponent } from './features/modules/advisor.component';
import { TutoringComponent } from './features/modules/tutoring.component';
import { RequestsComponent } from './features/modules/requests.component';
import { AppointmentsComponent } from './features/modules/appointments.component';
import { RoomsComponent } from './features/modules/rooms.component';
import { SoaXmlComponent } from './features/modules/soa-xml.component';
import { ExamGeneratorComponent } from './features/modules/exam-generator.component';

export const routes: Routes = [
  { path: '', component: LandingComponent },
  { path: 'login', component: LoginComponent },
  {
    path: 'app',
    component: ShellComponent,
    canActivate: [authGuard],
    children: [
      { path: 'student', component: StudentDashboardComponent, canActivate: [roleGuard(['STUDENT'])] },
      { path: 'teacher', component: TeacherDashboardComponent, canActivate: [roleGuard(['TEACHER'])] },
      { path: 'admin', component: AdminDashboardComponent, canActivate: [roleGuard(['ADMIN'])] },
      { path: 'staff', component: StaffDashboardComponent, canActivate: [roleGuard(['ADMIN_STAFF'])] },
      { path: 'academic', component: AcademicComponent },
      { path: 'advisor', component: AdvisorComponent, canActivate: [roleGuard(['ADMIN', 'TEACHER', 'STUDENT'])] },
      { path: 'tutoring', component: TutoringComponent, canActivate: [roleGuard(['ADMIN', 'TEACHER', 'STUDENT'])] },
      { path: 'requests', component: RequestsComponent, canActivate: [roleGuard(['ADMIN', 'ADMIN_STAFF', 'STUDENT'])] },
      { path: 'appointments', component: AppointmentsComponent },
      { path: 'rooms', component: RoomsComponent },
      { path: 'exams', component: ExamGeneratorComponent, canActivate: [roleGuard(['ADMIN', 'TEACHER', 'STUDENT'])] },
      { path: 'soa-xml', component: SoaXmlComponent },
      { path: '', pathMatch: 'full', redirectTo: '/login' }
    ]
  },
  { path: '**', redirectTo: '' }
];
