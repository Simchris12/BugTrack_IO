package com.bugtrackio.exception;

//Thrown when a requested domain resource cannot be found in persistence.
public class ResourceNotFoundException extends RuntimeException {

    public ResourceNotFoundException(String message) {
        super(message);
    }
}