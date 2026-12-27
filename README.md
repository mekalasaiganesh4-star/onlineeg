# Online Shopping Microservices Application

An **Online Shopping Backend & Storefront** built with **Java 21**, **Spring Boot 3.4.3**, **Spring Cloud 2024.0.1**, **MySQL / MariaDB**, **Eureka**, **API Gateway**, **OpenFeign**, and **Docker Compose**.

## Services & Ports

| Service | Port | Database | Role |
| --- | --- | --- | --- |
| **API Gateway + Northside Store UI** | `8080` | — | Single entry point, routing, and storefront (`http://localhost:8080`) |
| **Product Service** | `8081` | `productdb` | Product catalog, search, and stock management |
| **User Service** | `8082` | `userdb` | User registration (BCrypt), login, and profile CRUD |
| **Order Service** | `8083` | `orderdb` | Order placement & OpenFeign orchestration |
| **Payment Service** | `8084` | `paymentdb` | Simulated payment processing (`UPI`, `CARD`, `COD`, refund) |
| **Eureka Server** | `8761` | — | Service discovery (`http://localhost:8761`) |

## Quick Start

1. Run `.\scripts\start-all.ps1` (or `docker compose up --build`).
2. Open **http://localhost:8080** for the **Northside Store** UI.
3. Open **http://localhost:8761** to view all registered microservices in Eureka.
