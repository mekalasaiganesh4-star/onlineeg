package com.ecommerce.orderservice.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public record OrderRequest(
        @NotNull(message = "User ID is required") Long userId,
        @NotNull(message = "Product ID is required") Long productId,
        @Positive(message = "Quantity must be at least 1") int quantity,
        String paymentMethod,
        String shippingAddress,
        boolean simulatePaymentFailure
) {}
