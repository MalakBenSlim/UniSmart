package edu.unismart.service;

import edu.unismart.exception.ForbiddenException;
import edu.unismart.exception.ResourceNotFoundException;
import edu.unismart.model.Notification;
import edu.unismart.model.User;
import edu.unismart.model.enums.NotificationType;
import edu.unismart.repository.OperationsRepository;
import edu.unismart.repository.UserRepository;
import java.util.List;

public class NotificationService {

    private final OperationsRepository opsRepo = new OperationsRepository();
    private final UserRepository userRepo = new UserRepository();

    public Notification notifyUser(Long userId, String title, String message, NotificationType type) {
        User user = userRepo.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur introuvable : " + userId));
        Notification n = new Notification();
        n.setUser(user);
        n.setTitle(title);
        n.setMessage(message);
        n.setType(type != null ? type : NotificationType.SYSTEM);
        n.setIsRead(Boolean.FALSE);
        return opsRepo.saveNotification(n);
    }

    public List<Notification> getUserNotifications(Long userId) {
        return opsRepo.findNotificationsByUser(userId);
    }

    public Notification markAsRead(Long notificationId, Long currentUserId) {
        Notification n = opsRepo.findNotificationById(notificationId)
                .orElseThrow(() -> new ResourceNotFoundException("Notification introuvable : " + notificationId));
        if (!n.getUser().getId().equals(currentUserId)) {
            throw new ForbiddenException("Vous ne pouvez modifier que vos propres notifications.");
        }
        n.setIsRead(Boolean.TRUE);
        return opsRepo.saveNotification(n);
    }
}
