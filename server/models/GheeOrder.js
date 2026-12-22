const mongoose = require('mongoose');

// Dates are 'YYYY-MM-DD' strings so they never shift with the server's timezone.
const day = { type: String, default: '', match: /^(\d{4}-\d{2}-\d{2})?$/ };

const gheeOrderSchema = new mongoose.Schema({
    customer: { type: String, required: true, trim: true },
    phone: { type: String, default: '', trim: true },
    email: { type: String, default: '', trim: true },
    city: { type: String, default: '', trim: true },
    quantity: { type: String, default: '', trim: true },
    price: { type: Number, required: true, min: 0 },
    channel: { type: String, enum: ['Shopify', 'Amazon', 'WhatsApp', 'Website', 'Other'], default: 'Shopify' },
    status: { type: String, enum: ['Delivered', 'Pending', 'Check', 'RTO'], default: 'Pending' },
    orderDate: day,
    deliveredDate: day,
    cameFrom: { type: String, enum: ['', 'Meta ad', 'Google ad', 'Reference', 'Repeat customer', 'Direct', 'Other'], default: '' },
    externalId: { type: String, unique: true, sparse: true }
}, { timestamps: true });

module.exports = mongoose.model('GheeOrder', gheeOrderSchema);
