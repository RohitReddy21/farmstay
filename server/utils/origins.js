const GheeOrder = require('../models/GheeOrder');
const StayRecord = require('../models/StayRecord');

const phoneKey = (record) => String(record.phone || '').replace(/\D/g, '').slice(-10);
const nameKey = (record) => {
    const name = String(record.guest || record.customer || '').trim().toLowerCase();
    return name.startsWith('(') ? '' : name;
};
const dateKey = (record) => record.stayStart || record.orderDate || '';

// Where a customer came from. What the admin picked wins; otherwise Airbnb stays
// say so themselves, and an earlier record with the same phone or name makes it a repeat.
const originOf = (record, history) => {
    if (record.cameFrom) return record.cameFrom;
    if (record.source === 'Airbnb') return 'Airbnb';

    const phone = phoneKey(record);
    const name = nameKey(record);
    const date = dateKey(record);
    const returning = date && history.some((other) => (
        dateKey(other)
        && dateKey(other) < date
        && ((phone.length === 10 && phoneKey(other) === phone) || (name && nameKey(other) === name))
    ));
    return returning ? 'Repeat customer' : 'Not recorded';
};

// Stays and ghee orders together, so a ghee buyer who later books a stay counts as returning.
const loadHistory = async () => {
    const [orders, stays] = await Promise.all([
        GheeOrder.find({}).select('customer phone orderDate').lean(),
        StayRecord.find({}).select('guest phone stayStart').lean()
    ]);
    return [...orders, ...stays];
};

module.exports = { originOf, loadHistory };
