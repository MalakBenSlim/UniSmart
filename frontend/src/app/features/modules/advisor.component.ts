import { Component, OnInit, inject, signal } from '@angular/core';
import { AuthService } from '../../core/services/auth.service';
import { ApiService } from '../../core/services/api.service';
import { ToastService } from '../../core/services/toast.service';
import { FrLabelPipe } from '../../core/pipes/label.pipe';

@Component({
  selector: 'app-advisor',
  standalone: true,
  imports: [FrLabelPipe],
  template: `
    <div class="page-head">
      <div>
        <h2>Smart Academic Advisor</h2>
        <p>Moteur de règles métier explicable pour l'identification précoce des difficultés académiques.</p>
      </div>
    </div>

    @if (isStaff()) {
      <div class="grid-kpi">
        <div class="kpi-card">
          <div class="kpi-label">Étudiants nécessitant accompagnement</div>
          <div class="kpi-value" style="color:var(--danger)">{{ dashboard()?.studentsRequiringSupport ?? 0 }}</div>
          <div class="kpi-sub">Sous surveillance active</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Alertes actives</div>
          <div class="kpi-value">{{ dashboard()?.totalActiveAlerts ?? 0 }}</div>
          <div class="kpi-sub">Sur {{ dashboard()?.totalAlerts ?? 0 }} alertes au total</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Risque Critique</div>
          <div class="kpi-value" style="color:var(--danger)">{{ dashboard()?.riskDistribution?.CRITICAL ?? 0 }}</div>
          <div class="kpi-sub">Intervention prioritaire</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Risque Modéré / Élevé</div>
          <div class="kpi-value" style="color:var(--warning)">
            {{ (dashboard()?.riskDistribution?.HIGH ?? 0) + (dashboard()?.riskDistribution?.MEDIUM ?? 0) }}
          </div>
          <div class="kpi-sub">Tutorat recommandé</div>
        </div>
      </div>

      <div class="grid-2" style="margin-bottom:1.25rem;">
        <div class="card">
          <h3>Matières présentant le plus de difficultés</h3>
          @if ((dashboard()?.difficultCourses || []).length === 0) {
            <p class="empty-state">Aucune matière critique identifiée.</p>
          } @else {
            @for (dc of dashboard()?.difficultCourses; track dc.course) {
              <div class="list-row">
                <strong>{{ dc.course }}</strong>
                <span class="badge badge-red">{{ dc.alertCount }} alerte(s)</span>
              </div>
            }
          }
        </div>
        <div class="card">
          <h3>Règles métier transparentes appliquées</h3>
          <ul class="rules-list">
            <li><code>RULE_COMBINED_RISK</code> : Moyenne &lt; 10 et &ge; 3 absences non justifiées → <strong>CRITIQUE</strong></li>
            <li><code>RULE_LOW_COURSE_AVG</code> : Moyenne matière &lt; 8 (Élevé) ou 8–9.99 (Modéré)</li>
            <li><code>RULE_HIGH_ABSENCE</code> : &ge; 3 absences non justifiées dans une matière</li>
            <li><code>RULE_NEGATIVE_TREND</code> : Baisse &ge; 2 points entre les deux dernières notes</li>
            <li><code>RULE_MULTI_FAIL</code> : &ge; 2 matières simultanément sous 10/20 → <strong>CRITIQUE</strong></li>
          </ul>
        </div>
      </div>
    }

    @if (!isStaff()) {
      <div class="grid-kpi">
        <div class="kpi-card">
          <div class="kpi-label">Alertes dans votre dossier</div>
          <div class="kpi-value">{{ alerts().length }}</div>
          <div class="kpi-sub">{{ activeAlertCount() }} actives · {{ alerts().length - activeAlertCount() }} résolues</div>
        </div>
      </div>
    }

    <div class="card">
      <h3>Alertes et Recommandations Personnalisées</h3>
      <div class="table-wrap" style="margin-top:1rem;">
        <table class="data-table">
          <thead>
            <tr><th>Étudiant</th><th>Matière</th><th>Niveau</th><th>Règle</th><th>Diagnostic &amp; Recommandation</th><th>Action</th></tr>
          </thead>
          <tbody>
            @if (alerts().length === 0) {
              <tr><td colspan="6" class="empty-state">Aucune alerte active.</td></tr>
            } @else {
              @for (a of alerts(); track a.id) {
                <tr>
                  <td><strong>{{ a.student?.user?.fullName }}</strong><div class="sub">{{ a.student?.studentNumber }}</div></td>
                  <td>{{ a.course?.code || 'Global' }}</td>
                  <td>
                    <span class="badge" [class]="a.riskLevel === 'CRITICAL' ? 'badge-red' : a.riskLevel === 'HIGH' ? 'badge-orange' : 'badge-blue'">
                      {{ a.riskLevel | frLabel }}
                    </span>
                  </td>
                  <td><code>{{ a.ruleCode }}</code></td>
                  <td>
                    <div>{{ a.reason }}</div>
                    <small class="sub">Conseil : {{ a.recommendation }}</small>
                  </td>
                  <td>
                    @if (isStaff() && !a.resolved) {
                      <button type="button" class="btn btn-sm btn-success" (click)="resolve(a.id)">Résoudre</button>
                    } @else if (a.resolved) {
                      <span class="badge badge-green">Résolue</span>
                    }
                  </td>
                </tr>
              }
            }
          </tbody>
        </table>
      </div>
    </div>
  `,
  styles: [`
    .page-head { margin-bottom: 1.25rem; }
    .page-head p { margin: 0.25rem 0 0; color: var(--text-muted); }
    .list-row { display: flex; justify-content: space-between; align-items: center; padding: 0.6rem 0; border-bottom: 1px solid var(--border); }
    .rules-list { padding-left: 1.2rem; display: flex; flex-direction: column; gap: 0.45rem; font-size: 0.86rem; color: var(--navy-700); }
    .sub { font-size: 0.78rem; color: var(--text-muted); }
  `]
})
export class AdvisorComponent implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly api = inject(ApiService);
  private readonly toast = inject(ToastService);

  readonly dashboard = signal<any>(null);
  readonly alerts = signal<any[]>([]);

  isStaff(): boolean { return this.auth.hasAnyRole(['ADMIN', 'TEACHER']); }

  activeAlertCount(): number {
    return this.alerts().filter(alert => !alert.resolved).length;
  }

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    if (this.isStaff()) {
      this.api.getAdvisorDashboard().subscribe({
        next: d => {
          this.dashboard.set(d);
          this.alerts.set(d.alerts || []);
        }
      });
    } else {
      const sid = this.auth.session()?.studentId;
      if (sid) {
        this.api.getStudentAdvisorAlerts(sid).subscribe(list => this.alerts.set(list));
      }
    }
  }

  resolve(id: number): void {
    this.api.resolveAlert(id).subscribe({
      next: () => {
        this.toast.success('Alerte marquée comme résolue.');
        this.load();
      }
    });
  }
}
