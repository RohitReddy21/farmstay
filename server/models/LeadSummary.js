const mongoose = require('mongoose');

const day = { type: String, default: '', match: /^(\d{4}-\d{2}-\d{2})?$/ };
const count = { type: Number, default: 0, min: 0 };

// Ad lead counts for one platform over one period. Individual leads are not stored.
const leadSummarySchema = new mongoose.Schema({
    from: { ...day, required: true },
    to: day,
    platform: { type: String, enum: ['Meta', 'Google', 'Not recorded', 'Other'], default: 'Meta' },
    total: { ...count, required: true },
    booked: count,
    pending: count,
    notResponding: count,
    dateNotFixed: count,
    notInterested: count,
    noStatus: count,
    lostPrice: count,
    lostTooFar: count,
    lostWantsPool: count,
    lostFullAdvance: count,
    lostPlanCancelled: count,
    externalId: { type: String, unique: true, sparse: true }
}, { timestamps: true });

module.exports = mongoose.model('LeadSummary', leadSummarySchema);
