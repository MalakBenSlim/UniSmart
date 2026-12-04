package edu.unismart.config;

import jakarta.persistence.EntityManager;
import jakarta.persistence.EntityManagerFactory;
import jakarta.persistence.EntityTransaction;
import jakarta.persistence.Persistence;
import java.util.Map;
import java.util.function.Consumer;
import java.util.function.Function;

/**
 * Gestionnaire centralisé du cycle de vie JPA (EntityManagerFactory / EntityManager).
 * Garantit l'ouverture, la validation transactionnelle et la fermeture des ressources.
 */
public final class JpaUtil {

    private static final String PERSISTENCE_UNIT = "unismartPU";
    private static volatile EntityManagerFactory emf;

    private JpaUtil() {
    }

    public static synchronized EntityManagerFactory getEntityManagerFactory() {
        if (emf == null || !emf.isOpen()) {
            emf = Persistence.createEntityManagerFactory(PERSISTENCE_UNIT);
        }
        return emf;
    }

    public static synchronized void initWithProperties(Map<String, Object> overrides) {
        shutdown();
        emf = Persistence.createEntityManagerFactory(PERSISTENCE_UNIT, overrides);
    }

    public static EntityManager createEntityManager() {
        return getEntityManagerFactory().createEntityManager();
    }

    public static <T> T executeReadOnly(Function<EntityManager, T> work) {
        EntityManager em = createEntityManager();
        try {
            return work.apply(em);
        } finally {
            if (em.isOpen()) {
                em.close();
            }
        }
    }

    public static <T> T executeInTransaction(Function<EntityManager, T> work) {
        EntityManager em = createEntityManager();
        EntityTransaction tx = em.getTransaction();
        try {
            tx.begin();
            T result = work.apply(em);
            tx.commit();
            return result;
        } catch (RuntimeException ex) {
            if (tx.isActive()) {
                tx.rollback();
            }
            throw ex;
        } finally {
            if (em.isOpen()) {
                em.close();
            }
        }
    }

    public static void executeVoidInTransaction(Consumer<EntityManager> work) {
        executeInTransaction(em -> {
            work.accept(em);
            return null;
        });
    }

    public static synchronized void shutdown() {
        if (emf != null && emf.isOpen()) {
            emf.close();
        }
        emf = null;
    }
}
