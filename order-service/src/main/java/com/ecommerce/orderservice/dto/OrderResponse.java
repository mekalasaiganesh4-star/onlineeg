package com.ecommerce.orderservice.dto;

import com.ecommerce.orderservice.entity.Order;
import com.ecommerce.orderservice.entity.OrderStatus;
import java.time.LocalDateTime;

public record OrderResponse(
        Long id, String orderNumber, Long userId, Long productId, String productName, int quantity,
        double unitPrice, double totalAmount, OrderStatus status, Long paymentId, String transactionId,
        String paymentStatus, String shippingAddress, LocalDateTime createdAt, LocalDateTime updatedAt
) {
    public static OrderResponse fromEntity(Order order, String paymentStatus) {
        return new OrderResponse(order.getId(), order.getOrderNumber(), order.getUserId(), order.getProductId(),
                order.getProductName(), order.getQuantity(), order.getUnitPrice(), order.getTotalAmount(),
                order.getStatus(), order.getPaymentId(), order.getTransactionId(), paymentStatus,
                order.getShippingAddress(), order.getCreatedAt(), order.getUpdatedAt());
    }
}
