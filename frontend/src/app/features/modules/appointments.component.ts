import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { AuthService } from '../../core/services/auth.service';
import { ApiService } from '../../core/services/api.service';
import { ToastService } from '../../core/services/toast.service';
import { FrLabelPipe } from '../../core/pipes/label.pipe';

@Component({
  selector: 'app-appointments',
  standalone: true,
  imports: [FormsModule, DatePipe, FrLabelPipe],
  template: `
    <div class="page-head">
      <div>
        <h2>Gestion des Rendez-vous</h2>
        <p>Consultation des disponibilités et réservation sans double créneau.</p>
      </div>
      <div class="row-actions">
        @if (!isStudent()) {
          <button type="button" class="btn btn-navy" (click)="showAvailModal.set(true)">+ Ajouter disponibilité</button>
        }
        @if (isStudent()) {
          <button type="button" class="btn btn-primary" (click)="showBookModal.set(true)">+ Réserver un rendez-vous</button>
        }
      </div>
    </div>

    <div class="grid-2">
      <div class="card">
        <h3>Disponibilités publiées ({{ availabilities().length }})</h3>
        @if (availabilities().length === 0) {
          <p class="empty-state">Aucun créneau publié.</p>
        } @else {
          @for (av of availabilities(); track av.id) {
            <div class="list-row">
              <div>
                <strong>{{ av.user?.fullName }}</strong>
                <div class="sub">{{ av.dayOfWeek | frLabel }} · {{ av.startTime }} - {{ av.endTime }}</div>
              </div>
              <span class="badge badge-blue">{{ av.slotType | frLabel }}</span>
            </div>
          }
        }
      </div>

      <div class="card">
        <h3>Rendez-vous ({{ appointments().length }})</h3>
        @if (appointments().length === 0) {
          <p class="empty-state">Aucun rendez-vous enregistré.</p>
        } @else {
          @for (ap of appointments(); track ap.id) {
            <div class="list-row">
              <div>
                <strong>{{ ap.subject }}</strong>
                <div class="sub">{{ ap.student?.user?.fullName }} ↔ {{ ap.staffUser?.fullName }} · {{ ap.startTime | date:'dd/MM/yyyy HH:mm' }}</div>
              </div>
              <div class="row-actions">
                <span class="badge" [class]="ap.status === 'CONFIRMED' ? 'badge-green' : ap.status === 'REJECTED' || ap.status === 'CANCELLED' ? 'badge-red' : 'badge-orange'">
                  {{ ap.status | frLabel }}
                </span>
                @if (!isStudent() && ap.status === 'PENDING') {
                  <button type="button" class="btn btn-sm btn-success" (click)="setStatus(ap.id, 'CONFIRMED')">Accepter</button>
                  <button type="button" class="btn btn-sm btn-danger" (click)="setStatus(ap.id, 'REJECTED')">Refuser</button>
                }
                @if (ap.status === 'PENDING' || ap.status === 'CONFIRMED') {
                  <button type="button" class="btn btn-sm btn-outline" (click)="setStatus(ap.id, 'CANCELLED')">Annuler</button>
                }
              </div>
            </div>
          }
        }
      </div>
    </div>

    @if (showBookModal()) {
      <div class="modal-backdrop" (click)="showBookModal.set(false)">
        <div class="modal-card" (click)="$event.stopPropagation()">
          <h3>Réserver un rendez-vous</h3>
          <form (ngSubmit)="book()">
            <div class="form-group">
              <label>Enseignant / Responsable administratif</label>
              <select class="form-control" [(ngModel)]="bookForm.staffUserId" name="bsid">
                @for (st of staffList(); track st.id) { <option [value]="st.id">{{ st.fullName }} ({{ st.email }})</option> }
              </select>
            </div>
            <div class="form-group"><label>Date et heure de début</label><input class="form-control" type="datetime-local" [(ngModel)]="bookForm.startTime" name="bstart" required></div>
            <div class="form-group"><label>Date et heure de fin</label><input class="form-control" type="datetime-local" [(ngModel)]="bookForm.endTime" name="bend" required></div>
            <div class="form-group"><label>Objet</label><input class="form-control" [(ngModel)]="bookForm.subject" name="bsubj" required></div>
            <div class="row-actions" style="justify-content:flex-end;">
              <button type="button" class="btn btn-outline" (click)="showBookModal.set(false)">Annuler</button>
              <button type="submit" class="btn btn-primary">Confirmer le rendez-vous</button>
            </div>
          </form>
        </div>
      </div>
    }

    @if (showAvailModal()) {
      <div class="modal-backdrop" (click)="showAvailModal.set(false)">
        <div class="modal-card" (click)="$event.stopPropagation()">
          <h3>Publier un créneau de disponibilité</h3>
          <form (ngSubmit)="addAvail()">
            <div class="form-group">
              <label>Jour</label>
              <select class="form-control" [(ngModel)]="availForm.dayOfWeek" name="aday">
                <option value="MONDAY">Lundi</option><option value="TUESDAY">Mardi</option>
                <option value="WEDNESDAY">Mercredi</option><option value="THURSDAY">Jeudi</option><option value="FRIDAY">Vendredi</option>
              </select>
            </div>
            <div class="form-group"><label>Début</label><input class="form-control" type="time" [(ngModel)]="availForm.startTime" name="astart"></div>
            <div class="form-group"><label>Fin</label><input class="form-control" type="time" [(ngModel)]="availForm.endTime" name="aend"></div>
            <div class="row-actions" style="justify-content:flex-end;">
              <button type="button" class="btn btn-outline" (click)="showAvailModal.set(false)">Annuler</button>
              <button type="submit" class="btn btn-navy">Publier</button>
            </div>
          </form>
        </div>
      </div>
    }
  `,
  styles: [`
    .page-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.25rem; flex-wrap: wrap; gap: 1rem; }
    .page-head p { margin: 0.25rem 0 0; color: var(--text-muted); }
    .list-row { display: flex; justify-content: space-between; align-items: center; padding: 0.65rem 0; border-bottom: 1px solid var(--border); gap: 0.5rem; flex-wrap: wrap; }
    .row-actions { display: flex; gap: 0.4rem; align-items: center; }
    .sub { font-size: 0.78rem; color: var(--text-muted); }
  `]
})
export class AppointmentsComponent implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly api = inject(ApiService);
  private readonly toast = inject(ToastService);

  readonly availabilities = signal<any[]>([]);
  readonly appointments = signal<any[]>([]);
  readonly staffList = signal<any[]>([]);
  readonly showBookModal = signal(false);
  readonly showAvailModal = signal(false);

  bookForm: any = { staffUserId: 3, startTime: '2026-12-10T14:00', endTime: '2026-12-10T14:30', subject: '' };
  availForm: any = { dayOfWeek: 'THURSDAY', startTime: '14:00', endTime: '16:00' };

  isStudent(): boolean { return this.auth.primaryRole() === 'STUDENT'; }

  ngOnInit(): void {
    this.api.listInterlocutors().subscribe(s => {
      this.staffList.set(s);
      if (s.length) this.bookForm.staffUserId = s[0].id;
    });
    this.load();
  }

  load(): void {
    this.api.listAvailabilities().subscribe(a => this.availabilities.set(a));
    const sid = this.isStudent() ? this.auth.session()?.studentId : undefined;
    const staffId = (!this.isStudent() && this.auth.primaryRole() !== 'ADMIN') ? this.auth.session()?.userId : undefined;
    this.api.listAppointments(sid, staffId).subscribe(a => this.appointments.set(a));
  }

  book(): void {
    const start = this.bookForm.startTime.length === 16 ? this.bookForm.startTime + ':00' : this.bookForm.startTime;
    const end = this.bookForm.endTime.length === 16 ? this.bookForm.endTime + ':00' : this.bookForm.endTime;
    this.api.bookAppointment({ ...this.bookForm, staffUserId: Number(this.bookForm.staffUserId), startTime: start, endTime: end }).subscribe({
      next: () => {
        this.toast.success('Rendez-vous demandé.');
        this.showBookModal.set(false);
        this.load();
      },
      error: e => this.toast.error(e.error?.message || 'Conflit ou erreur lors de la réservation.')
    });
  }

  addAvail(): void {
    this.api.addAvailability({
      ...this.availForm,
      startTime: this.availForm.startTime + ':00',
      endTime: this.availForm.endTime + ':00'
    }).subscribe({
      next: () => {
        this.toast.success('Disponibilité ajoutée.');
        this.showAvailModal.set(false);
        this.load();
      },
      error: e => this.toast.error(e.error?.message || 'Erreur.')
    });
  }

  setStatus(id: number, status: string): void {
    this.api.updateAppointmentStatus(id, status).subscribe({
      next: () => {
        this.toast.success('Statut mis à jour.');
        this.load();
      }
    });
  }
}
