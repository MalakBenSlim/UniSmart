package edu.unismart.service;

import edu.unismart.exception.BadRequestException;
import edu.unismart.exception.ForbiddenException;
import edu.unismart.exception.ResourceNotFoundException;
import edu.unismart.model.*;
import edu.unismart.model.enums.NotificationType;
import edu.unismart.model.enums.SessionStatus;
import edu.unismart.model.enums.TutoringStatus;
import edu.unismart.repository.AcademicRepository;
import edu.unismart.repository.OperationsRepository;
import edu.unismart.repository.StudentRepository;
import java.time.LocalDateTime;
import java.util.List;

/**
 * Service gérant le système d'entraide et de tutorat entre étudiants.
 */
public class TutoringService {

    private final StudentRepository studentRepo = new StudentRepository();
    private final AcademicRepository academicRepo = new AcademicRepository();
    private final OperationsRepository opsRepo = new OperationsRepository();
    private final NotificationService notificationService = new NotificationService();

    public Student activateTutorProfile(Long userId, String bio, List<Long> courseIds, String proficiencyNote) {
        Student student = studentRepo.findByUserId(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Profil étudiant introuvable."));
        student.setIsTutor(Boolean.TRUE);
        student.setTutorBio(bio);
        Student saved = studentRepo.update(student);

        if (courseIds != null) {
            for (Long courseId : courseIds) {
                Course course = academicRepo.findCourseById(courseId)
                        .orElseThrow(() -> new ResourceNotFoundException("Matière introuvable : " + courseId));
                TutorSkill skill = new TutorSkill();
                skill.setStudent(saved);
                skill.setCourse(course);
                skill.setProficiencyNote(proficiencyNote != null ? proficiencyNote : "Compétence validée");
                opsRepo.saveTutorSkill(skill);
            }
        }
        return saved;
    }

    public List<Student> searchTutors(Long courseId) {
        return studentRepo.findTutors(courseId);
    }

    public List<TutorSkill> getTutorSkills(Long studentId) {
        return opsRepo.findTutorSkillsByStudent(studentId);
    }

    public TutoringRequest createRequest(Long requesterUserId, Long tutorStudentId, Long courseId,
                                         String message, LocalDateTime preferredDate) {
        Student requester = studentRepo.findByUserId(requesterUserId)
                .orElseThrow(() -> new ResourceNotFoundException("Profil étudiant demandeur introuvable."));
        Student tutor = studentRepo.findById(tutorStudentId)
                .orElseThrow(() -> new ResourceNotFoundException("Tuteur introuvable : " + tutorStudentId));

        if (!Boolean.TRUE.equals(tutor.getIsTutor())) {
            throw new BadRequestException("L'étudiant sélectionné n'est pas enregistré comme tuteur.");
        }
        if (requester.getId().equals(tutor.getId())) {
            throw new BadRequestException("Vous ne pouvez pas vous envoyer une demande de tutorat à vous-même.");
        }
        Course course = academicRepo.findCourseById(courseId)
                .orElseThrow(() -> new ResourceNotFoundException("Matière introuvable : " + courseId));

        TutoringRequest req = new TutoringRequest();
        req.setRequesterStudent(requester);
        req.setTutorStudent(tutor);
        req.setCourse(course);
        req.setMessage(message);
        req.setPreferredDate(preferredDate != null ? preferredDate : LocalDateTime.now().plusDays(2));
        req.setStatus(TutoringStatus.PENDING);

        TutoringRequest saved = opsRepo.saveTutoringRequest(req);
        notificationService.notifyUser(
                tutor.getUser().getId(),
                "Nouvelle demande de tutorat",
                requester.getUser().getFullName() + " demande votre aide en " + course.getTitle(),
                NotificationType.TUTORING
        );
        return saved;
    }

    public TutoringRequest respondToRequest(Long requestId, Long tutorUserId, boolean accept,
                                            LocalDateTime scheduledAt, String location) {
        TutoringRequest req = opsRepo.findTutoringRequestById(requestId)
                .orElseThrow(() -> new ResourceNotFoundException("Demande de tutorat introuvable."));
        if (!req.getTutorStudent().getUser().getId().equals(tutorUserId)) {
            throw new ForbiddenException("Seul le tuteur destinataire peut répondre à cette demande.");
        }

        req.setStatus(accept ? TutoringStatus.ACCEPTED : TutoringStatus.REJECTED);
        TutoringRequest saved = opsRepo.saveTutoringRequest(req);

        if (accept) {
            TutoringSession session = new TutoringSession();
            session.setTutoringRequest(saved);
            session.setScheduledAt(scheduledAt != null ? scheduledAt : req.getPreferredDate());
            session.setDurationMinutes(60);
            session.setLocation(location != null && !location.isBlank() ? location : "Salle Tutorat / Visio");
            session.setStatus(SessionStatus.SCHEDULED);
            opsRepo.saveTutoringSession(session);
        }

        notificationService.notifyUser(
                req.getRequesterStudent().getUser().getId(),
                accept ? "Demande de tutorat acceptée" : "Demande de tutorat refusée",
                req.getTutorStudent().getUser().getFullName() + " a " + (accept ? "accepté" : "refusé")
                        + " votre demande en " + req.getCourse().getTitle(),
                NotificationType.TUTORING
        );
        return saved;
    }

    public TutoringSession evaluateSession(Long sessionId, Long requesterUserId, Integer rating, String feedback) {
        if (rating == null || rating < 1 || rating > 5) {
            throw new BadRequestException("La note d'évaluation doit être comprise entre 1 et 5.");
        }
        TutoringSession session = opsRepo.findTutoringSessionById(sessionId)
                .orElseThrow(() -> new ResourceNotFoundException("Séance de tutorat introuvable."));
        if (!session.getTutoringRequest().getRequesterStudent().getUser().getId().equals(requesterUserId)) {
            throw new ForbiddenException("Seul l'étudiant bénéficiaire peut évaluer cette séance.");
        }

        session.setStatus(SessionStatus.COMPLETED);
        session.setRating(rating);
        session.setFeedback(feedback);
        TutoringSession saved = opsRepo.saveTutoringSession(session);

        TutoringRequest req = session.getTutoringRequest();
        req.setStatus(TutoringStatus.COMPLETED);
        opsRepo.saveTutoringRequest(req);

        Student tutor = req.getTutorStudent();
        tutor.setTutorRatingAvg(opsRepo.computeTutorAverageRating(tutor.getId()));
        studentRepo.update(tutor);

        return saved;
    }

    public List<TutoringRequest> listRequests(Long studentId) {
        return studentId != null ? opsRepo.findTutoringRequestsByStudent(studentId) : opsRepo.findAllTutoringRequests();
    }

    public List<TutoringSession> listSessions(Long studentId) {
        return studentId != null ? opsRepo.findTutoringSessionsByStudent(studentId) : opsRepo.findAllTutoringSessions();
    }
}
