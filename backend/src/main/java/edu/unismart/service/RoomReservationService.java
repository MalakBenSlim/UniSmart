package edu.unismart.service;

import edu.unismart.exception.BadRequestException;
import edu.unismart.exception.ConflictException;
import edu.unismart.exception.ResourceNotFoundException;
import edu.unismart.model.Course;
import edu.unismart.model.Reservation;
import edu.unismart.model.Room;
import edu.unismart.model.User;
import edu.unismart.model.enums.ReservationStatus;
import edu.unismart.model.enums.RoomType;
import edu.unismart.repository.AcademicRepository;
import edu.unismart.repository.OperationsRepository;
import edu.unismart.repository.UserRepository;
import java.time.LocalDateTime;
import java.util.List;

public class RoomReservationService {

    private final OperationsRepository opsRepo = new OperationsRepository();
    private final UserRepository userRepo = new UserRepository();
    private final AcademicRepository academicRepo = new AcademicRepository();

    public List<Room> listRooms() {
        return opsRepo.findAllRooms();
    }

    public Room createRoom(String code, String name, RoomType type, Integer capacity, String equipment) {
        if (code == null || code.isBlank() || name == null || name.isBlank() || capacity == null || capacity <= 0) {
            throw new BadRequestException("Code, nom et capacité positive requis.");
        }
        Room r = new Room();
        r.setCode(code.trim().toUpperCase());
        r.setName(name.trim());
        r.setRoomType(type != null ? type : RoomType.CLASSROOM);
        r.setCapacity(capacity);
        r.setEquipment(equipment);
        r.setAvailable(Boolean.TRUE);
        return opsRepo.saveRoom(r);
    }

    public void deleteRoom(Long id) {
        opsRepo.deleteRoom(id);
    }

    public List<Reservation> listReservations() {
        return opsRepo.findAllReservations();
    }

    public Reservation reserveRoom(Long roomId, Long userId, Long courseId,
                                   LocalDateTime start, LocalDateTime end, String purpose) {
        if (start == null || end == null || !end.isAfter(start)) {
            throw new BadRequestException("L'heure de fin doit être postérieure à l'heure de début.");
        }
        if (purpose == null || purpose.isBlank()) {
            throw new BadRequestException("Le motif de la réservation est obligatoire.");
        }

        Room room = opsRepo.findRoomById(roomId)
                .orElseThrow(() -> new ResourceNotFoundException("Salle introuvable : " + roomId));
        if (!Boolean.TRUE.equals(room.getAvailable())) {
            throw new ConflictException("Cette salle est actuellement indisponible.");
        }
        if (opsRepo.hasRoomReservationConflict(roomId, start, end, null)) {
            throw new ConflictException("Conflit de réservation : la salle " + room.getCode() + " est déjà réservée sur ce créneau.");
        }

        User user = userRepo.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur introuvable."));
        Course course = courseId != null ? academicRepo.findCourseById(courseId).orElse(null) : null;

        Reservation res = new Reservation();
        res.setRoom(room);
        res.setReservedByUser(user);
        res.setCourse(course);
        res.setStartTime(start);
        res.setEndTime(end);
        res.setPurpose(purpose.trim());
        res.setStatus(ReservationStatus.CONFIRMED);
        return opsRepo.saveReservation(res);
    }

    public Reservation cancelReservation(Long reservationId) {
        Reservation res = opsRepo.findReservationById(reservationId)
                .orElseThrow(() -> new ResourceNotFoundException("Réservation introuvable : " + reservationId));
        res.setStatus(ReservationStatus.CANCELLED);
        return opsRepo.saveReservation(res);
    }
}
