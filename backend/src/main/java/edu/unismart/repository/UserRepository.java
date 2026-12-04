package edu.unismart.repository;

import edu.unismart.config.JpaUtil;
import edu.unismart.model.Role;
import edu.unismart.model.User;
import edu.unismart.model.enums.RoleName;
import java.util.Optional;

public class UserRepository extends GenericRepository<User, Long> {

    public UserRepository() {
        super(User.class);
    }

    public Optional<User> findByEmail(String email) {
        return JpaUtil.executeReadOnly(em ->
                em.createQuery("SELECT u FROM User u LEFT JOIN FETCH u.roles WHERE LOWER(u.email) = LOWER(:email)", User.class)
                        .setParameter("email", email)
                        .getResultStream()
                        .findFirst()
        );
    }

    public Optional<User> findByResetToken(String token) {
        return JpaUtil.executeReadOnly(em ->
                em.createQuery("SELECT u FROM User u WHERE u.resetToken = :token", User.class)
                        .setParameter("token", token)
                        .getResultStream()
                        .findFirst()
        );
    }

    public Optional<Role> findRoleByName(RoleName roleName) {
        return JpaUtil.executeReadOnly(em ->
                em.createQuery("SELECT r FROM Role r WHERE r.name = :name", Role.class)
                        .setParameter("name", roleName)
                        .getResultStream()
                        .findFirst()
        );
    }
}
