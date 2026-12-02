const mongoose = require('mongoose');

const farmSchema = new mongoose.Schema({
    title: { type: String, required: true },
    description: { type: String, required: true },
    location: { type: String, required: true },
    price: { type: Number, required: true },
    capacity: { type: Number, required: true },
    images: [{ type: String }], // Array of image URLs
    videos: [{ type: String }], // Array of video URLs (MP4, YouTube links, etc.)
    amenities: [{ type: String }],
    category: { type: String, default: 'Farm' },
    subCategory: { type: String },
    isActive: { type: Boolean, default: true },
    availability: {
        type: String,
        enum: ['All Days', 'Monday to Friday'],
        default: 'All Days'
    },
    variations: [{
        type: { type: String }, // e.g., "Shared", "Couple"
        label: { type: String }, // e.g., "Shared Accommodation", "Couple Accommodation"
        price: { type: Number },
        capacity: { type: Number },
        amenities: [{ type: String }],
        availableCottages: [{ type: String }] // e.g., ["Cottage 1", "Cottage 2"]
    }],
    // Nightly price overrides for date ranges (dates are 'YYYY-MM-DD', both ends inclusive).
    // Empty variationType applies to every room option.
    datePrices: [{
        startDate: { type: String, required: true },
        endDate: { type: String, required: true },
        price: { type: Number, required: true },
        variationType: { type: String, default: '' },
        label: { type: String, default: '' }
    }],
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User' } // Optional: if we want to link to an owner
}, { timestamps: true });

module.exports = mongoose.model('Farm', farmSchema);
