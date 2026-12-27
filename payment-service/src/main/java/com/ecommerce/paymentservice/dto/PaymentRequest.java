package com.ecommerce.paymentservice.dto;

import com.ecommerce.paymentservice.entity.PaymentMethod;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public record PaymentRequest(
        @NotNull(message = "Order ID is required") Long orderId,
        @NotNull(message = "User ID is required") Long userId,
        @Positive(message = "Payment amount must be greater than zero") double amount,
        @NotNull(message = "Payment method is required") PaymentMethod paymentMethod,
        boolean simulateFailure
) {}
