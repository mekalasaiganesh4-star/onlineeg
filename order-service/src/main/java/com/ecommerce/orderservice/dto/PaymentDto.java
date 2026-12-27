package com.ecommerce.orderservice.dto;
public record PaymentDto(Long id, String transactionId, Long orderId, Long userId, double amount, String paymentMethod, String status) {}
