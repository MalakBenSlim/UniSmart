package edu.unismart.rest;

import edu.unismart.model.enums.RoleName;
import edu.unismart.security.RolesAllowed;
import edu.unismart.service.AcademicManagementService;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import java.time.DayOfWeek;
import java.time.LocalTime;
import java.util.Map;

@Path("/schedules")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class ScheduleResource {

    private final AcademicManagementService academicService = new AcademicManagementService();

    @GET
    public Response list(@QueryParam("classId") Long classId, @QueryParam("teacherId") Long teacherId) {
        return Response.ok(academicService.listSchedules(classId, teacherId)).build();
    }

    @POST
    @RolesAllowed({RoleName.ADMIN})
    public Response create(Map<String, Object> body) {
        var saved = academicService.createScheduleEntry(
                Long.valueOf(body.get("classId").toString()),
                Long.valueOf(body.get("courseId").toString()),
                Long.valueOf(body.get("teacherId").toString()),
                Long.valueOf(body.get("roomId").toString()),
                DayOfWeek.valueOf(body.get("dayOfWeek").toString().toUpperCase()),
                LocalTime.parse(body.get("startTime").toString()),
                LocalTime.parse(body.get("endTime").toString())
        );
        return Response.status(Response.Status.CREATED).entity(saved).build();
    }
}
