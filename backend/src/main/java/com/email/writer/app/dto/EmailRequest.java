package com.email.writer.app.dto;

import lombok.Data;

@Data
public class EmailRequest {
    public String emailContent;
    public String tone;
}
