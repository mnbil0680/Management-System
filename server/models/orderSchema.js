const mongoose = require('mongoose');

// Order Schema (for both maintenance and installation)
const orderSchema = new mongoose.Schema({
    orderId: {
        type: String,
        required: true,
        unique: true
    },
    customerId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Customer',
        required: true
    },
    type: {
        type: String,
        enum: ['maintenance', 'installation'],
        required: true
    },
    status: {
        type: String,
        enum: ['pending', 'in-progress', 'completed', 'cancelled'],
        default: 'pending'
    },
    description: String,
    scheduledDate: Date,
    completionDate: Date,
    technician: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Technician'
    },
    items: [{
        itemId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Inventory'
        },
        quantity: Number,
        price: Number
    }],
    totalAmount: Number,
    paymentStatus: {
        type: String,
        enum: ['pending', 'partial', 'completed'],
        default: 'pending'
    },
    notes: String
}, {
    timestamps: true
});

const Order = mongoose.model('Order', orderSchema);

module.exports = Order;