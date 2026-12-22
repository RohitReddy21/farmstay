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
    units: [{ type: String, enum: ['Mud cottage', 'Limestone villa', 'Vineyard Farmstay'] }],
    extras: { type: String, default: '', trim: true },
    externalId: { type: String, unique: true, sparse: true }
}, { timestamps: true });

module.exports = mongoose.model('StayRecord', stayRecordSchema);
