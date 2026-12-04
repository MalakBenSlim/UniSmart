import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DatePipe, DecimalPipe } from '@angular/common';
import { AuthService } from '../../core/services/auth.service';
import { ApiService } from '../../core/services/api.service';
import { FrLabelPipe } from '../../core/pipes/label.pipe';

@Component({
  selector: 'app-student-dashboard',
  standalone: true,
  imports: [RouterLink, DatePipe, DecimalPipe, FrLabelPipe],
  template: `
    <div class="welcome-banner card">
      <div>
        <span class="badge badge-blue">{{ auth.session()?.className || 'Étudiant' }} · {{ auth.session()?.studentNumber }}</span>
        <h2>Bonjour, {{ auth.session()?.firstName }}</h2>
        <p>Voici la synthèse en temps réel de votre parcours universitaire, vos recommandations et vos démarches.</p>
      </div>
      <div class="welcome-actions">
        <button type="button" class="btn btn-navy" (click)="showBulletinModal.set(true)" [disabled]="!record()">Relevé imprimable</button>
        <a routerLink="/app/exams" class="btn btn-primary">Quiz &amp; Examens IA</a>
        <a routerLink="/app/tutoring" class="btn btn-outline">Trouver un tuteur</a>
        <a routerLink="/app/requests" class="btn btn-outline">Nouvelle demande</a>
      </div>
    </div>

    @if (loading()) {
      <div class="card empty-state"><span class="spinner"></span> Chargement de votre dossier...</div>
    } @else {
      <div class="grid-kpi">
        <div class="kpi-card">
          <div class="kpi-head">
            <span class="kpi-label">Moyenne générale</span>
            <span class="badge" [class]="mentionBadge()">{{ mention() }}</span>
          </div>
          <div class="kpi-value">{{ (record()?.overallAverage ?? 0) | number:'1.2-2' }} / 20</div>
          <div class="gpa-track"><div class="gpa-fill" [style.width.%]="gpaPct()" [style.background]="gpaColor()"></div></div>
          <div class="kpi-sub">{{ record()?.validatedCredits ?? 0 }} crédits ECTS validés</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Absences</div>
          <div class="kpi-value">{{ record()?.totalAbsences ?? 0 }}</div>
          <div class="kpi-sub">{{ record()?.unjustifiedAbsences ?? 0 }} non justifiée(s)</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Rendez-vous</div>
          <div class="kpi-value">{{ appointments().length }}</div>
          <div class="kpi-sub">Demandes &amp; créneaux planifiés</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Demandes administratives</div>
          <div class="kpi-value">{{ requests().length }}</div>
          <div class="kpi-sub">Suivi en ligne actif</div>
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="card-head">
            <h3>Recommandations Smart Academic Advisor</h3>
            <a routerLink="/app/advisor" class="btn btn-sm btn-outline">Détails</a>
          </div>
          @if (alerts().length === 0) {
            <p class="empty-state">Aucune alerte active. Votre parcours est sur la bonne voie.</p>
          } @else {
            @for (a of alerts(); track a.id) {
              <div class="alert-box" [class.critical]="a.riskLevel === 'CRITICAL'">
                <span class="badge" [class]="a.riskLevel === 'CRITICAL' ? 'badge-red' : 'badge-orange'">
                  {{ a.riskLevel | frLabel }} · {{ a.ruleCode }}
                </span>
                <p>{{ a.reason }}</p>
                <small>Conseil : {{ a.recommendation }}</small>
              </div>
            }
          }
        </div>

        <div class="card">
          <div class="card-head">
            <h3>Prochains cours (Emploi du temps)</h3>
            <a routerLink="/app/academic" class="btn btn-sm btn-outline">Voir tout</a>
          </div>
          @if (schedules().length === 0) {
            <p class="empty-state">Aucun créneau publié pour votre classe.</p>
          } @else {
            @for (s of schedules(); track s.id) {
              <div class="list-row">
                <div>
                  <strong>{{ s.course?.code }} — {{ s.course?.title }}</strong>
                  <div class="sub">{{ s.dayOfWeek | frLabel }} · {{ s.startTime }} - {{ s.endTime }} · Salle {{ s.room?.code }}</div>
                </div>
                <span class="badge badge-blue">{{ s.teacher?.user?.lastName }}</span>
              </div>
            }
          }
        </div>
      </div>

      <div class="grid-2" style="margin-top:1.25rem;">
        <div class="card">
          <div class="card-head">
            <h3>Prochains rendez-vous</h3>
            <a routerLink="/app/appointments" class="btn btn-sm btn-outline">Réserver</a>
          </div>
          @if (appointments().length === 0) {
            <p class="empty-state">Aucun rendez-vous programmé.</p>
          } @else {
            @for (ap of appointments().slice(0, 4); track ap.id) {
              <div class="list-row">
                <div>
                  <strong>{{ ap.subject }}</strong>
                  <div class="sub">{{ ap.startTime | date:'dd/MM/yyyy HH:mm' }} · Avec {{ ap.staffUser?.fullName }}</div>
                </div>
                <span class="badge" [class]="ap.status === 'CONFIRMED' ? 'badge-green' : ap.status === 'REJECTED' || ap.status === 'CANCELLED' ? 'badge-red' : 'badge-blue'">
                  {{ ap.status | frLabel }}
                </span>
              </div>
            }
          }
        </div>

        <div class="card">
          <div class="card-head">
            <h3>Demandes administratives récentes</h3>
            <a routerLink="/app/requests" class="btn btn-sm btn-outline">Gérer</a>
          </div>
          @if (requests().length === 0) {
            <p class="empty-state">Aucune demande soumise.</p>
          } @else {
            @for (r of requests().slice(0, 4); track r.id) {
              <div class="list-row">
                <div>
                  <strong>{{ r.referenceNumber }} · {{ r.requestType | frLabel }}</strong>
                  <div class="sub">{{ r.description }}</div>
                </div>
                <span class="badge" [class]="r.status === 'APPROVED' ? 'badge-green' : r.status === 'REJECTED' ? 'badge-red' : 'badge-orange'">
                  {{ r.status | frLabel }}
                </span>
              </div>
            }
          }
        </div>
      </div>
    }

    @if (showBulletinModal() && record()) {
      <div class="modal-backdrop" (click)="showBulletinModal.set(false)">
        <div class="modal-card" style="max-width:700px;" (click)="$event.stopPropagation()">
          <div class="bulletin-sheet">
            <div class="bulletin-header">
              <div>
                <div class="univ-name">UNIVERSITÉ UNISMART · SCOLARITÉ CENTRALE</div>
                <h3>Relevé de Notes &amp; Synthèse Académique</h3>
              </div>
              <span class="badge badge-blue">{{ auth.session()?.studentNumber }}</span>
            </div>
            <div class="bulletin-meta">
              <div><strong>Étudiant :</strong> {{ auth.session()?.fullName }}</div>
              <div><strong>Classe :</strong> {{ auth.session()?.className || '—' }}</div>
              <div><strong>Moyenne générale :</strong> {{ (record()?.overallAverage ?? 0) | number:'1.2-2' }} / 20 ({{ mention() }})</div>
              <div><strong>Crédits validés :</strong> {{ record()?.validatedCredits ?? 0 }} ECTS</div>
            </div>
            <table class="data-table" style="margin-top:1rem;">
              <thead><tr><th>Code</th><th>Matière</th><th>Crédits</th><th>Moyenne</th><th>Décision</th></tr></thead>
              <tbody>
                @for (ca of record()?.courseAverages || []; track ca.courseCode) {
                  <tr>
                    <td><code>{{ ca.courseCode }}</code></td>
                    <td>{{ ca.courseTitle }}</td>
                    <td>{{ ca.credits }}</td>
                    <td><strong>{{ ca.average | number:'1.2-2' }} / 20</strong></td>
                    <td><span class="badge" [class]="ca.average >= 10 ? 'badge-green' : 'badge-red'">{{ ca.average >= 10 ? 'Validée' : 'À rattraper' }}</span></td>
                  </tr>
                }
              </tbody>
            </table>
            <div class="bulletin-foot">
              <span>Document généré via UniSmart SOA · {{ today | date:'dd/MM/yyyy' }}</span>
              <span>Direction des Études</span>
            </div>
          </div>
          <div class="row-actions no-print" style="justify-content:flex-end;margin-top:1rem;">
            <button type="button" class="btn btn-outline" (click)="showBulletinModal.set(false)">Fermer</button>
            <button type="button" class="btn btn-primary" (click)="printDoc()">Imprimer / PDF</button>
          </div>
        </div>
      </div>
    }
  `,
  styles: [`
    .welcome-banner { display: flex; justify-content: space-between; align-items: center; gap: 1rem; flex-wrap: wrap; margin-bottom: 1.25rem; }
    .welcome-banner p { margin: 0.25rem 0 0; color: var(--text-muted); }
    .welcome-actions { display: flex; gap: 0.6rem; flex-wrap: wrap; }
    .kpi-head { display: flex; justify-content: space-between; align-items: center; gap: 0.5rem; }
    .gpa-track { height: 7px; background: var(--bg-muted); border-radius: 999px; overflow: hidden; margin: 0.45rem 0; }
    .gpa-fill { height: 100%; border-radius: 999px; transition: width 0.35s ease; }
    .card-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem; }
    .alert-box { padding: 0.85rem; border-radius: 10px; border: 1px solid #fde68a; background: #fffbeb; margin-bottom: 0.75rem; }
    .alert-box.critical { border-color: #fecaca; background: #fef2f2; }
    .alert-box p { margin: 0.45rem 0 0.25rem; font-size: 0.88rem; font-weight: 500; }
    .list-row { display: flex; justify-content: space-between; align-items: center; padding: 0.65rem 0; border-bottom: 1px solid var(--border); gap: 0.75rem; }
    .list-row:last-child { border-bottom: none; }
    .sub { font-size: 0.8rem; color: var(--text-muted); }
    .bulletin-sheet { border: 1px solid var(--border); border-radius: 10px; padding: 1.25rem; background: #fff; }
    .bulletin-header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid var(--navy-900); padding-bottom: 0.75rem; margin-bottom: 0.85rem; }
    .univ-name { font-size: 0.72rem; font-weight: 700; letter-spacing: 0.06em; color: var(--blue-600); margin-bottom: 0.2rem; }
    .bulletin-meta { display: grid; grid-template-columns: 1fr 1fr; gap: 0.45rem 1rem; font-size: 0.86rem; }
    .bulletin-foot { display: flex; justify-content: space-between; margin-top: 1.25rem; padding-top: 0.75rem; border-top: 1px solid var(--border); font-size: 0.78rem; color: var(--text-muted); }
  `]
})
export class StudentDashboardComponent implements OnInit {
  readonly auth = inject(AuthService);
  private readonly api = inject(ApiService);

