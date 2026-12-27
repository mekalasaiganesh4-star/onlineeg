package com.ecommerce.orderservice.service;

import com.ecommerce.orderservice.client.*;
import com.ecommerce.orderservice.dto.*;
import com.ecommerce.orderservice.entity.Order;
import com.ecommerce.orderservice.entity.OrderStatus;
import com.ecommerce.orderservice.exception.InsufficientStockException;
import com.ecommerce.orderservice.exception.OrderNotFoundException;
import com.ecommerce.orderservice.repository.OrderRepository;
import feign.FeignException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import java.util.List;
import java.util.UUID;

@Service
public class OrderService {
    private static final Logger log = LoggerFactory.getLogger(OrderService.class);
    private final OrderRepository repository;
    private final UserClient userClient;
    private final ProductClient productClient;
    private final PaymentClient paymentClient;

    public OrderService(OrderRepository repository, UserClient userClient, ProductClient productClient, PaymentClient paymentClient) {
        this.repository = repository; this.userClient = userClient; this.productClient = productClient; this.paymentClient = paymentClient;
    }

    public OrderResponse placeOrder(OrderRequest request) {
        UserDto user = userClient.getUserById(request.userId());
        ProductDto product = productClient.getProductById(request.productId());
        if (product.quantity() < request.quantity()) {
            throw new InsufficientStockException("Insufficient stock for '" + product.name() + "'. Requested: " + request.quantity() + ", Available: " + product.quantity());
        }
        productClient.reduceStock(request.productId(), request.quantity());

        Order order = new Order();
        order.setOrderNumber("ORD-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase());
        order.setUserId(user.id()); order.setProductId(product.id()); order.setProductName(product.name());
        order.setQuantity(request.quantity()); order.setUnitPrice(product.price());
        order.setTotalAmount(product.price() * request.quantity()); order.setStatus(OrderStatus.CREATED);
        order.setShippingAddress(request.shippingAddress() != null && !request.shippingAddress().isBlank() ? request.shippingAddress() : user.address());
        Order savedOrder = repository.save(order);

        String method = request.paymentMethod() != null && !request.paymentMethod().isBlank() ? request.paymentMethod().toUpperCase() : "UPI";
        String paymentStatus;
        try {
            PaymentDto payment = paymentClient.processPayment(new PaymentRequestDto(savedOrder.getId(), savedOrder.getUserId(), savedOrder.getTotalAmount(), method, request.simulatePaymentFailure()));
            savedOrder.setPaymentId(payment.id()); savedOrder.setTransactionId(payment.transactionId()); paymentStatus = payment.status();
            if ("SUCCESS".equalsIgnoreCase(payment.status())) savedOrder.setStatus(OrderStatus.CONFIRMED);
            else if ("FAILED".equalsIgnoreCase(payment.status())) { savedOrder.setStatus(OrderStatus.PAYMENT_FAILED); restoreStockSafely(savedOrder.getProductId(), savedOrder.getQuantity()); }
            else savedOrder.setStatus(OrderStatus.PAYMENT_PENDING);
        } catch (FeignException ex) {
            log.warn("Payment service unavailable for order {}: {}", savedOrder.getOrderNumber(), ex.getMessage());
            savedOrder.setStatus(OrderStatus.PAYMENT_PENDING); paymentStatus = "SERVICE_UNAVAILABLE";
        }
        return OrderResponse.fromEntity(repository.save(savedOrder), paymentStatus);
    }

    public List<OrderResponse> getAllOrders() { return repository.findAll().stream().map(o -> OrderResponse.fromEntity(o, derivePaymentStatus(o))).toList(); }
    public OrderResponse getOrderById(Long id) { Order o = findEntityById(id); return OrderResponse.fromEntity(o, derivePaymentStatus(o)); }
    public List<OrderResponse> getOrdersByUserId(Long userId) { return repository.findByUserId(userId).stream().map(o -> OrderResponse.fromEntity(o, derivePaymentStatus(o))).toList(); }

    public OrderResponse updateOrderStatus(Long id, OrderStatus newStatus) {
        Order order = findEntityById(id); OrderStatus prev = order.getStatus(); order.setStatus(newStatus);
        if (newStatus == OrderStatus.CANCELLED && prev != OrderStatus.CANCELLED && prev != OrderStatus.PAYMENT_FAILED) {
            restoreStockSafely(order.getProductId(), order.getQuantity());
        }
        Order saved = repository.save(order);
        return OrderResponse.fromEntity(saved, derivePaymentStatus(saved));
    }

    public void deleteOrder(Long id) { repository.delete(findEntityById(id)); }
    private Order findEntityById(Long id) { return repository.findById(id).orElseThrow(() -> new OrderNotFoundException(id)); }

    private void restoreStockSafely(Long productId, int quantity) {
        try { productClient.restoreStock(productId, quantity); }
        catch (FeignException ex) { log.warn("Could not restore stock for product {}: {}", productId, ex.getMessage()); }
    }

    private String derivePaymentStatus(Order order) {
        return switch (order.getStatus()) {
            case CONFIRMED, SHIPPED, DELIVERED -> "SUCCESS";
            case PAYMENT_FAILED -> "FAILED";
            case PAYMENT_PENDING -> "PENDING";
            case CANCELLED -> "CANCELLED";
            default -> "UNKNOWN";
        };
    }
}
