import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DatePipe, DecimalPipe } from '@angular/common';
import { AuthService } from '../../core/services/auth.service';
import { ApiService } from '../../core/services/api.service';
import { ToastService } from '../../core/services/toast.service';
import { FrLabelPipe } from '../../core/pipes/label.pipe';

@Component({
  selector: 'app-academic',
  standalone: true,
  imports: [FormsModule, DatePipe, DecimalPipe, FrLabelPipe],
  template: `
    <div class="page-head">
      <div>
        <h2>Gestion Académique</h2>
        <p>Étudiants, enseignants, référentiel pédagogique, notes, absences et emplois du temps.</p>
      </div>
      <div class="tab-bar">
        <button type="button" [class.active]="tab() === 'students'" (click)="tab.set('students')">Étudiants</button>
        @if (isAdmin()) {
          <button type="button" [class.active]="tab() === 'enrollments'" (click)="tab.set('enrollments')">Inscriptions</button>
        }
        <button type="button" [class.active]="tab() === 'teachers'" (click)="tab.set('teachers')">Enseignants</button>
        <button type="button" [class.active]="tab() === 'grades'" (click)="tab.set('grades')">Notes &amp; Absences</button>
        <button type="button" [class.active]="tab() === 'catalog'" (click)="tab.set('catalog')">Départements &amp; Matières</button>
        <button type="button" [class.active]="tab() === 'schedule'" (click)="tab.set('schedule')">Emploi du temps</button>
      </div>
    </div>

    <!-- ÉTUDIANTS -->
    @if (tab() === 'students') {
      <div class="card toolbar">
        <input class="form-control" style="max-width:260px" [(ngModel)]="searchQuery" (ngModelChange)="page.set(1)"
               placeholder="Rechercher nom, matricule, email..." (keyup.enter)="loadStudents()">
        <select class="form-control" style="max-width:190px" [(ngModel)]="filterClassId" (change)="loadStudents()">
          <option value="">Toutes les classes</option>
          @for (c of classes(); track c.id) { <option [value]="c.id">{{ c.code }} - {{ c.name }}</option> }
        </select>
        <select class="form-control" style="max-width:160px" [(ngModel)]="filterLevel" (change)="loadStudents()">
          <option value="">Tous niveaux</option>
          <option value="L3">L3</option><option value="M1">M1</option><option value="M2">M2</option>
        </select>
        <button type="button" class="btn btn-outline" (click)="loadStudents()">Filtrer</button>
        @if (isAdmin()) {
          <button type="button" class="btn btn-primary" (click)="showStudentModal.set(true)">+ Nouvel étudiant</button>
        }
      </div>

      <div class="table-wrap" style="margin-top:1rem;">
        <table class="data-table">
          <thead>
            <tr><th>Matricule</th><th>Étudiant</th><th>Classe</th><th>Statut</th><th>Tuteur</th><th>Actions</th></tr>
          </thead>
          <tbody>
            @if (pagedStudents().length === 0) {
              <tr><td colspan="6" class="empty-state">Aucun étudiant trouvé.</td></tr>
            } @else {
              @for (s of pagedStudents(); track s.id) {
                <tr>
                  <td><code>{{ s.studentNumber }}</code></td>
                  <td><strong>{{ s.user?.fullName }}</strong><div class="sub">{{ s.user?.email }}</div></td>
                  <td>{{ s.schoolClass?.code }} ({{ s.schoolClass?.academicLevel }})</td>
                  <td>
                    <span class="badge" [class]="s.academicStatus === 'PROBATION' ? 'badge-red' : s.academicStatus === 'AT_RISK' ? 'badge-orange' : 'badge-green'">
                      {{ s.academicStatus | frLabel }}
                    </span>
                  </td>
                  <td>{{ s.isTutor ? 'Oui' : 'Non' }}</td>
                  <td class="row-actions">
                    <button type="button" class="btn btn-sm btn-outline" (click)="openRecord(s.id)">Dossier</button>
                    @if (isAdmin()) {
                      <button type="button" class="btn btn-sm btn-danger" (click)="confirmDeleteStudent.set(s)">Supprimer</button>
                    }
                  </td>
                </tr>
              }
            }
          </tbody>
        </table>
        <div class="pagination-bar">
          <span>Page {{ page() }} / {{ totalPages() }} ({{ students().length }} résultats)</span>
          <div class="row-actions">
            <button type="button" class="btn btn-sm btn-outline" [disabled]="page() <= 1" (click)="page.set(page() - 1)">Précédent</button>
            <button type="button" class="btn btn-sm btn-outline" [disabled]="page() >= totalPages()" (click)="page.set(page() + 1)">Suivant</button>
          </div>
        </div>
      </div>
    }

    <!-- INSCRIPTIONS -->
    @if (tab() === 'enrollments' && isAdmin()) {
      <div class="card toolbar">
        <strong>Inscriptions aux matières ({{ enrollments().length }})</strong>
        <button type="button" class="btn btn-primary" (click)="showEnrollmentModal.set(true)">+ Inscrire un étudiant</button>
      </div>
      <div class="table-wrap" style="margin-top:1rem;">
        <table class="data-table">
          <thead><tr><th>Étudiant</th><th>Matricule</th><th>Matière</th><th>Année académique</th><th>Statut</th></tr></thead>
          <tbody>
            @if (enrollments().length === 0) {
              <tr><td colspan="5" class="empty-state">Aucune inscription enregistrée.</td></tr>
            } @else {
              @for (e of enrollments(); track e.id) {
                <tr>
                  <td>{{ e.student?.user?.fullName }}</td>
                  <td><code>{{ e.student?.studentNumber }}</code></td>
                  <td>{{ e.course?.code }} — {{ e.course?.title }}</td>
                  <td>{{ e.academicYear }}</td>
                  <td><span class="badge badge-green">{{ e.status }}</span></td>
                </tr>
              }
            }
          </tbody>
        </table>
      </div>
    }

    <!-- ENSEIGNANTS -->
    @if (tab() === 'teachers') {
      <div class="card toolbar">
        <strong>Corps Enseignant ({{ teachers().length }})</strong>
        @if (isAdmin()) {
          <button type="button" class="btn btn-primary" (click)="showTeacherModal.set(true)">+ Nouvel enseignant</button>
        }
      </div>
      <div class="table-wrap" style="margin-top:1rem;">
        <table class="data-table">
          <thead><tr><th>Code</th><th>Enseignant</th><th>Grade</th><th>Spécialité</th><th>Matières attribuées</th><th>Département</th></tr></thead>
          <tbody>
            @if (teachers().length === 0) {
              <tr><td colspan="6" class="empty-state">Aucun enseignant trouvé.</td></tr>
            }
            @for (t of teachers(); track t.id) {
              <tr>
                <td><code>{{ t.employeeCode }}</code></td>
                <td><strong>{{ t.user?.fullName }}</strong><div class="sub">{{ t.user?.email }}</div></td>
                <td>{{ t.grade }}</td>
                <td>{{ t.specialization }}</td>
                <td>
                  @if (t.courses?.length) {
                    @for (course of t.courses; track course.id) {
                      <span class="badge badge-blue">{{ course.code }}</span>
                    }
                  } @else {
                    <span class="sub">Aucune matière attribuée</span>
                  }
                </td>
                <td>{{ t.department?.name }}</td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    }

    <!-- NOTES & ABSENCES -->
    @if (tab() === 'grades') {
      <div class="grid-2">
        <div class="card">
          <div class="card-head">
            <h3>Notes enregistrées ({{ grades().length }})</h3>
            @if (isAdminOrTeacher()) {
              <button type="button" class="btn btn-sm btn-primary" (click)="showGradeModal.set(true)">+ Saisir une note</button>
            }
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>Étudiant</th><th>Matière</th><th>Type</th><th>Note</th></tr></thead>
              <tbody>
                @for (g of grades().slice(0, 12); track g.id) {
                  <tr>
                    <td>{{ g.enrollment?.student?.user?.fullName }}</td>
                    <td>{{ g.enrollment?.course?.code }}</td>
                    <td><span class="badge badge-blue">{{ g.evaluationType }}</span></td>
                    <td><strong [style.color]="g.score < 10 ? 'var(--danger)' : 'var(--success)'">{{ g.score | number:'1.2-2' }}/20</strong></td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>

        <div class="card">
          <div class="card-head">
            <h3>Absences ({{ absences().length }})</h3>
            @if (isAdminOrTeacher()) {
              <button type="button" class="btn btn-sm btn-warning" (click)="showAbsenceModal.set(true)">+ Signaler absence</button>
            }
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>Étudiant</th><th>Matière</th><th>Date</th><th>Statut</th><th>Action</th></tr></thead>
              <tbody>
                @for (a of absences().slice(0, 12); track a.id) {
                  <tr>
                    <td>{{ a.student?.user?.fullName }}</td>
                    <td>{{ a.course?.code }}</td>
                    <td>{{ a.absenceDate | date:'dd/MM/yyyy' }}</td>
                    <td><span class="badge" [class]="a.justified ? 'badge-green' : 'badge-red'">{{ a.justified ? 'Justifiée' : 'Non justifiée' }}</span></td>
                    <td>
                      @if (!a.justified && isAdminOrTeacher()) {
                        <button type="button" class="btn btn-sm btn-outline" (click)="justify(a.id)">Justifier</button>
                      }
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      </div>
    }

    <!-- DÉPARTEMENTS, CLASSES, MATIÈRES -->
    @if (tab() === 'catalog') {
      <div class="grid-2">
        <div class="card">
          <div class="card-head">
            <h3>Départements ({{ departments().length }})</h3>
            @if (isAdmin()) {
              <button type="button" class="btn btn-sm btn-primary" (click)="showDeptModal.set(true)">+ Département</button>
            }
          </div>
          @for (d of departments(); track d.id) {
            <div class="list-row">
              <div><strong>{{ d.code }} — {{ d.name }}</strong><div class="sub">{{ d.description }}</div></div>
            </div>
          }
        </div>
        <div class="card">
          <div class="card-head">
            <h3>Matières ({{ courses().length }})</h3>
            @if (isAdmin()) {
              <button type="button" class="btn btn-sm btn-primary" (click)="showCourseModal.set(true)">+ Matière</button>
            }
          </div>
          @for (c of courses(); track c.id) {
            <div class="list-row">
              <div><strong>{{ c.code }} — {{ c.title }}</strong><div class="sub">Crédits : {{ c.credits }} · Coeff : {{ c.coefficient }}</div></div>
              <span class="badge badge-blue">S{{ c.semester }}</span>
            </div>
          }
        </div>
      </div>
    }

    <!-- EMPLOI DU TEMPS -->
    @if (tab() === 'schedule') {
      <div class="card">
        <h3>Emploi du temps universitaire</h3>
        <div class="table-wrap" style="margin-top:1rem;">
          <table class="data-table">
            <thead><tr><th>Jour</th><th>Horaire</th><th>Classe</th><th>Matière</th><th>Enseignant</th><th>Salle</th></tr></thead>
            <tbody>
              @for (sc of schedules(); track sc.id) {
                <tr>
                  <td><strong>{{ sc.dayOfWeek | frLabel }}</strong></td>
                  <td>{{ sc.startTime }} - {{ sc.endTime }}</td>
                  <td>{{ sc.schoolClass?.code }}</td>
                  <td>{{ sc.course?.code }} - {{ sc.course?.title }}</td>
                  <td>{{ sc.teacher?.user?.fullName }}</td>
                  <td><span class="badge badge-blue">{{ sc.room?.code }}</span></td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>
    }

    <!-- MODALE DOSSIER ÉTUDIANT -->
    @if (selectedRecord()) {
      <div class="modal-backdrop" (click)="selectedRecord.set(null)">
        <div class="modal-card" (click)="$event.stopPropagation()">
          <div class="card-head">
            <h3>Dossier : {{ selectedRecord().student?.user?.fullName }}</h3>
            <button type="button" class="btn btn-sm btn-outline" (click)="selectedRecord.set(null)">Fermer</button>
          </div>
          <p><strong>Matricule :</strong> {{ selectedRecord().student?.studentNumber }} ·
             <strong>Moyenne :</strong> {{ selectedRecord().overallAverage | number:'1.2-2' }}/20 ·
             <strong>Crédits validés :</strong> {{ selectedRecord().validatedCredits }}</p>
          @for (c of selectedRecord().courses; track c.enrollmentId) {
            <div class="list-row">
              <span>{{ c.courseCode }} — {{ c.courseTitle }}</span>
              <strong>{{ c.average !== null ? (c.average | number:'1.2-2') + '/20' : 'N/A' }}</strong>
            </div>
          }
        </div>
      </div>
    }

    <!-- MODALE CONFIRMATION SUPPRESSION ÉTUDIANT -->
    @if (confirmDeleteStudent()) {
      <div class="modal-backdrop" (click)="confirmDeleteStudent.set(null)">
        <div class="modal-card" (click)="$event.stopPropagation()">
          <h3>Confirmer la suppression</h3>
          <p>Supprimer l'étudiant <strong>{{ confirmDeleteStudent().user?.fullName }}</strong> ({{ confirmDeleteStudent().studentNumber }}) ?</p>
          <div class="row-actions" style="justify-content:flex-end;">
            <button type="button" class="btn btn-outline" (click)="confirmDeleteStudent.set(null)">Annuler</button>
            <button type="button" class="btn btn-danger" (click)="deleteStudent(confirmDeleteStudent().id)">Supprimer</button>
          </div>
        </div>
      </div>
    }

    <!-- MODALE NOUVEL ÉTUDIANT -->
    @if (showStudentModal()) {
      <div class="modal-backdrop" (click)="showStudentModal.set(false)">
        <div class="modal-card" (click)="$event.stopPropagation()">
          <h3>Ajouter un étudiant</h3>
          <form (ngSubmit)="createStudent()">
            <div class="form-group"><label>Prénom</label><input class="form-control" [(ngModel)]="newStu.firstName" name="sfn" required></div>
            <div class="form-group"><label>Nom</label><input class="form-control" [(ngModel)]="newStu.lastName" name="sln" required></div>
            <div class="form-group"><label>E-mail</label><input class="form-control" type="email" [(ngModel)]="newStu.email" name="sem" required></div>
            <div class="form-group"><label>Matricule</label><input class="form-control" [(ngModel)]="newStu.studentNumber" name="snum" placeholder="ETU-2026-201"></div>
            <div class="form-group">
              <label>Classe</label>
              <select class="form-control" [(ngModel)]="newStu.classId" name="scls">
                @for (c of classes(); track c.id) { <option [value]="c.id">{{ c.code }} - {{ c.name }}</option> }
              </select>
            </div>
            <div class="row-actions" style="justify-content:flex-end;">
              <button type="button" class="btn btn-outline" (click)="showStudentModal.set(false)">Annuler</button>
              <button type="submit" class="btn btn-primary">Enregistrer</button>
            </div>
          </form>
        </div>
      </div>
    }

    <!-- MODALE INSCRIPTION À UNE MATIÈRE -->
    @if (showEnrollmentModal()) {
      <div class="modal-backdrop" (click)="showEnrollmentModal.set(false)">
        <div class="modal-card" (click)="$event.stopPropagation()">
          <h3>Inscrire un étudiant à une matière</h3>
          <form (ngSubmit)="createEnrollment()">
            <div class="form-group">
              <label>Étudiant</label>
              <select class="form-control" [(ngModel)]="newEnrollment.studentId" name="enrollmentStudent" required>
                @for (s of students(); track s.id) {
                  <option [ngValue]="s.id">{{ s.user?.fullName }} ({{ s.studentNumber }})</option>
                }
              </select>
            </div>
            <div class="form-group">
              <label>Matière</label>
              <select class="form-control" [(ngModel)]="newEnrollment.courseId" name="enrollmentCourse" required>
                @for (c of courses(); track c.id) {
                  <option [ngValue]="c.id">{{ c.code }} — {{ c.title }}</option>
                }
              </select>
            </div>
            <div class="form-group">
              <label>Année académique</label>
              <input class="form-control" [(ngModel)]="newEnrollment.academicYear" name="enrollmentYear" required>
            </div>
            <div class="row-actions" style="justify-content:flex-end;">
              <button type="button" class="btn btn-outline" (click)="showEnrollmentModal.set(false)">Annuler</button>
              <button type="submit" class="btn btn-primary" [disabled]="!students().length || !courses().length">Inscrire</button>
            </div>
          </form>
        </div>
      </div>
    }

    <!-- MODALE NOUVELLE NOTE -->
    @if (showGradeModal()) {
      <div class="modal-backdrop" (click)="showGradeModal.set(false)">
        <div class="modal-card" (click)="$event.stopPropagation()">
          <h3>Saisir une note (déclenche Smart Advisor)</h3>
          <form (ngSubmit)="createGrade()">
            <div class="form-group">
              <label>Inscription (Étudiant / Matière)</label>
              <select class="form-control" [(ngModel)]="newGrade.enrollmentId" name="geid" required>
                @for (e of enrollments(); track e.id) {
                  <option [value]="e.id">{{ e.student?.user?.fullName }} — {{ e.course?.code }} ({{ e.course?.title }})</option>
                }
              </select>
            </div>
            <div class="form-group">
              <label>Type</label>
              <select class="form-control" [(ngModel)]="newGrade.evaluationType" name="gtype">
                <option value="DS">DS</option><option value="EXAM">EXAM</option><option value="TP">TP</option><option value="PROJECT">PROJECT</option>
              </select>
            </div>
            <div class="form-group"><label>Note (/20)</label><input class="form-control" type="number" step="0.25" min="0" max="20" [(ngModel)]="newGrade.score" name="gscore" required></div>
            <div class="form-group"><label>Pondération</label><input class="form-control" type="number" step="0.1" min="0.1" [(ngModel)]="newGrade.weight" name="gw"></div>
            <div class="row-actions" style="justify-content:flex-end;">
              <button type="button" class="btn btn-outline" (click)="showGradeModal.set(false)">Annuler</button>
              <button type="submit" class="btn btn-primary">Valider la note</button>
            </div>
          </form>
        </div>
      </div>
    }

    <!-- MODALE ABSENCE -->
    @if (showAbsenceModal()) {
      <div class="modal-backdrop" (click)="showAbsenceModal.set(false)">
        <div class="modal-card" (click)="$event.stopPropagation()">
          <h3>Enregistrer une absence</h3>
          <form (ngSubmit)="createAbsence()">
            <div class="form-group">
              <label>Étudiant</label>
              <select class="form-control" [(ngModel)]="newAbs.studentId" name="asid">
                @for (s of students(); track s.id) { <option [value]="s.id">{{ s.user?.fullName }} ({{ s.studentNumber }})</option> }
              </select>
            </div>
            <div class="form-group">
              <label>Matière</label>
              <select class="form-control" [(ngModel)]="newAbs.courseId" name="acid">
                @for (c of courses(); track c.id) { <option [value]="c.id">{{ c.code }} - {{ c.title }}</option> }
              </select>
            </div>
            <div class="form-group"><label>Durée (heures)</label><input class="form-control" type="number" min="1" [(ngModel)]="newAbs.durationHours" name="ahrs"></div>
            <div class="row-actions" style="justify-content:flex-end;">
              <button type="button" class="btn btn-outline" (click)="showAbsenceModal.set(false)">Annuler</button>
              <button type="submit" class="btn btn-warning">Enregistrer</button>
            </div>
          </form>
        </div>
      </div>
    }

    <!-- MODALE ENSEIGNANT / DÉPARTEMENT / MATIÈRE -->
    @if (showTeacherModal()) {
      <div class="modal-backdrop" (click)="showTeacherModal.set(false)">
        <div class="modal-card" (click)="$event.stopPropagation()">
          <h3>Ajouter un enseignant</h3>
          <form (ngSubmit)="createTeacher()">
            <div class="form-group"><label>Prénom</label><input class="form-control" [(ngModel)]="newTea.firstName" name="tfn" required></div>
            <div class="form-group"><label>Nom</label><input class="form-control" [(ngModel)]="newTea.lastName" name="tln" required></div>
            <div class="form-group"><label>E-mail</label><input class="form-control" type="email" [(ngModel)]="newTea.email" name="tem" required></div>
            <div class="form-group"><label>Grade</label><input class="form-control" [(ngModel)]="newTea.grade" name="tgr"></div>
            <div class="form-group"><label>Spécialité</label><input class="form-control" [(ngModel)]="newTea.specialization" name="tsp"></div>
            <div class="form-group">
              <label>Département</label>
              <select class="form-control" [(ngModel)]="newTea.departmentId" name="tdep">
                @for (d of departments(); track d.id) { <option [value]="d.id">{{ d.name }}</option> }
              </select>
            </div>
            <div class="row-actions" style="justify-content:flex-end;">
              <button type="button" class="btn btn-outline" (click)="showTeacherModal.set(false)">Annuler</button>
              <button type="submit" class="btn btn-primary">Enregistrer</button>
            </div>
          </form>
        </div>
      </div>
    }

    @if (showDeptModal()) {
      <div class="modal-backdrop" (click)="showDeptModal.set(false)">
        <div class="modal-card" (click)="$event.stopPropagation()">
          <h3>Nouveau Département</h3>
          <form (ngSubmit)="createDepartment()">
            <div class="form-group"><label>Code</label><input class="form-control" [(ngModel)]="newDept.code" name="dcode" required></div>
            <div class="form-group"><label>Nom</label><input class="form-control" [(ngModel)]="newDept.name" name="dname" required></div>
            <div class="form-group"><label>Description</label><input class="form-control" [(ngModel)]="newDept.description" name="ddesc"></div>
            <div class="row-actions" style="justify-content:flex-end;">
              <button type="button" class="btn btn-outline" (click)="showDeptModal.set(false)">Annuler</button>
              <button type="submit" class="btn btn-primary">Créer</button>
            </div>
          </form>
        </div>
      </div>
    }

    @if (showCourseModal()) {
      <div class="modal-backdrop" (click)="showCourseModal.set(false)">
        <div class="modal-card" (click)="$event.stopPropagation()">
          <h3>Nouvelle Matière</h3>
          <form (ngSubmit)="createCourse()">
            <div class="form-group"><label>Code</label><input class="form-control" [(ngModel)]="newCourse.code" name="ccode" required></div>
            <div class="form-group"><label>Intitulé</label><input class="form-control" [(ngModel)]="newCourse.title" name="ctitle" required></div>
            <div class="form-group"><label>Crédits</label><input class="form-control" type="number" [(ngModel)]="newCourse.credits" name="ccred"></div>
            <div class="form-group">
              <label>Département</label>
              <select class="form-control" [(ngModel)]="newCourse.departmentId" name="cdep">
                @for (d of departments(); track d.id) { <option [value]="d.id">{{ d.name }}</option> }
              </select>
            </div>
            <div class="row-actions" style="justify-content:flex-end;">
              <button type="button" class="btn btn-outline" (click)="showCourseModal.set(false)">Annuler</button>
              <button type="submit" class="btn btn-primary">Créer</button>
            </div>
          </form>
        </div>
      </div>
    }
  `,
  styles: [`
    .page-head { display: flex; justify-content: space-between; align-items: flex-end; gap: 1rem; flex-wrap: wrap; margin-bottom: 1.25rem; }
    .page-head p { margin: 0.25rem 0 0; color: var(--text-muted); }
    .tab-bar { display: flex; gap: 0.4rem; flex-wrap: wrap; background: #fff; padding: 0.35rem; border: 1px solid var(--border); border-radius: 10px; }
    .tab-bar button { border: none; background: transparent; padding: 0.45rem 0.85rem; border-radius: 7px; font-weight: 600; font-size: 0.82rem; color: var(--text-muted); cursor: pointer; }
    .tab-bar button.active { background: var(--navy-900); color: #fff; }
    .toolbar { display: flex; gap: 0.75rem; align-items: center; flex-wrap: wrap; justify-content: space-between; }
    .row-actions { display: flex; gap: 0.45rem; }
    .card-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.85rem; }
    .list-row { display: flex; justify-content: space-between; align-items: center; padding: 0.6rem 0; border-bottom: 1px solid var(--border); }
    .sub { font-size: 0.78rem; color: var(--text-muted); }
  `]
})
export class AcademicComponent implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly api = inject(ApiService);
  private readonly toast = inject(ToastService);

  readonly tab = signal<'students' | 'enrollments' | 'teachers' | 'grades' | 'catalog' | 'schedule'>('students');
  readonly students = signal<any[]>([]);
  readonly teachers = signal<any[]>([]);
  readonly departments = signal<any[]>([]);
  readonly classes = signal<any[]>([]);
  readonly courses = signal<any[]>([]);
  readonly enrollments = signal<any[]>([]);
  readonly grades = signal<any[]>([]);
  readonly absences = signal<any[]>([]);
  readonly schedules = signal<any[]>([]);

  readonly selectedRecord = signal<any>(null);
  readonly confirmDeleteStudent = signal<any>(null);
  readonly showStudentModal = signal(false);
  readonly showEnrollmentModal = signal(false);
  readonly showTeacherModal = signal(false);
  readonly showGradeModal = signal(false);
  readonly showAbsenceModal = signal(false);
  readonly showDeptModal = signal(false);
  readonly showCourseModal = signal(false);

  searchQuery = '';
  filterClassId = '';
  filterLevel = '';
  readonly page = signal(1);
  readonly pageSize = 6;

  readonly totalPages = computed(() => Math.max(1, Math.ceil(this.students().length / this.pageSize)));
  readonly pagedStudents = computed(() => {
    const start = (this.page() - 1) * this.pageSize;
    return this.students().slice(start, start + this.pageSize);
  });

  newStu: any = { firstName: '', lastName: '', email: '', studentNumber: '', classId: 1 };
  newEnrollment: any = { studentId: null, courseId: null, academicYear: '2025-2026' };
  newTea: any = { firstName: '', lastName: '', email: '', grade: 'Maître de Conférences', specialization: '', departmentId: 1 };
  newGrade: any = { enrollmentId: 1, evaluationType: 'EXAM', score: 12, weight: 0.5 };
  newAbs: any = { studentId: 1, courseId: 1, durationHours: 2 };
  newDept: any = { code: '', name: '', description: '' };
  newCourse: any = { code: '', title: '', credits: 4, departmentId: 1 };

  isAdmin(): boolean { return this.auth.hasAnyRole(['ADMIN']); }
  isAdminOrTeacher(): boolean { return this.auth.hasAnyRole(['ADMIN', 'TEACHER']); }

  ngOnInit(): void {
    this.api.listDepartments().subscribe({ next: d => this.departments.set(d), error: () => {} });
    this.api.listClasses().subscribe({ next: c => this.classes.set(c), error: () => {} });
    this.api.listCourses().subscribe({
      next: c => {
        this.courses.set(c);
        if (this.newEnrollment.courseId == null && c.length) this.newEnrollment.courseId = c[0].id;
      },
      error: () => this.toast.error('Impossible de charger les matières.')
    });
    this.api.listSchedules().subscribe({ next: s => this.schedules.set(s), error: () => {} });
    this.loadTeachers();

    const stuId = this.auth.primaryRole() === 'STUDENT' ? this.auth.session()?.studentId : undefined;
    if (!stuId) {
      this.loadStudents();
    }
    this.api.listEnrollments(stuId).subscribe({
      next: e => this.enrollments.set(e),
      error: () => this.toast.error('Impossible de charger les inscriptions.')
    });
    this.api.listGrades(stuId).subscribe({ next: g => this.grades.set(g), error: () => {} });
    this.api.listAbsences(stuId).subscribe({ next: a => this.absences.set(a), error: () => {} });
  }

  loadStudents(): void {
    this.api.searchStudents(
      this.searchQuery || undefined,
      this.filterClassId ? Number(this.filterClassId) : undefined,
      undefined,
      this.filterLevel || undefined
    ).subscribe({
      next: list => {
        this.students.set(list);
        if (this.newEnrollment.studentId == null && list.length) {
          this.newEnrollment.studentId = list[0].id;
        }
      },
      error: () => this.toast.error('Impossible de charger la liste des étudiants.')
    });
  }

  loadTeachers(): void {
    this.api.listTeachers().subscribe({
      next: list => this.teachers.set(list),
      error: () => this.toast.error('Impossible de charger la liste des enseignants.')
    });
  }

  openRecord(id: number): void {
    this.api.getStudentRecord(id).subscribe({ next: r => this.selectedRecord.set(r) });
  }

  createStudent(): void {
    this.api.createStudent({ ...this.newStu, classId: Number(this.newStu.classId) }).subscribe({
      next: () => {
        this.toast.success('Étudiant ajouté.');
        this.showStudentModal.set(false);
        this.loadStudents();
      },
      error: e => this.toast.error(e.error?.message || 'Erreur lors de la création.')
    });
  }

  deleteStudent(id: number): void {
    this.api.deleteStudent(id).subscribe({
      next: () => {
        this.toast.success('Étudiant supprimé.');
        this.confirmDeleteStudent.set(null);
        this.loadStudents();
      },
      error: e => this.toast.error(e.error?.message || 'Suppression refusée.')
    });
  }

  createTeacher(): void {
    this.api.createTeacher({ ...this.newTea, departmentId: Number(this.newTea.departmentId) }).subscribe({
      next: () => {
        this.toast.success('Enseignant ajouté.');
        this.showTeacherModal.set(false);
      this.loadTeachers();
      },
      error: e => this.toast.error(e.error?.message || 'Erreur.')
    });
  }

  createEnrollment(): void {
    this.api.createEnrollment({
      studentId: Number(this.newEnrollment.studentId),
      courseId: Number(this.newEnrollment.courseId),
      academicYear: this.newEnrollment.academicYear.trim()
    }).subscribe({
      next: () => {
      this.toast.success('Étudiant inscrit à la matière.');
      this.showEnrollmentModal.set(false);
      this.api.listEnrollments().subscribe({
        next: list => this.enrollments.set(list),
        error: () => this.toast.error('Inscription créée, mais la liste n’a pas pu être actualisée.')
      });
      },
      error: e => this.toast.error(e.error?.message || 'Impossible d’inscrire cet étudiant.')
    });
  }

  createGrade(): void {
    this.api.createGrade({
      ...this.newGrade,
      enrollmentId: Number(this.newGrade.enrollmentId),
      score: Number(this.newGrade.score),
      weight: Number(this.newGrade.weight)
    }).subscribe({
      next: () => {
        this.toast.success('Note enregistrée et Smart Advisor mis à jour.');
        this.showGradeModal.set(false);
        this.api.listGrades().subscribe(g => this.grades.set(g));
      },
      error: e => this.toast.error(e.error?.message || 'Erreur saisie note.')
    });
  }

  createAbsence(): void {
    this.api.createAbsence({
      ...this.newAbs,
      studentId: Number(this.newAbs.studentId),
      courseId: Number(this.newAbs.courseId),
      durationHours: Number(this.newAbs.durationHours)
    }).subscribe({
      next: () => {
        this.toast.success('Absence enregistrée.');
        this.showAbsenceModal.set(false);
        this.api.listAbsences().subscribe(a => this.absences.set(a));
      },
      error: e => this.toast.error(e.error?.message || 'Erreur.')
    });
  }

  justify(id: number): void {
    this.api.justifyAbsence(id, 'Justificatif validé').subscribe({
      next: () => {
        this.toast.success('Absence justifiée.');
        this.api.listAbsences().subscribe(a => this.absences.set(a));
      }
    });
  }

  createDepartment(): void {
    this.api.createDepartment(this.newDept).subscribe({
      next: () => {
        this.toast.success('Département créé.');
        this.showDeptModal.set(false);
        this.api.listDepartments().subscribe(d => this.departments.set(d));
      }
    });
  }

  createCourse(): void {
    this.api.createCourse({ ...this.newCourse, departmentId: Number(this.newCourse.departmentId) }).subscribe({
      next: () => {
        this.toast.success('Matière créée.');
        this.showCourseModal.set(false);
        this.api.listCourses().subscribe(c => this.courses.set(c));
      }
    });
  }
}
