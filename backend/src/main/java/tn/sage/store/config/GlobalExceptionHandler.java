package tn.sage.store.config;


import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import tn.sage.store.exceptions.ApiException;

import java.util.Map;

@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(ApiException.class)
    public ResponseEntity<?> handleApi(ApiException ex) {
        return ResponseEntity.badRequest().body(Map.of("error", ex.getMessage()));
    }
}
