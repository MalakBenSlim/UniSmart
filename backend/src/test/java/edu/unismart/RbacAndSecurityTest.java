package edu.unismart;

import edu.unismart.config.AppBootstrapListener;
import edu.unismart.config.GlobalExceptionMapper;
import edu.unismart.config.JpaUtil;
import edu.unismart.exception.ConflictException;
import edu.unismart.model.enums.RoleName;
import edu.unismart.rest.StudentResource;
import edu.unismart.security.AuthFilter;
import edu.unismart.security.AuthPrincipal;
import edu.unismart.security.JwtService;
import edu.unismart.security.RbacFilter;
import edu.unismart.service.AcademicManagementService;
import edu.unismart.service.AuthService;
import jakarta.ws.rs.container.ContainerRequestContext;
import jakarta.ws.rs.container.ResourceInfo;
import jakarta.ws.rs.core.HttpHeaders;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.core.SecurityContext;
import org.junit.jupiter.api.*;

import java.lang.reflect.Field;
import java.lang.reflect.Method;
import java.lang.reflect.Proxy;
import java.security.Principal;
import java.util.HashMap;
import java.util.Map;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.*;

/**
 * Tests dédiés au contrôle d'accès RBAC, au filtre JWT, à la gestion d'erreurs HTTP
 * et à la cohérence des données académiques.
 */
class RbacAndSecurityTest {

    @BeforeAll
    static void initDb() {
        JpaUtil.initWithProperties(Map.of(
                "jakarta.persistence.jdbc.driver", "org.h2.Driver",
                "jakarta.persistence.jdbc.url", "jdbc:h2:mem:unismart_rbac;MODE=MySQL;DB_CLOSE_DELAY=-1",
                "jakarta.persistence.jdbc.user", "sa",
                "jakarta.persistence.jdbc.password", "",
                "hibernate.dialect", "org.hibernate.dialect.H2Dialect",
                "hibernate.hbm2ddl.auto", "create-drop"
        ));
        AppBootstrapListener.seedIfEmpty();
    }

    @AfterAll
    static void cleanup() {
        JpaUtil.shutdown();
    }

    @Test
    void testAuthFilterRejectsMissingOrInvalidBearerToken() throws Exception {
        AuthFilter filter = new AuthFilter();
        injectResourceInfo(filter, StudentResource.class, StudentResource.class.getMethod("delete", Long.class));

        Response[] aborted = new Response[1];
        ContainerRequestContext ctx = mockRequestContext("GET", null, null, r -> aborted[0] = r);
        filter.filter(ctx);

        assertNotNull(aborted[0]);
        assertEquals(401, aborted[0].getStatus());

        aborted[0] = null;
        ContainerRequestContext badTokenCtx = mockRequestContext("GET", "Bearer invalid.jwt.token", null, r -> aborted[0] = r);
        filter.filter(badTokenCtx);

        assertNotNull(aborted[0]);
        assertEquals(401, aborted[0].getStatus());
    }

    @Test
    void testRbacFilterBlocksStudentFromAdminDeleteEndpoint() throws Exception {
        RbacFilter rbac = new RbacFilter();
        injectResourceInfo(rbac, StudentResource.class, StudentResource.class.getMethod("delete", Long.class));

        AuthPrincipal studentPrincipal = new AuthPrincipal(5L, "lina.alami@unismart.edu", Set.of(RoleName.STUDENT));
        Response[] aborted = new Response[1];
        ContainerRequestContext ctx = mockRequestContext("DELETE", null, studentPrincipal, r -> aborted[0] = r);
        rbac.filter(ctx);

        assertNotNull(aborted[0]);
        assertEquals(403, aborted[0].getStatus());
    }

    @Test
    void testRbacFilterAllowsAdminOnAdminDeleteEndpoint() throws Exception {
        RbacFilter rbac = new RbacFilter();
        injectResourceInfo(rbac, StudentResource.class, StudentResource.class.getMethod("delete", Long.class));

        AuthPrincipal adminPrincipal = new AuthPrincipal(1L, "admin@unismart.edu", Set.of(RoleName.ADMIN));
        Response[] aborted = new Response[1];
        ContainerRequestContext ctx = mockRequestContext("DELETE", null, adminPrincipal, r -> aborted[0] = r);
        rbac.filter(ctx);

        assertNull(aborted[0]);
    }

    @Test
    void testGlobalExceptionMapperFormatsProperHttpStatus() {
        GlobalExceptionMapper mapper = new GlobalExceptionMapper();
        Response conflictResp = mapper.toResponse(new ConflictException("Conflit détecté"));
        assertEquals(409, conflictResp.getStatus());

        Response genericResp = mapper.toResponse(new RuntimeException("Erreur interne"));
        assertEquals(500, genericResp.getStatus());
    }

    @Test
    void testStudentRegistrationAndDataConsistency() {
        AuthService auth = new AuthService();
        Map<String, Object> reg = auth.registerStudent(
                "nouvel.etudiant@unismart.edu", "Secret123!", "Yassine", "Berrada", "+212611223344", 1L);
        assertNotNull(reg.get("token"));
        assertEquals("STUDENT", reg.get("primaryRole"));
        assertNotNull(reg.get("studentId"));

        Long studentId = Long.valueOf(reg.get("studentId").toString());
        var fetched = new AcademicManagementService().getStudentById(studentId);
        assertEquals("Yassine Berrada", fetched.getUser().getFullName());

        // Double inscription avec le même e-mail bloquée
        assertThrows(ConflictException.class, () -> auth.registerStudent(
                "nouvel.etudiant@unismart.edu", "Secret123!", "Yassine", "Berrada", null, 1L));

        // Vérification token valide
        assertNotNull(new JwtService().parseToken(reg.get("token").toString()));
    }

    private void injectResourceInfo(Object target, Class<?> clazz, Method method) throws Exception {
        ResourceInfo info = (ResourceInfo) Proxy.newProxyInstance(
                ResourceInfo.class.getClassLoader(),
                new Class[]{ResourceInfo.class},
                (proxy, m, args) -> {
                    if ("getResourceClass".equals(m.getName())) return clazz;
                    if ("getResourceMethod".equals(m.getName())) return method;
                    return null;
                });
        Field f = target.getClass().getDeclaredField("resourceInfo");
        f.setAccessible(true);
        f.set(target, info);
    }

    private ContainerRequestContext mockRequestContext(String method, String authHeader,
                                                       Principal principal, java.util.function.Consumer<Response> onAbort) {
        Map<String, SecurityContext> secHolder = new HashMap<>();
        if (principal != null) {
            secHolder.put("sc", new SecurityContext() {
                @Override public Principal getUserPrincipal() { return principal; }
                @Override public boolean isUserInRole(String role) { return false; }
                @Override public boolean isSecure() { return false; }
                @Override public String getAuthenticationScheme() { return "Bearer"; }
            });
        }
        return (ContainerRequestContext) Proxy.newProxyInstance(
                ContainerRequestContext.class.getClassLoader(),
                new Class[]{ContainerRequestContext.class},
                (proxy, m, args) -> switch (m.getName()) {
                    case "getMethod" -> method;
                    case "getHeaderString" -> HttpHeaders.AUTHORIZATION.equals(args[0]) ? authHeader : null;
                    case "getSecurityContext" -> secHolder.get("sc");
                    case "setSecurityContext" -> { secHolder.put("sc", (SecurityContext) args[0]); yield null; }
                    case "abortWith" -> { onAbort.accept((Response) args[0]); yield null; }
                    default -> null;
                });
    }
}
