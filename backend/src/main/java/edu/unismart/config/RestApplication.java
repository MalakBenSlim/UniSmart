package edu.unismart.config;

import edu.unismart.security.AuthFilter;
import edu.unismart.security.RbacFilter;
import org.glassfish.jersey.jackson.JacksonFeature;
import org.glassfish.jersey.server.ResourceConfig;

public class RestApplication extends ResourceConfig {

    public RestApplication() {
        packages("edu.unismart.rest");
        register(JacksonFeature.class);
        register(ObjectMapperProvider.class);
        register(CorsFilter.class);
        register(GlobalExceptionMapper.class);
        register(AuthFilter.class);
        register(RbacFilter.class);
    }
}
