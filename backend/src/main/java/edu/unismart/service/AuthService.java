package edu.unismart.service;

import edu.unismart.config.JpaUtil;
import edu.unismart.exception.BadRequestException;
import edu.unismart.exception.ConflictException;
import edu.unismart.exception.ResourceNotFoundException;
import edu.unismart.exception.UnauthorizedException;
import edu.unismart.model.Role;
import edu.unismart.model.SchoolClass;
import edu.unismart.model.Student;
import edu.unismart.model.Teacher;
import edu.unismart.model.User;
import edu.unismart.model.enums.RoleName;
import edu.unismart.repository.AcademicRepository;
import edu.unismart.repository.StudentRepository;
import edu.unismart.repository.TeacherRepository;
import edu.unismart.repository.UserRepository;
import edu.unismart.security.JwtService;
import edu.unismart.security.PasswordHasher;
import java.time.LocalDateTime;
import java.util.*;

public class AuthService {

    private final UserRepository userRepo = new UserRepository();
    private final StudentRepository studentRepo = new StudentRepository();
    private final TeacherRepository teacherRepo = new TeacherRepository();
    private final AcademicRepository academicRepo = new AcademicRepository();
    private final JwtService jwtService = new JwtService();

    public Map<String, Object> login(String email, String password, boolean rememberMe) {
        if (email == null || email.isBlank() || password == null || password.isBlank()) {
            throw new BadRequestException("L'adresse e-mail et le mot de passe sont obligatoires.");
        }

        User user = userRepo.findByEmail(email.trim())
                .orElseThrow(() -> new UnauthorizedException("Identifiants incorrects."));

        if (!Boolean.TRUE.equals(user.getActive())) {
            throw new UnauthorizedException("Ce compte est désactivé. Contactez l'administration.");
        }
        if (!PasswordHasher.matches(password, user.getPasswordHash())) {
            throw new UnauthorizedException("Identifiants incorrects.");
        }

        Set<RoleName> roleNames = new LinkedHashSet<>();
        for (Role r : user.getRoles()) {
            roleNames.add(r.getName());
        }
        String token = jwtService.generateToken(user.getId(), user.getEmail(), roleNames, rememberMe);

        return buildAuthPayload(token, user, roleNames);
    }

    public Map<String, Object> registerStudent(String email, String password, String firstName,
                                               String lastName, String phone, Long classId) {
        if (email == null || email.isBlank() || password == null || password.length() < 6) {
            throw new BadRequestException("E-mail valide et mot de passe (min. 6 caractères) requis.");
        }
        if (userRepo.findByEmail(email.trim()).isPresent()) {
            throw new ConflictException("Un compte existe déjà avec cet e-mail.");
        }

        Role studentRole = userRepo.findRoleByName(RoleName.STUDENT)
                .orElseThrow(() -> new ResourceNotFoundException("Rôle STUDENT non initialisé."));
        SchoolClass schoolClass = (classId != null)
                ? academicRepo.findClassById(classId).orElseThrow(() -> new ResourceNotFoundException("Classe introuvable."))
                : academicRepo.findAllClasses().stream().findFirst()
                    .orElseThrow(() -> new BadRequestException("Aucune classe disponible pour l'inscription."));

        User savedUser = JpaUtil.executeInTransaction(em -> {
            User u = new User();
            u.setEmail(email.trim().toLowerCase());
            u.setPasswordHash(PasswordHasher.hash(password));
            u.setFirstName(firstName);
            u.setLastName(lastName);
            u.setPhone(phone);
            u.setActive(Boolean.TRUE);
            u.getRoles().add(em.merge(studentRole));
            em.persist(u);

            Student s = new Student();
            s.setUser(u);
            s.setStudentNumber("ETU-" + System.currentTimeMillis() % 1000000);
            s.setSchoolClass(em.merge(schoolClass));
            em.persist(s);
            return u;
        });

        Set<RoleName> roles = Set.of(RoleName.STUDENT);
        String token = jwtService.generateToken(savedUser.getId(), savedUser.getEmail(), roles, false);
        return buildAuthPayload(token, savedUser, roles);
    }

    public Map<String, Object> initiatePasswordReset(String email) {
        if (email == null || email.isBlank()) {
            throw new BadRequestException("L'adresse e-mail est requise.");
        }
        User user = userRepo.findByEmail(email.trim())
                .orElseThrow(() -> new ResourceNotFoundException("Aucun compte associé à cet e-mail."));

        String resetToken = UUID.randomUUID().toString();
        user.setResetToken(resetToken);
        user.setResetTokenExpiry(LocalDateTime.now().plusMinutes(30));
        userRepo.update(user);

        // En environnement académique sans serveur SMTP, le jeton est retourné pour test contrôlé
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("message", "Un jeton de réinitialisation valide 30 minutes a été généré.");
        result.put("resetToken", resetToken);
        return result;
    }

    public void resetPassword(String token, String newPassword) {
        if (token == null || token.isBlank() || newPassword == null || newPassword.length() < 6) {
            throw new BadRequestException("Jeton et nouveau mot de passe (min. 6 caractères) requis.");
        }
        User user = userRepo.findByResetToken(token.trim())
                .orElseThrow(() -> new BadRequestException("Jeton de réinitialisation invalide."));
        if (user.getResetTokenExpiry() == null || user.getResetTokenExpiry().isBefore(LocalDateTime.now())) {
            throw new BadRequestException("Le jeton de réinitialisation a expiré.");
        }
        user.setPasswordHash(PasswordHasher.hash(newPassword));
        user.setResetToken(null);
        user.setResetTokenExpiry(null);
        userRepo.update(user);
    }

    public Map<String, Object> getCurrentProfile(Long userId) {
        User user = userRepo.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur introuvable."));
        Set<RoleName> roles = new LinkedHashSet<>();
        user.getRoles().forEach(r -> roles.add(r.getName()));
        return buildAuthPayload(null, user, roles);
    }

    private Map<String, Object> buildAuthPayload(String token, User user, Set<RoleName> roles) {
        Map<String, Object> payload = new LinkedHashMap<>();
        if (token != null) {
            payload.put("token", token);
        }
        payload.put("userId", user.getId());
        payload.put("email", user.getEmail());
        payload.put("firstName", user.getFirstName());
        payload.put("lastName", user.getLastName());
        payload.put("fullName", user.getFullName());
        payload.put("phone", user.getPhone());
        payload.put("roles", roles.stream().map(Enum::name).toList());
        payload.put("primaryRole", roles.isEmpty() ? null : roles.iterator().next().name());

        studentRepo.findByUserId(user.getId()).ifPresent(s -> {
            payload.put("studentId", s.getId());
            payload.put("studentNumber", s.getStudentNumber());
            payload.put("isTutor", s.getIsTutor());
            payload.put("classId", s.getSchoolClass().getId());
            payload.put("className", s.getSchoolClass().getName());
        });
        teacherRepo.findByUserId(user.getId()).ifPresent(t -> {
            payload.put("teacherId", t.getId());
            payload.put("employeeCode", t.getEmployeeCode());
            payload.put("departmentName", t.getDepartment().getName());
        });
        return payload;
    }
}
