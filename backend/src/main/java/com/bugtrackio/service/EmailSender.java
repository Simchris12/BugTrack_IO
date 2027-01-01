package com.bugtrackio.service;

//Abstraction for dispatching outbound notification emails.
public interface EmailSender {

    //Abstraction for dispatching outbound notification emails.
    //@param to      recipient email address
    //@param subject email subject line
    //@param body    plain-text email body
    void send(String to, String subject, String body);
}