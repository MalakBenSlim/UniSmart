package edu.unismart.service;

import edu.unismart.exception.BadRequestException;
import edu.unismart.exception.ResourceNotFoundException;
import edu.unismart.model.AdministrativeRequest;
import edu.unismart.model.Student;
import edu.unismart.model.User;
import edu.unismart.model.enums.NotificationType;
import edu.unismart.model.enums.RequestStatus;
import edu.unismart.model.enums.RequestType;
import edu.unismart.repository.OperationsRepository;
import edu.unismart.repository.StudentRepository;
import edu.unismart.repository.UserRepository;
import java.util.List;

public class AdministrativeRequestService {

    private final OperationsRepository opsRepo = new OperationsRepository();
    private final StudentRepository studentRepo = new StudentRepository();
    private final UserRepository userRepo = new UserRepository();
    private final NotificationService notificationService = new NotificationService();

    public AdministrativeRequest submitRequest(Long studentUserId, RequestType type, String description) {
        if (type == null || description == null || description.isBlank()) {
            throw new BadRequestException("Le type et la description de la demande sont obligatoires.");
        }
        Student student = studentRepo.findByUserId(studentUserId)
                .orElseThrow(() -> new ResourceNotFoundException("Profil étudiant introuvable."));

        AdministrativeRequest req = new AdministrativeRequest();
        req.setReferenceNumber("REQ-2026-" + String.format("%04d", System.currentTimeMillis() % 10000));
        req.setStudent(student);
        req.setRequestType(type);
        req.setDescription(description.trim());
        req.setStatus(RequestStatus.PENDING);

        return opsRepo.saveAdministrativeRequest(req);
    }

    public AdministrativeRequest processRequest(Long requestId, Long staffUserId, RequestStatus newStatus, String comment) {
        if (newStatus == null) {
            throw new BadRequestException("Le nouveau statut est obligatoire.");
        }
        if (newStatus == RequestStatus.REJECTED && (comment == null || comment.isBlank())) {
            throw new BadRequestException("Un motif explicatif est obligatoire en cas de refus.");
        }
        AdministrativeRequest req = opsRepo.findAdministrativeRequestById(requestId)
                .orElseThrow(() -> new ResourceNotFoundException("Demande administrative introuvable : " + requestId));
        User staff = userRepo.findById(staffUserId)
                .orElseThrow(() -> new ResourceNotFoundException("Responsable introuvable."));

        req.setStatus(newStatus);
        req.setAdminComment(comment);
        req.setProcessedByUser(staff);
        AdministrativeRequest saved = opsRepo.saveAdministrativeRequest(req);

        notificationService.notifyUser(
                req.getStudent().getUser().getId(),
                "Mise à jour demande " + req.getReferenceNumber(),
                "Votre demande est passée au statut : " + newStatus.name()
                        + (comment != null && !comment.isBlank() ? " (" + comment + ")" : ""),
                NotificationType.REQUEST
        );
        return saved;
    }

    public List<AdministrativeRequest> listRequests(RequestStatus status, Long studentId) {
        if (studentId != null) {
            return opsRepo.findAdministrativeRequestsByStudent(studentId);
        }
        return opsRepo.findAllAdministrativeRequests(status);
    }
}
