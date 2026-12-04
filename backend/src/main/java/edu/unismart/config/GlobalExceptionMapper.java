package edu.unismart.config;

import edu.unismart.exception.ApiException;
import jakarta.ws.rs.WebApplicationException;
import jakarta.ws.rs.core.Context;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.core.UriInfo;
import jakarta.ws.rs.ext.ExceptionMapper;
import jakarta.ws.rs.ext.Provider;
import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.Map;

@Provider
public class GlobalExceptionMapper implements ExceptionMapper<Throwable> {

    @Context
    private UriInfo uriInfo;

    @Override
    public Response toResponse(Throwable ex) {
        int status = 500;
        String error = "Internal Server Error";
        String message = ex.getMessage() != null ? ex.getMessage() : "Erreur interne inattendue.";

        if (ex instanceof ApiException apiEx) {
            status = apiEx.getStatus();
            error = Response.Status.fromStatusCode(status) != null
                    ? Response.Status.fromStatusCode(status).getReasonPhrase()
                    : "Error";
        } else if (ex instanceof WebApplicationException webEx) {
            status = webEx.getResponse().getStatus();
            error = Response.Status.fromStatusCode(status) != null
                    ? Response.Status.fromStatusCode(status).getReasonPhrase()
                    : "WebApplicationException";
        } else if (ex instanceof IllegalArgumentException) {
            status = 400;
            error = "Bad Request";
        }

        Map<String, Object> body = new LinkedHashMap<>();
        body.put("timestamp", LocalDateTime.now().toString());
        body.put("status", status);
        body.put("error", error);
        body.put("message", message);
        body.put("path", uriInfo != null ? uriInfo.getPath() : "");

        return Response.status(status)
                .type(MediaType.APPLICATION_JSON)
                .entity(body)
                .build();
    }
}
