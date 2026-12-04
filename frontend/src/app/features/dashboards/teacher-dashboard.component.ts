import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DatePipe } from '@angular/common';
import { AuthService } from '../../core/services/auth.service';
import { ApiService } from '../../core/services/api.service';
import { FrLabelPipe } from '../../core/pipes/label.pipe';

@Component({
  selector: 'app-teacher-dashboard',
  standalone: true,
  imports: [RouterLink, DatePipe, FrLabelPipe],
  template: `
    <div class="card head-banner">
      <div>
        <span class="badge badge-blue">{{ auth.session()?.employeeCode }} · {{ auth.session()?.departmentName }}</span>
        <h2>Espace Enseignant — {{ auth.session()?.fullName }}</h2>
        <p>Pilotez vos matières, évaluez vos étudiants et suivez les alertes Smart Advisor.</p>
      </div>
      <div class="actions">
        <a routerLink="/app/exams" class="btn btn-navy">AI Exam Generator</a>
        <a routerLink="/app/academic" class="btn btn-primary">Saisir Notes / Absences</a>
        <a routerLink="/app/appointments" class="btn btn-outline">Mes disponibilités</a>
      </div>
    </div>

    <div class="grid-kpi">
      <div class="kpi-card">
        <div class="kpi-label">Étudiants suivis</div>
        <div class="kpi-value">{{ students().length }}</div>
        <div class="kpi-sub">Inscrits dans l'établissement</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Matières enseignées</div>
        <div class="kpi-value">{{ courses().length }}</div>
        <div class="kpi-sub">Catalogue actif</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Alertes enregistrées</div>
        <div class="kpi-value" style="color:var(--danger)">{{ totalAlerts() }}</div>
        <div class="kpi-sub">{{ alerts().length }} actives · Étudiants nécessitant un suivi</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Rendez-vous</div>
        <div class="kpi-value">{{ appointments().length }}</div>
        <div class="kpi-sub">Demandes étudiantes</div>
      </div>
    </div>

    <div class="grid-2">
      <div class="card">
        <div class="card-head">
          <h3>Alertes académiques actives</h3>
          <a routerLink="/app/advisor" class="btn btn-sm btn-outline">Tableau Smart Advisor</a>
        </div>
        @if (alerts().length === 0) {
          <p class="empty-state">Aucune alerte active.</p>
        } @else {
          @for (a of alerts().slice(0, 5); track a.id) {
            <div class="row-item">
              <div>
                <strong>{{ a.student?.user?.fullName }} ({{ a.course?.code || 'Global' }})</strong>
                <div class="sub">{{ a.reason }}</div>
              </div>
              <span class="badge" [class]="a.riskLevel === 'CRITICAL' ? 'badge-red' : 'badge-orange'">{{ a.riskLevel | frLabel }}</span>
            </div>
          }
        }
      </div>

      <div class="card">
        <div class="card-head">
          <h3>Prochains rendez-vous &amp; demandes de tutorat</h3>
          <a routerLink="/app/appointments" class="btn btn-sm btn-outline">Gérer</a>
        </div>
        @if (appointments().length === 0) {
          <p class="empty-state">Aucun rendez-vous planifié.</p>
        } @else {
          @for (ap of appointments().slice(0, 5); track ap.id) {
            <div class="row-item">
              <div>
                <strong>{{ ap.subject }}</strong>
                <div class="sub">{{ ap.student?.user?.fullName }} · {{ ap.startTime | date:'dd/MM HH:mm' }}</div>
              </div>
              <span class="badge badge-blue">{{ ap.status | frLabel }}</span>
            </div>
          }
        }
      </div>
    </div>
  `,
  styles: [`
    .head-banner { display: flex; justify-content: space-between; align-items: center; gap: 1rem; flex-wrap: wrap; margin-bottom: 1.25rem; }
    .head-banner p { margin: 0.25rem 0 0; color: var(--text-muted); }
    .actions { display: flex; gap: 0.6rem; flex-wrap: wrap; }
    .card-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.85rem; }
    .row-item { display: flex; justify-content: space-between; align-items: center; padding: 0.65rem 0; border-bottom: 1px solid var(--border); gap: 0.75rem; }
    .row-item:last-child { border-bottom: none; }
    .sub { font-size: 0.8rem; color: var(--text-muted); }
  `]
})
export class TeacherDashboardComponent implements OnInit {
  readonly auth = inject(AuthService);
  private readonly api = inject(ApiService);

  readonly students = signal<any[]>([]);
  readonly courses = signal<any[]>([]);
  readonly alerts = signal<any[]>([]);
  readonly totalAlerts = signal(0);
  readonly appointments = signal<any[]>([]);

  ngOnInit(): void {
    const uid = this.auth.session()?.userId;
    this.api.searchStudents().subscribe({ next: s => this.students.set(s), error: () => {} });
    this.api.listCourses().subscribe({ next: c => this.courses.set(c), error: () => {} });
    this.api.getAdvisorDashboard().subscribe({
      next: d => {
        this.alerts.set(d.alerts || []);
        this.totalAlerts.set(d.totalAlerts ?? d.totalActiveAlerts ?? this.alerts().length);
      },
      error: () => {}
    });
    if (uid) {
      this.api.listAppointments(undefined, uid).subscribe({ next: a => this.appointments.set(a), error: () => {} });
    }
  }
}
