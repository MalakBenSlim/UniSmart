package edu.unismart.repository;

import edu.unismart.config.JpaUtil;
import jakarta.persistence.EntityManager;
import java.util.List;
import java.util.Optional;

/**
 * DAO générique JPA fournissant les opérations CRUD de base.
 */
public class GenericRepository<T, ID> {

    private final Class<T> entityClass;

    public GenericRepository(Class<T> entityClass) {
        this.entityClass = entityClass;
    }

    public Optional<T> findById(ID id) {
        return JpaUtil.executeReadOnly(em -> Optional.ofNullable(em.find(entityClass, id)));
    }

    public List<T> findAll() {
        return JpaUtil.executeReadOnly(em ->
                em.createQuery("SELECT e FROM " + entityClass.getSimpleName() + " e ORDER BY e.id DESC", entityClass)
                        .getResultList()
        );
    }

    public T save(T entity) {
        return JpaUtil.executeInTransaction(em -> {
            em.persist(entity);
            return entity;
        });
    }

    public T update(T entity) {
        return JpaUtil.executeInTransaction(em -> em.merge(entity));
    }

    public void deleteById(ID id) {
        JpaUtil.executeVoidInTransaction(em -> {
            T found = em.find(entityClass, id);
            if (found != null) {
                em.remove(found);
            }
        });
    }

    public long count() {
        return JpaUtil.executeReadOnly(em ->
                em.createQuery("SELECT COUNT(e) FROM " + entityClass.getSimpleName() + " e", Long.class)
                        .getSingleResult()
        );
    }

    protected EntityManager em() {
        return JpaUtil.createEntityManager();
    }
}
