import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { ApiService } from '../../core/services/api.service';
import { ToastService } from '../../core/services/toast.service';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [RouterLink, FormsModule],
  template: `
    <div class="card head-banner">
      <div>
        <span class="badge badge-blue">Supervision Globale · Administrateur</span>
        <h2>Tableau de bord Administrateur</h2>
        <p>Vue consolidée des effectifs, des risques académiques et des services de la plateforme.</p>
      </div>
      <div class="actions">
        <a routerLink="/app/academic" class="btn btn-primary">Gestion Académique</a>
        <a routerLink="/app/advisor" class="btn btn-outline">Smart Advisor</a>
        <a routerLink="/app/soa-xml" class="btn btn-navy">Console SOA / XML</a>
      </div>
    </div>

    <div class="grid-kpi">
      <div class="kpi-card">
        <div class="kpi-label">Total Étudiants</div>
        <div class="kpi-value">{{ stats()?.totalStudents ?? 0 }}</div>
        <div class="kpi-sub">Inscrits en base MySQL</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Enseignants</div>
        <div class="kpi-value">{{ stats()?.totalTeachers ?? 0 }}</div>
        <div class="kpi-sub">{{ stats()?.totalCourses ?? 0 }} matières actives</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Départements</div>
        <div class="kpi-value">{{ stats()?.totalDepartments ?? 0 }}</div>
        <div class="kpi-sub">Structure universitaire</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Demandes en attente</div>
        <div class="kpi-value" style="color:var(--warning)">{{ stats()?.pendingRequests ?? 0 }}</div>
        <div class="kpi-sub">{{ stats()?.totalAlerts ?? 0 }} alertes au total · {{ stats()?.activeAlerts ?? 0 }} actives</div>
      </div>
    </div>

    <div class="grid-2">
      <div class="card">
        <h3>Répartition des niveaux de risque (Smart Advisor)</h3>
        <div class="risk-visual">
          <div class="donut-wrap" aria-hidden="true">
            <svg viewBox="0 0 120 120" class="donut-svg">
              <circle cx="60" cy="60" r="46" fill="none" stroke="#f1f5f9" stroke-width="14" />
              @for (seg of donutSegments(); track seg.label) {
                <circle cx="60" cy="60" r="46" fill="none"
                        [attr.stroke]="seg.color" stroke-width="14"
                        [attr.stroke-dasharray]="seg.dash"
                        [attr.stroke-dashoffset]="seg.offset"
                        transform="rotate(-90 60 60)" />
              }
            </svg>
            <div class="donut-center">
              <strong>{{ totalRiskAlerts() }}</strong>
              <span>Alertes</span>
            </div>
          </div>

          <div class="bars">
            @for (item of riskBars(); track item.label) {
              <div class="bar-row">
                <div class="bar-meta">
                  <span><span class="dot-ind" [style.background]="item.color"></span>{{ item.label }}</span>
                  <strong>{{ item.count }}</strong>
                </div>
                <div class="bar-track">
                  <div class="bar-fill" [style.width.%]="item.pct" [style.background]="item.color"></div>
                </div>
              </div>
            }
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-head">
          <h3>Gestion rapide des comptes utilisateurs</h3>
          <span class="badge badge-gray">{{ filteredUsers().length }} / {{ users().length }} comptes</span>
        </div>
        <input class="form-control" style="margin-bottom:0.85rem;" [(ngModel)]="userSearch"
               (ngModelChange)="userQuery.set($event)" placeholder="Filtrer par nom ou e-mail...">
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr><th>Nom</th><th>E-mail</th><th>Statut</th><th>Action</th></tr>
            </thead>
            <tbody>
              @if (filteredUsers().length === 0) {
                <tr><td colspan="4" class="empty-state">Aucun compte correspondant.</td></tr>
              } @else {
                @for (u of filteredUsers().slice(0, 6); track u.id) {
                  <tr>
                    <td>{{ u.fullName }}</td>
                    <td>{{ u.email }}</td>
                    <td>
                      <span class="badge" [class]="u.active ? 'badge-green' : 'badge-red'">
                        {{ u.active ? 'Actif' : 'Désactivé' }}
                      </span>
                    </td>
                    <td>
                      <button type="button" class="btn btn-sm btn-outline" (click)="toggleUser(u)">
                        {{ u.active ? 'Désactiver' : 'Activer' }}
                      </button>
                    </td>
                  </tr>
                }
              }
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .head-banner { display: flex; justify-content: space-between; align-items: center; gap: 1rem; flex-wrap: wrap; margin-bottom: 1.25rem; }
    .head-banner p { margin: 0.25rem 0 0; color: var(--text-muted); }
    .actions { display: flex; gap: 0.6rem; flex-wrap: wrap; }
    .card-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.85rem; }
    .risk-visual { display: flex; align-items: center; gap: 1.5rem; margin-top: 1rem; flex-wrap: wrap; }
    .donut-wrap { position: relative; width: 132px; height: 132px; flex-shrink: 0; }
    .donut-svg { width: 100%; height: 100%; }
    .donut-center {
      position: absolute; inset: 0; display: flex; flex-direction: column;
      align-items: center; justify-content: center; line-height: 1.1;
    }
    .donut-center strong { font-size: 1.4rem; color: var(--navy-900); }
    .donut-center span { font-size: 0.72rem; color: var(--text-muted); font-weight: 600; }
    .bars { flex: 1; min-width: 190px; display: flex; flex-direction: column; gap: 0.85rem; }
    .bar-meta { display: flex; justify-content: space-between; font-size: 0.84rem; margin-bottom: 0.3rem; }
    .dot-ind { display: inline-block; width: 8px; height: 8px; border-radius: 50%; margin-right: 0.4rem; }
    .bar-track { height: 9px; background: var(--bg-muted); border-radius: 999px; overflow: hidden; }
    .bar-fill { height: 100%; border-radius: 999px; transition: width 0.35s ease; }
  `]
})
export class AdminDashboardComponent implements OnInit {
  readonly auth = inject(AuthService);
  private readonly api = inject(ApiService);
  private readonly toast = inject(ToastService);

