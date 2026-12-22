const mongoose = require('mongoose');

const day = { type: String, default: '', match: /^(\d{4}-\d{2}-\d{2})?$/ };

// Offline and Airbnb stays recorded by the admin. Website bookings stay in Booking.
const stayRecordSchema = new mongoose.Schema({
    guest: { type: String, required: true, trim: true },
    phone: { type: String, default: '', trim: true },
    guests: { type: String, default: '', trim: true },
    stayStart: { ...day, required: true },
    stayEnd: day,
    bookedOn: day,
    price: { type: Number, required: true, min: 0 },
    source: { type: String, enum: ['Offline', 'Airbnb', 'Other'], default: 'Offline' },
    units: [{ type: String, enum: [
        'Vineyard Farmstay',
        'Limestone villa', 'Limestone villa 1', 'Limestone villa 2',
        'Mud cottage', 'Mud cottage 1', 'Mud cottage 2', 'Mud cottage 3', 'Mud cottage 4'
    ] }],
    extras: { type: String, default: '', trim: true },
    cameFrom: { type: String, enum: ['', 'Meta ad', 'Google ad', 'Reference', 'Repeat customer', 'Direct', 'Other'], default: '' },
    externalId: { type: String, unique: true, sparse: true }
}, { timestamps: true });

module.exports = mongoose.model('StayRecord', stayRecordSchema);
