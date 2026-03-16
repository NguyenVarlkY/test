package com.app.approval.controller; // ← PHẢI có dòng này!

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController              // ← PHẢI có
@RequestMapping("/test")     // ← prefix
public class TestController {

    @GetMapping("/hello")    // → /test/hello
    public String hello() {
        return "Hello World!";
    }

 
}