import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DatePipe, DecimalPipe } from '@angular/common';
import { AuthService } from '../../core/services/auth.service';
import { ApiService } from '../../core/services/api.service';
import { ToastService } from '../../core/services/toast.service';
import { FrLabelPipe } from '../../core/pipes/label.pipe';

@Component({
  selector: 'app-tutoring',
  standalone: true,
  imports: [FormsModule, DatePipe, DecimalPipe, FrLabelPipe],
  template: `
    <div class="page-head">
      <div>
        <h2>Student Tutoring System</h2>
        <p>Entraide par les pairs : trouvez un étudiant tuteur, planifiez et évaluez vos séances.</p>
      </div>
      @if (isStudent()) {
        <button type="button" class="btn btn-navy" (click)="showBecomeTutor.set(true)">Devenir Tuteur</button>
      }
    </div>

    <div class="card toolbar" style="margin-bottom:1.25rem;">
      <select class="form-control" style="max-width:280px" [(ngModel)]="selectedCourseId" (change)="loadTutors()">
        <option value="">Toutes les matières</option>
        @for (c of courses(); track c.id) { <option [value]="c.id">{{ c.code }} — {{ c.title }}</option> }
      </select>
      <span class="badge badge-blue">{{ tutors().length }} tuteur(s) disponible(s)</span>
    </div>

    <div class="tutors-grid" style="margin-bottom:1.5rem;">
      @for (t of tutors(); track t.id) {
        <div class="card tutor-card">
          <div class="tutor-top">
            <div>
              <strong>{{ t.user?.fullName }}</strong>
              <div class="sub">{{ t.schoolClass?.code }} · {{ t.studentNumber }}</div>
            </div>
            <span class="badge badge-green">★ {{ (t.tutorRatingAvg ?? 0) | number:'1.1-1' }}/5</span>
          </div>
          <p>{{ t.tutorBio || 'Tuteur volontaire UniSmart.' }}</p>
          @if (isStudent() && t.id !== myStudentId()) {
            <button type="button" class="btn btn-primary btn-sm" (click)="openRequestModal(t)">Demander une séance</button>
          }
        </div>
      }
    </div>

    <div class="grid-2">
      <div class="card">
        <h3>Demandes de tutorat ({{ requests().length }})</h3>
        @if (requests().length === 0) {
          <p class="empty-state">Aucune demande de tutorat.</p>
        } @else {
          @for (r of requests(); track r.id) {
            <div class="list-row">
              <div>
                <strong>{{ r.course?.code }} : {{ r.requesterStudent?.user?.fullName }} → {{ r.tutorStudent?.user?.fullName }}</strong>
                <div class="sub">{{ r.message }}</div>
              </div>
              <div class="row-actions">
                <span class="badge badge-blue">{{ r.status | frLabel }}</span>
                @if (r.status === 'PENDING' && r.tutorStudent?.id === myStudentId()) {
                  <button type="button" class="btn btn-sm btn-success" (click)="respond(r.id, true)">Accepter</button>
                  <button type="button" class="btn btn-sm btn-danger" (click)="respond(r.id, false)">Refuser</button>
                }
              </div>
            </div>
          }
        }
      </div>

      <div class="card">
        <h3>Séances &amp; Évaluations ({{ sessions().length }})</h3>
        @if (sessions().length === 0) {
          <p class="empty-state">Aucune séance planifiée.</p>
        } @else {
          @for (s of sessions(); track s.id) {
            <div class="list-row">
              <div>
                <strong>{{ s.tutoringRequest?.course?.title }}</strong>
                <div class="sub">{{ s.scheduledAt | date:'dd/MM/yyyy HH:mm' }} · {{ s.location }}</div>
              </div>
              <div class="row-actions">
                @if (s.rating) {
                  <span class="badge badge-green">Note : {{ s.rating }}/5</span>
                } @else if (s.tutoringRequest?.requesterStudent?.id === myStudentId()) {
                  <button type="button" class="btn btn-sm btn-primary" (click)="evalSession.set(s)">Évaluer</button>
                } @else {
                  <span class="badge badge-gray">{{ s.status | frLabel }}</span>
                }
              </div>
            </div>
          }
        }
      </div>
    </div>

    @if (showBecomeTutor()) {
      <div class="modal-backdrop" (click)="showBecomeTutor.set(false)">
        <div class="modal-card" (click)="$event.stopPropagation()">
          <h3>Devenir Étudiant Tuteur</h3>
          <form (ngSubmit)="submitBecomeTutor()">
            <div class="form-group"><label>Présentation / Compétences</label><textarea class="form-control" rows="3" [(ngModel)]="tutorBio" name="tbio" required></textarea></div>
            <div class="form-group">
              <label>Matière principale maîtrisée</label>
              <select class="form-control" [(ngModel)]="tutorCourseId" name="tcid">
                @for (c of courses(); track c.id) { <option [value]="c.id">{{ c.code }} - {{ c.title }}</option> }
              </select>
            </div>
            <div class="row-actions" style="justify-content:flex-end;">
              <button type="button" class="btn btn-outline" (click)="showBecomeTutor.set(false)">Annuler</button>
              <button type="submit" class="btn btn-primary">Activer mon profil tuteur</button>
            </div>
          </form>
        </div>
      </div>
    }

    @if (targetTutor()) {
      <div class="modal-backdrop" (click)="targetTutor.set(null)">
        <div class="modal-card" (click)="$event.stopPropagation()">
          <h3>Demander un tutorat à {{ targetTutor().user?.fullName }}</h3>
          <form (ngSubmit)="submitTutorRequest()">
            <div class="form-group">
              <label>Matière</label>
              <select class="form-control" [(ngModel)]="reqCourseId" name="rcid">
                @for (c of courses(); track c.id) { <option [value]="c.id">{{ c.code }} - {{ c.title }}</option> }
              </select>
            </div>
            <div class="form-group"><label>Message</label><textarea class="form-control" rows="3" [(ngModel)]="reqMessage" name="rmsg" required></textarea></div>
            <div class="row-actions" style="justify-content:flex-end;">
              <button type="button" class="btn btn-outline" (click)="targetTutor.set(null)">Annuler</button>
              <button type="submit" class="btn btn-primary">Envoyer la demande</button>
            </div>
          </form>
        </div>
      </div>
    }

    @if (evalSession()) {
      <div class="modal-backdrop" (click)="evalSession.set(null)">
        <div class="modal-card" (click)="$event.stopPropagation()">
          <h3>Évaluer la séance</h3>
          <form (ngSubmit)="submitEval()">
            <div class="form-group">
              <label>Note (1 à 5 étoiles)</label>
              <select class="form-control" [(ngModel)]="evalRating" name="erating">
                <option [value]="5">5 - Excellent</option>
                <option [value]="4">4 - Très utile</option>
                <option [value]="3">3 - Correct</option>
                <option [value]="2">2 - Moyen</option>
                <option [value]="1">1 - Insuffisant</option>
              </select>
            </div>
            <div class="form-group"><label>Commentaire</label><textarea class="form-control" [(ngModel)]="evalFeedback" name="efb"></textarea></div>
            <div class="row-actions" style="justify-content:flex-end;">
              <button type="button" class="btn btn-outline" (click)="evalSession.set(null)">Annuler</button>
              <button type="submit" class="btn btn-success">Valider l'évaluation</button>
            </div>
          </form>
        </div>
      </div>
    }
  `,
  styles: [`
    .page-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.25rem; flex-wrap: wrap; gap: 1rem; }
    .page-head p { margin: 0.25rem 0 0; color: var(--text-muted); }
    .toolbar { display: flex; gap: 1rem; align-items: center; flex-wrap: wrap; }
    .tutors-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 1rem; }
    .tutor-top { display: flex; justify-content: space-between; align-items: start; margin-bottom: 0.6rem; }
    .tutor-card p { font-size: 0.87rem; color: var(--navy-700); min-height: 40px; }
    .list-row { display: flex; justify-content: space-between; align-items: center; padding: 0.65rem 0; border-bottom: 1px solid var(--border); gap: 0.5rem; }
    .row-actions { display: flex; gap: 0.4rem; align-items: center; }
    .sub { font-size: 0.78rem; color: var(--text-muted); }
  `]
})
export class TutoringComponent implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly api = inject(ApiService);
  private readonly toast = inject(ToastService);

  readonly courses = signal<any[]>([]);
  readonly tutors = signal<any[]>([]);
  readonly requests = signal<any[]>([]);
  readonly sessions = signal<any[]>([]);

  readonly showBecomeTutor = signal(false);
  readonly targetTutor = signal<any>(null);
  readonly evalSession = signal<any>(null);

  selectedCourseId = '';
  tutorBio = '';
  tutorCourseId = 1;
  reqCourseId = 1;
  reqMessage = '';
  evalRating = 5;
  evalFeedback = '';

  isStudent(): boolean { return this.auth.hasAnyRole(['STUDENT']); }
  myStudentId(): number | undefined { return this.auth.session()?.studentId; }

  ngOnInit(): void {
    this.api.listCourses().subscribe(c => this.courses.set(c));
    this.loadTutors();
    this.loadActivity();
  }

  loadTutors(): void {
    this.api.listTutors(this.selectedCourseId ? Number(this.selectedCourseId) : undefined).subscribe(t => this.tutors.set(t));
  }

  loadActivity(): void {
    const sid = this.auth.primaryRole() === 'STUDENT' ? this.myStudentId() : undefined;
    this.api.listTutoringRequests(sid).subscribe(r => this.requests.set(r));
    this.api.listTutoringSessions(sid).subscribe(s => this.sessions.set(s));
  }

  submitBecomeTutor(): void {
    this.api.becomeTutor({ bio: this.tutorBio, courseIds: [Number(this.tutorCourseId)] }).subscribe({
      next: () => {
        this.toast.success('Votre profil tuteur est activé.');
        this.showBecomeTutor.set(false);
        this.loadTutors();
      },
      error: e => this.toast.error(e.error?.message || 'Erreur.')
    });
  }

  openRequestModal(t: any): void {
    this.targetTutor.set(t);
    this.reqMessage = '';
  }

  submitTutorRequest(): void {
    this.api.createTutoringRequest({
      tutorStudentId: this.targetTutor().id,
      courseId: Number(this.reqCourseId),
      message: this.reqMessage
    }).subscribe({
      next: () => {
        this.toast.success('Demande de tutorat envoyée.');
        this.targetTutor.set(null);
        this.loadActivity();
      },
      error: e => this.toast.error(e.error?.message || 'Erreur.')
    });
  }

  respond(id: number, accept: boolean): void {
    this.api.respondTutoringRequest(id, { accept, location: 'Salle Tutorat 2' }).subscribe({
      next: () => {
        this.toast.success(accept ? 'Demande acceptée et séance planifiée.' : 'Demande refusée.');
        this.loadActivity();
      }
    });
  }

  submitEval(): void {
    this.api.evaluateTutoringSession(this.evalSession().id, Number(this.evalRating), this.evalFeedback).subscribe({
      next: () => {
        this.toast.success('Merci pour votre évaluation !');
        this.evalSession.set(null);
        this.loadTutors();
        this.loadActivity();
      }
    });
  }
}
