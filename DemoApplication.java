package com.tms.demo;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@EnableScheduling
@SpringBootApplication
public class DemoApplication {

	public static void main(String[] args) {
		
		System.out.println(
			    "JWT_SECRET available: " +
			    (System.getenv("JWT_SECRET") != null &&
			     !System.getenv("JWT_SECRET").isBlank())
			);
		SpringApplication.run(DemoApplication.class, args);
	}

}
