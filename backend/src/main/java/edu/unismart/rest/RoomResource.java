package edu.unismart.rest;

import edu.unismart.model.enums.RoleName;
import edu.unismart.model.enums.RoomType;
import edu.unismart.security.RolesAllowed;
import edu.unismart.service.RoomReservationService;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import java.util.Map;

@Path("/rooms")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class RoomResource {

    private final RoomReservationService roomService = new RoomReservationService();

    @GET
    public Response list() {
        return Response.ok(roomService.listRooms()).build();
    }

    @POST
    @RolesAllowed({RoleName.ADMIN, RoleName.ADMIN_STAFF})
    public Response create(Map<String, Object> body) {
        var created = roomService.createRoom(
                body.get("code").toString(),
                body.get("name").toString(),
                body.get("roomType") != null ? RoomType.valueOf(body.get("roomType").toString().toUpperCase()) : RoomType.CLASSROOM,
                Integer.valueOf(body.get("capacity").toString()),
                body.get("equipment") != null ? body.get("equipment").toString() : null
        );
        return Response.status(Response.Status.CREATED).entity(created).build();
    }

    @DELETE
    @Path("/{id}")
    @RolesAllowed({RoleName.ADMIN})
    public Response delete(@PathParam("id") Long id) {
        roomService.deleteRoom(id);
        return Response.noContent().build();
    }
}
