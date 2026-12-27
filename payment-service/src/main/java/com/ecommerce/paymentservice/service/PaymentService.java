package com.ecommerce.paymentservice.service;

import com.ecommerce.paymentservice.dto.PaymentRequest;
import com.ecommerce.paymentservice.entity.*;
import com.ecommerce.paymentservice.exception.PaymentNotFoundException;
import com.ecommerce.paymentservice.repository.PaymentRepository;
import org.springframework.stereotype.Service;
import java.util.List;
import java.util.UUID;

@Service
public class PaymentService {
    private final PaymentRepository repository;
    public PaymentService(PaymentRepository repository) { this.repository = repository; }

    public Payment processPayment(PaymentRequest request) {
        Payment payment = new Payment();
        payment.setTransactionId("TXN-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase());
        payment.setOrderId(request.orderId());
        payment.setUserId(request.userId());
        payment.setAmount(request.amount());
        payment.setPaymentMethod(request.paymentMethod());

        if (request.simulateFailure()) payment.setStatus(PaymentStatus.FAILED);
        else if (request.paymentMethod() == PaymentMethod.COD) payment.setStatus(PaymentStatus.PENDING);
        else payment.setStatus(PaymentStatus.SUCCESS);

        return repository.save(payment);
    }

    public List<Payment> getAllPayments() { return repository.findAll(); }
    public Payment getPaymentById(Long id) { return repository.findById(id).orElseThrow(() -> new PaymentNotFoundException(id)); }
    public List<Payment> getPaymentsByOrderId(Long orderId) { return repository.findByOrderId(orderId); }
    public List<Payment> getPaymentsByUserId(Long userId) { return repository.findByUserId(userId); }

    public Payment refundPayment(Long id) {
        Payment payment = getPaymentById(id);
        if (payment.getStatus() != PaymentStatus.SUCCESS) {
            throw new IllegalStateException("Only SUCCESS payments can be refunded. Current status: " + payment.getStatus());
        }
        payment.setStatus(PaymentStatus.REFUNDED);
        return repository.save(payment);
    }
}
