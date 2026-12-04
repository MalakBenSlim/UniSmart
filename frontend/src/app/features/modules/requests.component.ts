import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { AuthService } from '../../core/services/auth.service';
import { ApiService } from '../../core/services/api.service';
import { ToastService } from '../../core/services/toast.service';
import { FrLabelPipe } from '../../core/pipes/label.pipe';

@Component({
  selector: 'app-requests',
  standalone: true,
  imports: [FormsModule, DatePipe, FrLabelPipe],
  template: `
    <div class="page-head">
      <div>
        <h2>Demandes Administratives</h2>
        <p>Attestations, relevés de notes, réclamations et traitement dématérialisé.</p>
      </div>
      <div class="row-actions">
        <div class="filter-pills">
          <button type="button" class="btn btn-sm" [class]="statusFilter() === '' ? 'btn-navy' : 'btn-outline'" (click)="statusFilter.set('')">Toutes</button>
          <button type="button" class="btn btn-sm" [class]="statusFilter() === 'PENDING' ? 'btn-navy' : 'btn-outline'" (click)="statusFilter.set('PENDING')">En attente</button>
          <button type="button" class="btn btn-sm" [class]="statusFilter() === 'APPROVED' ? 'btn-navy' : 'btn-outline'" (click)="statusFilter.set('APPROVED')">Acceptées</button>
        </div>
        @if (isStudent()) {
          <button type="button" class="btn btn-primary" (click)="showModal.set(true)">+ Nouvelle demande</button>
        }
      </div>
    </div>

    <div class="card">
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr><th>Référence</th><th>Étudiant</th><th>Type</th><th>Description</th><th>Statut</th><th>Commentaire</th><th>Action</th></tr>
          </thead>
          <tbody>
            @if (filteredRequests().length === 0) {
              <tr><td colspan="7" class="empty-state">Aucune demande trouvée.</td></tr>
            } @else {
              @for (r of filteredRequests(); track r.id) {
                <tr>
                  <td><code>{{ r.referenceNumber }}</code></td>
                  <td>{{ r.student?.user?.fullName }}</td>
                  <td>{{ r.requestType | frLabel }}</td>
                  <td>{{ r.description }}<div class="sub">{{ r.createdAt | date:'dd/MM/yyyy HH:mm' }}</div></td>
                  <td>
                    <span class="badge" [class]="r.status === 'APPROVED' ? 'badge-green' : r.status === 'REJECTED' ? 'badge-red' : r.status === 'IN_PROGRESS' ? 'badge-blue' : 'badge-orange'">
                      {{ r.status | frLabel }}
                    </span>
                  </td>
                  <td>{{ r.adminComment || '—' }}</td>
                  <td>
                    <div class="row-actions">
                      @if (r.status === 'APPROVED') {
                        <button type="button" class="btn btn-sm btn-navy" (click)="viewingDoc.set(r)">Attestation</button>
                      }
                      @if (isStaff()) {
                        <button type="button" class="btn btn-sm btn-outline" (click)="openProcess(r)">Traiter</button>
                      }
                    </div>
                  </td>
                </tr>
              }
            }
          </tbody>
        </table>
      </div>
    </div>

    @if (showModal()) {
      <div class="modal-backdrop" (click)="showModal.set(false)">
        <div class="modal-card" (click)="$event.stopPropagation()">
          <h3>Soumettre une demande</h3>
          <form (ngSubmit)="submit()">
            <div class="form-group">
              <label>Type de démarche</label>
              <select class="form-control" [(ngModel)]="reqType" name="rtype">
                <option value="ENROLLMENT_CERTIFICATE">Attestation de scolarité</option>
                <option value="TRANSCRIPT">Relevé de notes</option>
                <option value="ATTENDANCE_CERTIFICATE">Certificat de présence</option>
                <option value="GRADE_APPEAL">Réclamation concernant une note</option>
                <option value="INFO_CORRECTION">Correction d'informations personnelles</option>
                <option value="OTHER">Autre demande</option>
              </select>
            </div>
            <div class="form-group"><label>Description détaillée</label><textarea class="form-control" rows="3" [(ngModel)]="reqDesc" name="rdesc" required></textarea></div>
            <div class="row-actions" style="justify-content:flex-end;">
              <button type="button" class="btn btn-outline" (click)="showModal.set(false)">Annuler</button>
              <button type="submit" class="btn btn-primary">Soumettre</button>
            </div>
          </form>
        </div>
      </div>
    }

    @if (processing()) {
      <div class="modal-backdrop" (click)="processing.set(null)">
        <div class="modal-card" (click)="$event.stopPropagation()">
          <h3>Traiter {{ processing().referenceNumber }}</h3>
          <form (ngSubmit)="saveProcess()">
            <div class="form-group">
              <label>Nouveau statut</label>
              <select class="form-control" [(ngModel)]="processStatus" name="pstatus">
                <option value="IN_PROGRESS">En cours de traitement</option>
                <option value="APPROVED">Acceptée</option>
                <option value="REJECTED">Refusée</option>
              </select>
            </div>
            <div class="form-group"><label>Commentaire administratif</label><textarea class="form-control" rows="3" [(ngModel)]="processComment" name="pcomment" placeholder="Motif ou référence document..."></textarea></div>
            <div class="row-actions" style="justify-content:flex-end;">
              <button type="button" class="btn btn-outline" (click)="processing.set(null)">Annuler</button>
              <button type="submit" class="btn btn-primary">Enregistrer</button>
            </div>
          </form>
        </div>
      </div>
    }

    @if (viewingDoc()) {
      <div class="modal-backdrop" (click)="viewingDoc.set(null)">
        <div class="modal-card" style="max-width:640px;" (click)="$event.stopPropagation()">
          <div class="official-doc">
            <div class="doc-head">
              <div>
                <div class="doc-org">UNIVERSITÉ UNISMART · SERVICE DE LA SCOLARITÉ</div>
                <h3>{{ viewingDoc().requestType | frLabel }}</h3>
              </div>
              <code>{{ viewingDoc().referenceNumber }}</code>
            </div>
            <p class="doc-body">
              La Direction des Études de l'Université <strong>UniSmart</strong> atteste par la présente que la demande
              référencée <strong>{{ viewingDoc().referenceNumber }}</strong>, soumise par
              <strong>{{ viewingDoc().student?.user?.fullName }}</strong>
              (matricule <code>{{ viewingDoc().student?.studentNumber }}</code>), a été officiellement
              <strong>acceptée et validée</strong>.
            </p>
            <div class="doc-meta">
              <div><strong>Objet :</strong> {{ viewingDoc().description }}</div>
              <div><strong>Note administrative :</strong> {{ viewingDoc().adminComment || 'Validé par le service scolarité' }}</div>
              <div><strong>Date d'émission :</strong> {{ viewingDoc().updatedAt || viewingDoc().createdAt | date:'dd/MM/yyyy' }}</div>
            </div>
            <div class="doc-stamp">
              <span>Vérifié via AcademicService SOAP</span>
              <span class="stamp-box">Cachet Officiel · UniSmart</span>
            </div>
          </div>
          <div class="row-actions no-print" style="justify-content:flex-end;margin-top:1rem;">
            <button type="button" class="btn btn-outline" (click)="viewingDoc.set(null)">Fermer</button>
            <button type="button" class="btn btn-primary" (click)="printDoc()">Imprimer / PDF</button>
          </div>
        </div>
      </div>
    }
  `,
  styles: [`
    .filter-pills { display: flex; gap: 0.4rem; flex-wrap: wrap; }
    .sub { font-size: 0.78rem; color: var(--text-muted); }
    .official-doc { border: 1px solid var(--border); border-radius: 10px; padding: 1.5rem; background: #fff; }
    .doc-head { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid var(--navy-900); padding-bottom: 0.85rem; margin-bottom: 1rem; }
    .doc-org { font-size: 0.72rem; font-weight: 700; letter-spacing: 0.06em; color: var(--blue-600); margin-bottom: 0.25rem; }
    .doc-body { font-size: 0.94rem; line-height: 1.65; color: var(--navy-800); }
    .doc-meta { background: var(--bg); border-radius: 8px; padding: 0.85rem 1rem; font-size: 0.85rem; display: flex; flex-direction: column; gap: 0.35rem; margin: 1rem 0; }
    .doc-stamp { display: flex; justify-content: space-between; align-items: center; margin-top: 1.5rem; padding-top: 0.85rem; border-top: 1px solid var(--border); font-size: 0.78rem; color: var(--text-muted); }
    .stamp-box { border: 1.5px dashed var(--blue-600); color: var(--blue-600); padding: 0.35rem 0.75rem; border-radius: 6px; font-weight: 700; }
  `]
})
export class RequestsComponent implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly api = inject(ApiService);
  private readonly toast = inject(ToastService);

  readonly requests = signal<any[]>([]);
  readonly statusFilter = signal('');
  readonly filteredRequests = computed(() => {
    const f = this.statusFilter();
    return f ? this.requests().filter(r => r.status === f) : this.requests();
  });
  readonly showModal = signal(false);
  readonly processing = signal<any>(null);
  readonly viewingDoc = signal<any>(null);

  reqType = 'ENROLLMENT_CERTIFICATE';
  reqDesc = '';
  processStatus = 'APPROVED';
  processComment = '';

  isStudent(): boolean { return this.auth.hasAnyRole(['STUDENT']); }
  isStaff(): boolean { return this.auth.hasAnyRole(['ADMIN', 'ADMIN_STAFF']); }

  ngOnInit(): void { this.load(); }

  load(): void {
    const sid = this.auth.primaryRole() === 'STUDENT' ? this.auth.session()?.studentId : undefined;
    this.api.listAdminRequests(sid).subscribe(r => this.requests.set(r));
  }

  submit(): void {
    this.api.submitAdminRequest({ requestType: this.reqType, description: this.reqDesc }).subscribe({
      next: () => {
        this.toast.success('Demande soumise.');
        this.showModal.set(false);
        this.reqDesc = '';
        this.load();
      },
      error: e => this.toast.error(e.error?.message || 'Erreur.')
    });
  }

  openProcess(r: any): void {
    this.processing.set(r);
    this.processStatus = 'APPROVED';
    this.processComment = r.adminComment || '';
  }

  saveProcess(): void {
    this.api.processAdminRequest(this.processing().id, this.processStatus, this.processComment).subscribe({
      next: () => {
        this.toast.success('Demande mise à jour.');
        this.processing.set(null);
        this.load();
      },
      error: e => this.toast.error(e.error?.message || 'Erreur lors du traitement.')
    });
  }

  printDoc(): void {
    window.print();
  }
}
