import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { AuthService } from '../../core/services/auth.service';
import { ApiService } from '../../core/services/api.service';
import { ToastService } from '../../core/services/toast.service';
import { FrLabelPipe } from '../../core/pipes/label.pipe';

@Component({
  selector: 'app-rooms',
  standalone: true,
  imports: [FormsModule, DatePipe, FrLabelPipe],
  template: `
    <div class="page-head">
      <div>
        <h2>Salles &amp; Ressources Universitaires</h2>
        <p>Consultation des équipements, calendrier des réservations et détection automatique des conflits.</p>
      </div>
      <div class="row-actions">
        @if (canManageRooms()) {
          <button type="button" class="btn btn-navy" (click)="showRoomModal.set(true)">+ Ajouter salle</button>
        }
        @if (canReserve()) {
          <button type="button" class="btn btn-primary" (click)="showResModal.set(true)">+ Réserver une salle</button>
        }
      </div>
    </div>

    <div class="rooms-grid" style="margin-bottom:1.5rem;">
      @for (r of rooms(); track r.id) {
        <div class="card">
          <div class="room-top">
            <span class="badge badge-blue">{{ r.roomType | frLabel }}</span>
            <span class="badge badge-gray">{{ r.capacity }} places</span>
          </div>
          <h3 style="margin-top:0.5rem;">{{ r.code }} — {{ r.name }}</h3>
          <p class="sub">{{ r.equipment || 'Équipement standard' }}</p>
        </div>
      }
    </div>

    <div class="card">
      <h3>Calendrier des réservations ({{ reservations().length }})</h3>
      <div class="calendar-grid" style="margin-top:1rem;">
        @if (reservations().length === 0) {
          <p class="empty-state">Aucune réservation enregistrée.</p>
        } @else {
          @for (res of reservations(); track res.id) {
            <div class="cal-slot" [class.cancelled]="res.status === 'CANCELLED'">
              <div class="cal-date">{{ res.startTime | date:'EEE dd MMM' }}</div>
              <div class="cal-time">{{ res.startTime | date:'HH:mm' }} – {{ res.endTime | date:'HH:mm' }}</div>
              <strong>{{ res.room?.code }} · {{ res.purpose }}</strong>
              <div class="sub">Par {{ res.reservedByUser?.fullName }}</div>
              <div class="cal-foot">
                <span class="badge" [class]="res.status === 'CONFIRMED' ? 'badge-green' : 'badge-red'">{{ res.status | frLabel }}</span>
                @if (canReserve() && res.status === 'CONFIRMED') {
                  <button type="button" class="btn btn-sm btn-outline" (click)="cancel(res.id)">Annuler</button>
                }
              </div>
            </div>
          }
        }
      </div>
    </div>

    @if (showResModal()) {
      <div class="modal-backdrop" (click)="showResModal.set(false)">
        <div class="modal-card" (click)="$event.stopPropagation()">
          <h3>Réserver une salle</h3>
          <form (ngSubmit)="reserve()">
            <div class="form-group">
              <label>Salle / Laboratoire</label>
              <select class="form-control" [(ngModel)]="resForm.roomId" name="rid">
                @for (r of rooms(); track r.id) { <option [value]="r.id">{{ r.code }} — {{ r.name }} ({{ r.capacity }} pl.)</option> }
              </select>
            </div>
            <div class="form-group"><label>Début</label><input class="form-control" type="datetime-local" [(ngModel)]="resForm.startTime" name="rstart" required></div>
            <div class="form-group"><label>Fin</label><input class="form-control" type="datetime-local" [(ngModel)]="resForm.endTime" name="rend" required></div>
            <div class="form-group"><label>Motif</label><input class="form-control" [(ngModel)]="resForm.purpose" name="rpurp" required placeholder="Séance TP / Soutenance..."></div>
            <div class="row-actions" style="justify-content:flex-end;">
              <button type="button" class="btn btn-outline" (click)="showResModal.set(false)">Annuler</button>
              <button type="submit" class="btn btn-primary">Confirmer</button>
            </div>
          </form>
        </div>
      </div>
    }

    @if (showRoomModal()) {
      <div class="modal-backdrop" (click)="showRoomModal.set(false)">
        <div class="modal-card" (click)="$event.stopPropagation()">
          <h3>Nouvelle salle</h3>
          <form (ngSubmit)="createRoom()">
            <div class="form-group"><label>Code</label><input class="form-control" [(ngModel)]="roomForm.code" name="rcode" required></div>
            <div class="form-group"><label>Nom</label><input class="form-control" [(ngModel)]="roomForm.name" name="rname" required></div>
            <div class="form-group">
              <label>Type</label>
              <select class="form-control" [(ngModel)]="roomForm.roomType" name="rtype">
                <option value="CLASSROOM">Salle de cours</option><option value="LAB">Laboratoire</option>
                <option value="AMPHITHEATER">Amphithéâtre</option><option value="MEETING_ROOM">Salle de réunion</option>
              </select>
            </div>
            <div class="form-group"><label>Capacité</label><input class="form-control" type="number" [(ngModel)]="roomForm.capacity" name="rcap" required></div>
            <div class="form-group"><label>Équipements</label><input class="form-control" [(ngModel)]="roomForm.equipment" name="req"></div>
            <div class="row-actions" style="justify-content:flex-end;">
              <button type="button" class="btn btn-outline" (click)="showRoomModal.set(false)">Annuler</button>
              <button type="submit" class="btn btn-navy">Créer</button>
            </div>
          </form>
        </div>
      </div>
    }
  `,
  styles: [`
    .page-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.25rem; flex-wrap: wrap; gap: 1rem; }
    .page-head p { margin: 0.25rem 0 0; color: var(--text-muted); }
    .rooms-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); gap: 1rem; }
    .room-top { display: flex; justify-content: space-between; }
    .calendar-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 1rem; }
    .cal-slot { border: 1px solid var(--border); border-left: 4px solid var(--blue-600); border-radius: 10px; padding: 0.9rem; background: var(--bg); }
    .cal-slot.cancelled { opacity: 0.65; border-left-color: var(--danger); }
    .cal-date { font-size: 0.78rem; text-transform: uppercase; font-weight: 700; color: var(--blue-600); }
    .cal-time { font-size: 0.85rem; font-weight: 600; margin-bottom: 0.35rem; }
    .cal-foot { display: flex; justify-content: space-between; align-items: center; margin-top: 0.75rem; }
    .row-actions { display: flex; gap: 0.5rem; }
    .sub { font-size: 0.78rem; color: var(--text-muted); }
  `]
})
export class RoomsComponent implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly api = inject(ApiService);
  private readonly toast = inject(ToastService);

  readonly rooms = signal<any[]>([]);
  readonly reservations = signal<any[]>([]);
  readonly showResModal = signal(false);
  readonly showRoomModal = signal(false);

  resForm: any = { roomId: 1, startTime: '2026-12-11T09:00', endTime: '2026-12-11T11:00', purpose: '' };
  roomForm: any = { code: '', name: '', roomType: 'LAB', capacity: 30, equipment: '' };

  canManageRooms(): boolean { return this.auth.hasAnyRole(['ADMIN', 'ADMIN_STAFF']); }
  canReserve(): boolean { return this.auth.hasAnyRole(['ADMIN', 'TEACHER', 'ADMIN_STAFF']); }

  ngOnInit(): void { this.load(); }

  load(): void {
    this.api.listRooms().subscribe(r => {
      this.rooms.set(r);
      if (r.length) this.resForm.roomId = r[0].id;
    });
    this.api.listReservations().subscribe(r => this.reservations.set(r));
  }

  reserve(): void {
    const start = this.resForm.startTime.length === 16 ? this.resForm.startTime + ':00' : this.resForm.startTime;
    const end = this.resForm.endTime.length === 16 ? this.resForm.endTime + ':00' : this.resForm.endTime;
    this.api.createReservation({ ...this.resForm, roomId: Number(this.resForm.roomId), startTime: start, endTime: end }).subscribe({
      next: () => {
        this.toast.success('Salle réservée.');
        this.showResModal.set(false);
        this.load();
      },
      error: e => this.toast.error(e.error?.message || 'Conflit de réservation détecté.')
    });
  }

  cancel(id: number): void {
    this.api.cancelReservation(id).subscribe({
      next: () => {
        this.toast.success('Réservation annulée.');
        this.load();
      }
    });
  }

  createRoom(): void {
    this.api.createRoom({ ...this.roomForm, capacity: Number(this.roomForm.capacity) }).subscribe({
      next: () => {
        this.toast.success('Salle créée.');
        this.showRoomModal.set(false);
        this.load();
      }
    });
  }
}