  readonly loading = signal(true);
  readonly record = signal<any>(null);
  readonly alerts = signal<any[]>([]);
  readonly schedules = signal<any[]>([]);
  readonly appointments = signal<any[]>([]);
  readonly requests = signal<any[]>([]);
  readonly showBulletinModal = signal(false);
  readonly today = new Date();

  readonly gpaPct = computed(() => Math.min(100, Math.max(0, ((this.record()?.overallAverage ?? 0) / 20) * 100)));
  readonly mention = computed(() => {
    const avg = this.record()?.overallAverage ?? 0;
    if (avg >= 16) return 'Très Bien';
    if (avg >= 14) return 'Bien';
    if (avg >= 12) return 'Assez Bien';
    if (avg >= 10) return 'Passable';
    return 'À renforcer';
  });
  readonly mentionBadge = computed(() => {
    const avg = this.record()?.overallAverage ?? 0;
    if (avg >= 14) return 'badge-green';
    if (avg >= 10) return 'badge-blue';
    return 'badge-orange';
  });
  readonly gpaColor = computed(() => {
    const avg = this.record()?.overallAverage ?? 0;
    if (avg >= 14) return '#16a34a';
    if (avg >= 10) return '#2563eb';
    return '#d97706';
  });

  ngOnInit(): void {
    const sid = this.auth.session()?.studentId;
    const cid = this.auth.session()?.classId;
    if (!sid) {
      this.loading.set(false);
      return;
    }
    this.api.getStudentRecord(sid).subscribe({
      next: r => {
        this.record.set(r);
        this.alerts.set((r.alerts || []).filter((a: any) => !a.resolved));
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
    if (cid) {
      this.api.listSchedules(cid).subscribe({ next: s => this.schedules.set(s), error: () => {} });
    }
    this.api.listAppointments(sid).subscribe({ next: a => this.appointments.set(a), error: () => {} });
    this.api.listAdminRequests(sid).subscribe({ next: rq => this.requests.set(rq), error: () => {} });
  }

  printDoc(): void {
    window.print();
  }
}
