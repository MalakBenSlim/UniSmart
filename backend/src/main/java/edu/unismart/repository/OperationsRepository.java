package edu.unismart.repository;

import edu.unismart.config.JpaUtil;
import edu.unismart.model.*;
import edu.unismart.model.enums.AppointmentStatus;
import edu.unismart.model.enums.RequestStatus;
import edu.unismart.model.enums.ReservationStatus;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public class OperationsRepository {

    // --- Smart Academic Advisor ---
    public List<AcademicAlert> findAllAlerts() {
        return JpaUtil.executeReadOnly(em ->
                em.createQuery("SELECT a FROM AcademicAlert a ORDER BY a.resolved ASC, a.createdAt DESC", AcademicAlert.class)
                        .getResultList()
        );
    }

    public List<AcademicAlert> findAlertsByStudent(Long studentId) {
        return JpaUtil.executeReadOnly(em ->
                em.createQuery("SELECT a FROM AcademicAlert a WHERE a.student.id = :sid ORDER BY a.resolved ASC, a.createdAt DESC", AcademicAlert.class)
                        .setParameter("sid", studentId)
                        .getResultList()
        );
    }

    public Optional<AcademicAlert> findAlertById(Long id) {
        return JpaUtil.executeReadOnly(em -> Optional.ofNullable(em.find(AcademicAlert.class, id)));
    }

    public AcademicAlert saveAlert(AcademicAlert alert) {
        return JpaUtil.executeInTransaction(em -> {
            if (alert.getId() == null) {
                em.persist(alert);
                return alert;
            }
            return em.merge(alert);
        });
    }

    public void clearUnresolvedAlertsForStudent(Long studentId) {
        JpaUtil.executeVoidInTransaction(em ->
                em.createQuery("DELETE FROM AcademicAlert a WHERE a.student.id = :sid AND a.resolved = FALSE")
                        .setParameter("sid", studentId)
                        .executeUpdate()
        );
    }

    // --- Tutorat ---
    public List<TutorSkill> findTutorSkillsByStudent(Long studentId) {
        return JpaUtil.executeReadOnly(em ->
                em.createQuery("SELECT ts FROM TutorSkill ts WHERE ts.student.id = :sid", TutorSkill.class)
                        .setParameter("sid", studentId)
                        .getResultList()
        );
    }

    public TutorSkill saveTutorSkill(TutorSkill skill) {
        return JpaUtil.executeInTransaction(em -> {
            if (skill.getId() == null) {
                em.persist(skill);
                return skill;
            }
            return em.merge(skill);
        });
    }

    public List<TutoringRequest> findAllTutoringRequests() {
        return JpaUtil.executeReadOnly(em ->
                em.createQuery("SELECT tr FROM TutoringRequest tr ORDER BY tr.createdAt DESC", TutoringRequest.class)
                        .getResultList()
        );
    }

    public List<TutoringRequest> findTutoringRequestsByStudent(Long studentId) {
        return JpaUtil.executeReadOnly(em ->
                em.createQuery("SELECT tr FROM TutoringRequest tr WHERE tr.requesterStudent.id = :sid OR tr.tutorStudent.id = :sid ORDER BY tr.createdAt DESC", TutoringRequest.class)
                        .setParameter("sid", studentId)
                        .getResultList()
        );
    }

    public Optional<TutoringRequest> findTutoringRequestById(Long id) {
        return JpaUtil.executeReadOnly(em -> Optional.ofNullable(em.find(TutoringRequest.class, id)));
    }

    public TutoringRequest saveTutoringRequest(TutoringRequest req) {
        return JpaUtil.executeInTransaction(em -> req.getId() == null ? persist(em, req) : em.merge(req));
    }

    public List<TutoringSession> findAllTutoringSessions() {
        return JpaUtil.executeReadOnly(em ->
                em.createQuery("SELECT ts FROM TutoringSession ts ORDER BY ts.scheduledAt DESC", TutoringSession.class)
                        .getResultList()
        );
    }

    public List<TutoringSession> findTutoringSessionsByStudent(Long studentId) {
        return JpaUtil.executeReadOnly(em ->
                em.createQuery("SELECT ts FROM TutoringSession ts WHERE ts.tutoringRequest.requesterStudent.id = :sid OR ts.tutoringRequest.tutorStudent.id = :sid ORDER BY ts.scheduledAt DESC", TutoringSession.class)
                        .setParameter("sid", studentId)
                        .getResultList()
        );
    }

    public Optional<TutoringSession> findTutoringSessionById(Long id) {
        return JpaUtil.executeReadOnly(em -> Optional.ofNullable(em.find(TutoringSession.class, id)));
    }

    public TutoringSession saveTutoringSession(TutoringSession session) {
        return JpaUtil.executeInTransaction(em -> session.getId() == null ? persist(em, session) : em.merge(session));
    }

    public Double computeTutorAverageRating(Long tutorStudentId) {
        return JpaUtil.executeReadOnly(em -> {
            Double avg = em.createQuery(
                            "SELECT AVG(ts.rating) FROM TutoringSession ts WHERE ts.tutoringRequest.tutorStudent.id = :tid AND ts.rating IS NOT NULL",
                            Double.class)
                    .setParameter("tid", tutorStudentId)
                    .getSingleResult();
            return avg != null ? Math.round(avg * 100.0) / 100.0 : 0.0;
        });
    }

    // --- Demandes administratives ---
    public List<AdministrativeRequest> findAllAdministrativeRequests(RequestStatus status) {
        return JpaUtil.executeReadOnly(em -> {
            if (status == null) {
                return em.createQuery("SELECT r FROM AdministrativeRequest r ORDER BY r.createdAt DESC", AdministrativeRequest.class)
                        .getResultList();
            }
            return em.createQuery("SELECT r FROM AdministrativeRequest r WHERE r.status = :st ORDER BY r.createdAt DESC", AdministrativeRequest.class)
                    .setParameter("st", status)
                    .getResultList();
        });
    }

    public List<AdministrativeRequest> findAdministrativeRequestsByStudent(Long studentId) {
        return JpaUtil.executeReadOnly(em ->
                em.createQuery("SELECT r FROM AdministrativeRequest r WHERE r.student.id = :sid ORDER BY r.createdAt DESC", AdministrativeRequest.class)
                        .setParameter("sid", studentId)
                        .getResultList()
        );
    }

    public Optional<AdministrativeRequest> findAdministrativeRequestById(Long id) {
        return JpaUtil.executeReadOnly(em -> Optional.ofNullable(em.find(AdministrativeRequest.class, id)));
    }

    public AdministrativeRequest saveAdministrativeRequest(AdministrativeRequest req) {
        return JpaUtil.executeInTransaction(em -> req.getId() == null ? persist(em, req) : em.merge(req));
    }

    // --- Disponibilités & Rendez-vous ---
    public List<AvailabilitySlot> findAvailabilityByUser(Long userId) {
        return JpaUtil.executeReadOnly(em ->
                em.createQuery("SELECT a FROM AvailabilitySlot a WHERE a.user.id = :uid ORDER BY a.dayOfWeek ASC, a.startTime ASC", AvailabilitySlot.class)
                        .setParameter("uid", userId)
                        .getResultList()
        );
    }

    public List<AvailabilitySlot> findAllAvailabilitySlots() {
        return JpaUtil.executeReadOnly(em ->
                em.createQuery("SELECT a FROM AvailabilitySlot a ORDER BY a.user.id ASC, a.dayOfWeek ASC", AvailabilitySlot.class)
                        .getResultList()
        );
    }

    public AvailabilitySlot saveAvailabilitySlot(AvailabilitySlot slot) {
        return JpaUtil.executeInTransaction(em -> slot.getId() == null ? persist(em, slot) : em.merge(slot));
    }

    public void deleteAvailabilitySlot(Long id) {
        JpaUtil.executeVoidInTransaction(em -> {
            AvailabilitySlot a = em.find(AvailabilitySlot.class, id);
            if (a != null) em.remove(a);
        });
    }

    public List<Appointment> findAllAppointments() {
        return JpaUtil.executeReadOnly(em ->
                em.createQuery("SELECT a FROM Appointment a ORDER BY a.startTime DESC", Appointment.class).getResultList()
        );
    }

    public List<Appointment> findAppointmentsByStudent(Long studentId) {
        return JpaUtil.executeReadOnly(em ->
                em.createQuery("SELECT a FROM Appointment a WHERE a.student.id = :sid ORDER BY a.startTime DESC", Appointment.class)
                        .setParameter("sid", studentId)
                        .getResultList()
        );
    }

    public List<Appointment> findAppointmentsByStaffUser(Long staffUserId) {
        return JpaUtil.executeReadOnly(em ->
                em.createQuery("SELECT a FROM Appointment a WHERE a.staffUser.id = :uid ORDER BY a.startTime DESC", Appointment.class)
                        .setParameter("uid", staffUserId)
                        .getResultList()
        );
    }

    public Optional<Appointment> findAppointmentById(Long id) {
        return JpaUtil.executeReadOnly(em -> Optional.ofNullable(em.find(Appointment.class, id)));
    }

    public boolean hasAppointmentConflict(Long staffUserId, Long studentId, LocalDateTime start, LocalDateTime end, Long excludeId) {
        return JpaUtil.executeReadOnly(em -> {
            String jpql = "SELECT COUNT(a) FROM Appointment a WHERE (a.staffUser.id = :staffId OR a.student.id = :studentId) " +
                    "AND a.status IN (:pending, :confirmed) AND a.startTime < :endTime AND a.endTime > :startTime" +
                    (excludeId != null ? " AND a.id <> :excludeId" : "");
            var q = em.createQuery(jpql, Long.class)
                    .setParameter("staffId", staffUserId)
                    .setParameter("studentId", studentId)
                    .setParameter("pending", AppointmentStatus.PENDING)
                    .setParameter("confirmed", AppointmentStatus.CONFIRMED)
                    .setParameter("startTime", start)
                    .setParameter("endTime", end);
            if (excludeId != null) {
                q.setParameter("excludeId", excludeId);
            }
            return q.getSingleResult() > 0;
        });
    }

    public Appointment saveAppointment(Appointment appointment) {
        return JpaUtil.executeInTransaction(em -> appointment.getId() == null ? persist(em, appointment) : em.merge(appointment));
    }

    // --- Salles & Réservations ---
    public List<Room> findAllRooms() {
        return JpaUtil.executeReadOnly(em ->
                em.createQuery("SELECT r FROM Room r ORDER BY r.code ASC", Room.class).getResultList()
        );
    }

    public Optional<Room> findRoomById(Long id) {
        return JpaUtil.executeReadOnly(em -> Optional.ofNullable(em.find(Room.class, id)));
    }

    public Room saveRoom(Room room) {
        return JpaUtil.executeInTransaction(em -> room.getId() == null ? persist(em, room) : em.merge(room));
    }

    public void deleteRoom(Long id) {
        JpaUtil.executeVoidInTransaction(em -> {
            Room r = em.find(Room.class, id);
            if (r != null) em.remove(r);
        });
    }

    public List<Reservation> findAllReservations() {
        return JpaUtil.executeReadOnly(em ->
                em.createQuery("SELECT r FROM Reservation r ORDER BY r.startTime ASC", Reservation.class).getResultList()
        );
    }

    public Optional<Reservation> findReservationById(Long id) {
        return JpaUtil.executeReadOnly(em -> Optional.ofNullable(em.find(Reservation.class, id)));
    }

    public boolean hasRoomReservationConflict(Long roomId, LocalDateTime start, LocalDateTime end, Long excludeId) {
        return JpaUtil.executeReadOnly(em -> {
            String jpql = "SELECT COUNT(r) FROM Reservation r WHERE r.room.id = :roomId " +
                    "AND r.status = :confirmed AND r.startTime < :endTime AND r.endTime > :startTime" +
                    (excludeId != null ? " AND r.id <> :excludeId" : "");
            var q = em.createQuery(jpql, Long.class)
                    .setParameter("roomId", roomId)
                    .setParameter("confirmed", ReservationStatus.CONFIRMED)
                    .setParameter("startTime", start)
                    .setParameter("endTime", end);
            if (excludeId != null) {
                q.setParameter("excludeId", excludeId);
            }
            return q.getSingleResult() > 0;
        });
    }

    public Reservation saveReservation(Reservation res) {
        return JpaUtil.executeInTransaction(em -> res.getId() == null ? persist(em, res) : em.merge(res));
    }

    // --- Notifications ---
    public List<Notification> findNotificationsByUser(Long userId) {
        return JpaUtil.executeReadOnly(em ->
                em.createQuery("SELECT n FROM Notification n WHERE n.user.id = :uid ORDER BY n.createdAt DESC", Notification.class)
                        .setParameter("uid", userId)
                        .getResultList()
        );
    }

    public Optional<Notification> findNotificationById(Long id) {
        return JpaUtil.executeReadOnly(em -> Optional.ofNullable(em.find(Notification.class, id)));
    }

    public Notification saveNotification(Notification notif) {
        return JpaUtil.executeInTransaction(em -> notif.getId() == null ? persist(em, notif) : em.merge(notif));
    }

    private <T> T persist(jakarta.persistence.EntityManager em, T entity) {
        em.persist(entity);
        return entity;
    }
}
