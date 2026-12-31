package com.bugtrackio.model;


//Defines user roles for role-based access control (RBAC).
public enum Role {
    TESTER,
    DEVELOPER,
    ADMIN;

    //Returns the Spring Security authority representation for this role.
    //return role name prefixed with "ROLE_"
    public String asAuthority() {
        return "ROLE_" + this.name();
    }
}