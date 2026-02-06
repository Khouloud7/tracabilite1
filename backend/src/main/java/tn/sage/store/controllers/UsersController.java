package tn.sage.store.controllers;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import tn.sage.store.dtos.requests.CreateUserRequest;
import tn.sage.store.dtos.responses.UserRowResponse;
import tn.sage.store.services.UsersService;
import java.util.List;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/users")
@PreAuthorize("hasRole('ADMIN')")
public class UsersController {

    private final UsersService usersService;

    @GetMapping
    public List<UserRowResponse> list() {
        return usersService.listUsers();
    }

    @PostMapping
    public UserRowResponse create(@Valid @RequestBody CreateUserRequest req) {
        return usersService.createUser(req);
    }
}
