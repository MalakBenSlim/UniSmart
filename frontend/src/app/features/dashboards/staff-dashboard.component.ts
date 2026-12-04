import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DatePipe } from '@angular/common';
import { AuthService } from '../../core/services/auth.service';
import { ApiService } from '../../core/services/api.service';
import { FrLabelPipe } from '../../core/pipes/label.pipe';

@Component({
  selector: 'app-staff-dashboard',
  standalone: true,
  imports: [RouterLink, DatePipe, FrLabelPipe],
  template: `
    <div class="card head-banner">
      <div>
        <span class="badge badge-blue">Scolarité &amp; Administration</span>
        <h2>Espace Responsable Administratif — {{ auth.session()?.fullName }}</h2>
        <p>Traitez les demandes étudiantes, gérez les réclamations et planifiez les rendez-vous.</p>
      </div>
      <div class="actions">
        <a routerLink="/app/requests" class="btn btn-primary">Traiter les demandes</a>
        <a routerLink="/app/appointments" class="btn btn-outline">Rendez-vous</a>
      </div>
    </div>

    <div class="grid-kpi">
      <div class="kpi-card">
        <div class="kpi-label">En attente</div>
        <div class="kpi-value" style="color:var(--warning)">{{ pendingCount() }}</div>
        <div class="kpi-sub">À prendre en charge</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">En cours de traitement</div>
        <div class="kpi-value" style="color:var(--blue-600)">{{ inProgressCount() }}</div>
        <div class="kpi-sub">En instruction</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Traitées</div>
        <div class="kpi-value" style="color:var(--success)">{{ doneCount() }}</div>
        <div class="kpi-sub">Acceptées ou refusées</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Rendez-vous à venir</div>
        <div class="kpi-value">{{ appointments().length }}</div>
        <div class="kpi-sub">Guichet scolarité</div>
      </div>
    </div>

    <div class="grid-2">
      <div class="card">
        <div class="card-head">
          <h3>Demandes et réclamations récentes</h3>
          <a routerLink="/app/requests" class="btn btn-sm btn-outline">Tout ouvrir</a>
        </div>
        @if (requests().length === 0) {
          <p class="empty-state">Aucune demande enregistrée.</p>
        } @else {
          @for (r of requests().slice(0, 6); track r.id) {
            <div class="row-item">
              <div>
                <strong>{{ r.referenceNumber }} · {{ r.student?.user?.fullName }}</strong>
                <div class="sub">{{ r.requestType | frLabel }} — {{ r.description }}</div>
              </div>
              <span class="badge" [class]="r.status === 'APPROVED' ? 'badge-green' : r.status === 'REJECTED' ? 'badge-red' : 'badge-orange'">
                {{ r.status | frLabel }}
              </span>
            </div>
          }
        }
      </div>

      <div class="card">
        <div class="card-head">
          <h3>Rendez-vous administratifs</h3>
          <a routerLink="/app/appointments" class="btn btn-sm btn-outline">Disponibilités</a>
        </div>
        @if (appointments().length === 0) {
          <p class="empty-state">Aucun rendez-vous administratif.</p>
        } @else {
          @for (ap of appointments().slice(0, 6); track ap.id) {
            <div class="row-item">
              <div>
                <strong>{{ ap.subject }}</strong>
                <div class="sub">{{ ap.student?.user?.fullName }} · {{ ap.startTime | date:'dd/MM/yyyy HH:mm' }}</div>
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
export class StaffDashboardComponent implements OnInit {
  readonly auth = inject(AuthService);
  private readonly api = inject(ApiService);

  readonly requests = signal<any[]>([]);
  readonly appointments = signal<any[]>([]);

  readonly pendingCount = computed(() => this.requests().filter(r => r.status === 'PENDING').length);
  readonly inProgressCount = computed(() => this.requests().filter(r => r.status === 'IN_PROGRESS').length);
  readonly doneCount = computed(() => this.requests().filter(r => r.status === 'APPROVED' || r.status === 'REJECTED').length);

  ngOnInit(): void {
    const uid = this.auth.session()?.userId;
    this.api.listAdminRequests().subscribe({ next: r => this.requests.set(r), error: () => {} });
    if (uid) {
      this.api.listAppointments(undefined, uid).subscribe({ next: a => this.appointments.set(a), error: () => {} });
    }
  }
}
