import { Pipe, PipeTransform } from '@angular/core';

const LABELS: Record<string, string> = {
  // Rôles
  ADMIN: 'Administrateur',
  TEACHER: 'Enseignant',
  STUDENT: 'Étudiant',
  ADMIN_STAFF: 'Responsable Administratif',

  // Statuts académiques
  EXCELLENT: 'Excellent',
  REGULAR: 'Régulier',
  AT_RISK: 'À risque',
  PROBATION: 'Probation',

  // Niveaux de risque Smart Advisor
  CRITICAL: 'Critique',
  HIGH: 'Élevé',
  MEDIUM: 'Modéré',
  LOW: 'Faible',

  // Types de demandes administratives
  ENROLLMENT_CERTIFICATE: 'Attestation de scolarité',
  TRANSCRIPT: 'Relevé de notes',
  ATTENDANCE_CERTIFICATE: 'Certificat de présence',
  GRADE_APPEAL: 'Réclamation de note',
  INFO_CORRECTION: 'Correction d\'informations',
  OTHER: 'Autre demande',

  // Statuts de demandes / rendez-vous / tutorat / réservations
  PENDING: 'En attente',
  IN_PROGRESS: 'En cours',
  APPROVED: 'Acceptée',
  REJECTED: 'Refusée',
  ACCEPTED: 'Acceptée',
  CONFIRMED: 'Confirmé',
  CANCELLED: 'Annulé',
  COMPLETED: 'Terminée',
  SCHEDULED: 'Planifiée',

  // Salles
  CLASSROOM: 'Salle de cours',
  LAB: 'Laboratoire',
  AMPHITHEATER: 'Amphithéâtre',
  MEETING_ROOM: 'Salle de réunion',

  // Créneaux & Jours
  APPOINTMENT: 'Rendez-vous',
  TUTORING: 'Tutorat',
  MONDAY: 'Lundi',
  TUESDAY: 'Mardi',
  WEDNESDAY: 'Mercredi',
  THURSDAY: 'Jeudi',
  FRIDAY: 'Vendredi',
  SATURDAY: 'Samedi',
  SUNDAY: 'Dimanche',

  // Évaluations
  DS: 'Devoir Surveillé',
  EXAM: 'Examen Final',
  TP: 'Travaux Pratiques',
  PROJECT: 'Projet',
  QUIZ: 'Contrôle Continu',
};

@Pipe({
  name: 'frLabel',
  standalone: true,
})
export class FrLabelPipe implements PipeTransform {
  transform(value: string | null | undefined): string {
    if (!value) {
      return '—';
    }
    return LABELS[value] ?? value;
  }
}