  readonly stats = signal<any>(null);
  readonly users = signal<any[]>([]);
  readonly userQuery = signal('');
  userSearch = '';
  readonly riskBars = signal<any[]>([]);

  readonly filteredUsers = computed(() => {
    const q = this.userQuery().trim().toLowerCase();
    if (!q) return this.users();
    return this.users().filter(u =>
      (u.fullName || '').toLowerCase().includes(q) || (u.email || '').toLowerCase().includes(q)
    );
  });

  readonly totalRiskAlerts = computed(() =>
    this.riskBars().reduce((sum, item) => sum + (item.count || 0), 0)
  );

  readonly donutSegments = computed(() => {
    const circumference = 2 * Math.PI * 46;
    const total = this.totalRiskAlerts();
    if (total === 0) return [];
    let acc = 0;
    return this.riskBars()
      .filter(b => b.count > 0)
      .map(b => {
        const len = (b.count / total) * circumference;
        const seg = {
          label: b.label,
          color: b.color,
          dash: `${len} ${circumference - len}`,
          offset: -acc
        };
        acc += len;
        return seg;
      });
  });

  ngOnInit(): void {
    this.api.getGlobalStats().subscribe({ next: s => this.stats.set(s), error: () => {} });
    this.loadUsers();
    this.api.getAdvisorDashboard().subscribe({
      next: d => {
        const dist = d.riskDistribution || {};
        const total = Math.max(1, (dist.CRITICAL || 0) + (dist.HIGH || 0) + (dist.MEDIUM || 0) + (dist.LOW || 0));
        this.riskBars.set([
          { label: 'Critique', count: dist.CRITICAL || 0, pct: ((dist.CRITICAL || 0) / total) * 100, color: '#dc2626' },
          { label: 'Élevé', count: dist.HIGH || 0, pct: ((dist.HIGH || 0) / total) * 100, color: '#ea580c' },
          { label: 'Modéré', count: dist.MEDIUM || 0, pct: ((dist.MEDIUM || 0) / total) * 100, color: '#d97706' },
          { label: 'Faible', count: dist.LOW || 0, pct: ((dist.LOW || 0) / total) * 100, color: '#16a34a' }
        ]);
      },
      error: () => {}
    });
  }

  loadUsers(): void {
    this.api.listUsers().subscribe({ next: list => this.users.set(list), error: () => {} });
  }

  toggleUser(u: any): void {
    this.api.toggleUserActive(u.id).subscribe({
      next: updated => {
        this.toast.success(`Statut mis à jour pour ${updated.fullName}`);
        this.loadUsers();
      },
      error: () => this.toast.error('Impossible de modifier ce compte.')
    });
  }
}
