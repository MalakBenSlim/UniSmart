package edu.unismart.service;

import edu.unismart.exception.BadRequestException;
import edu.unismart.exception.ConflictException;
import edu.unismart.exception.ResourceNotFoundException;
import edu.unismart.model.Appointment;
import edu.unismart.model.AvailabilitySlot;
import edu.unismart.model.Student;
import edu.unismart.model.User;
import edu.unismart.model.enums.AppointmentStatus;
import edu.unismart.model.enums.NotificationType;
import edu.unismart.repository.OperationsRepository;
import edu.unismart.repository.StudentRepository;
import edu.unismart.repository.UserRepository;
import java.time.DayOfWeek;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;

public class AppointmentService {

    private final OperationsRepository opsRepo = new OperationsRepository();
    private final StudentRepository studentRepo = new StudentRepository();
    private final UserRepository userRepo = new UserRepository();
    private final NotificationService notificationService = new NotificationService();

    public AvailabilitySlot addAvailability(Long userId, DayOfWeek day, LocalTime start, LocalTime end, String slotType) {
        if (day == null || start == null || end == null || !end.isAfter(start)) {
            throw new BadRequestException("Créneau de disponibilité invalide (fin doit être après début).");
        }
        User user = userRepo.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur introuvable."));
        AvailabilitySlot slot = new AvailabilitySlot();
        slot.setUser(user);
        slot.setDayOfWeek(day);
        slot.setStartTime(start);
        slot.setEndTime(end);
        slot.setSlotType(slotType != null ? slotType : "APPOINTMENT");
        return opsRepo.saveAvailabilitySlot(slot);
    }

    public List<AvailabilitySlot> listAvailabilities(Long userId) {
        return userId != null ? opsRepo.findAvailabilityByUser(userId) : opsRepo.findAllAvailabilitySlots();
    }

    public void deleteAvailability(Long slotId) {
        opsRepo.deleteAvailabilitySlot(slotId);
    }

    public Appointment bookAppointment(Long studentUserId, Long staffUserId, LocalDateTime start,
                                       LocalDateTime end, String subject, String notes) {
        if (start == null || end == null || !end.isAfter(start)) {
            throw new BadRequestException("Plage horaire du rendez-vous invalide.");
        }
        if (subject == null || subject.isBlank()) {
            throw new BadRequestException("L'objet du rendez-vous est obligatoire.");
        }

        Student student = studentRepo.findByUserId(studentUserId)
                .orElseThrow(() -> new ResourceNotFoundException("Profil étudiant introuvable."));
        User staff = userRepo.findById(staffUserId)
                .orElseThrow(() -> new ResourceNotFoundException("Interlocuteur introuvable."));

        if (opsRepo.hasAppointmentConflict(staffUserId, student.getId(), start, end, null)) {
            throw new ConflictException("Double réservation impossible : un rendez-vous existe déjà sur ce créneau.");
        }

        Appointment appt = new Appointment();
        appt.setStudent(student);
        appt.setStaffUser(staff);
        appt.setStartTime(start);
        appt.setEndTime(end);
        appt.setSubject(subject.trim());
        appt.setNotes(notes);
        appt.setStatus(AppointmentStatus.PENDING);

        Appointment saved = opsRepo.saveAppointment(appt);
        notificationService.notifyUser(
                staffUserId,
                "Nouvelle demande de rendez-vous",
                student.getUser().getFullName() + " souhaite un rendez-vous : " + subject,
                NotificationType.APPOINTMENT
        );
        return saved;
    }

    public Appointment updateAppointmentStatus(Long appointmentId, AppointmentStatus status, String notes) {
        Appointment appt = opsRepo.findAppointmentById(appointmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Rendez-vous introuvable."));
        appt.setStatus(status);
        if (notes != null) {
            appt.setNotes(notes);
        }
        Appointment saved = opsRepo.saveAppointment(appt);

        notificationService.notifyUser(
                appt.getStudent().getUser().getId(),
                "Rendez-vous " + status.name(),
                "Votre rendez-vous avec " + appt.getStaffUser().getFullName() + " est désormais : " + status.name(),
                NotificationType.APPOINTMENT
        );
        return saved;
    }

    public List<Appointment> listAppointments(Long studentId, Long staffUserId) {
        if (studentId != null) return opsRepo.findAppointmentsByStudent(studentId);
        if (staffUserId != null) return opsRepo.findAppointmentsByStaffUser(staffUserId);
        return opsRepo.findAllAppointments();
    }
}
