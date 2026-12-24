const express = require('express');
const { verifyAdmin } = require('../middleware/authMiddleware');

const Farm = require('../models/Farm');
const { getStayBlocks } = require('../utils/stayBlocks');
const { originOf, loadHistory } = require('../utils/origins');

const router = express.Router();
router.use(verifyAdmin);

const types = {
    orders: { model: require('../models/GheeOrder'), sort: { orderDate: -1, createdAt: -1 } },
    stays: { model: require('../models/StayRecord'), sort: { stayStart: -1, createdAt: -1 } },
    leads: { model: require('../models/LeadSummary'), sort: { from: -1, platform: 1 } }
};

// Only fields the schema defines; ids and timestamps are never taken from the client.
const pickFields = (model, body = {}) => Object.fromEntries(
    Object.keys(model.schema.paths)
        .filter((key) => !['_id', '__v', 'createdAt', 'updatedAt', 'externalId'].includes(key))
        .filter((key) => body[key] !== undefined)
        .map((key) => [key, body[key]])
);

const handle = (fn) => async (req, res) => {
    const config = Object.hasOwn(types, req.params.type) ? types[req.params.type] : null;
    if (!config) return res.status(404).json({ message: 'Unknown record type' });

    try {
        await fn(req, res, config);
    } catch (error) {
        console.error('Business record error:', error.message);
        const invalid = error.name === 'ValidationError' || error.name === 'CastError';
        res.status(invalid ? 400 : 500).json({ message: invalid ? error.message : 'Server Error' });
    }
};

// Stays mapped onto farms, for the admin calendar.
router.get('/calendar/blocks', async (req, res) => {
    try {
        const farms = await Farm.find({}).select('title variations').lean();
        res.json(await getStayBlocks(farms));
    } catch (error) {
        console.error('Calendar blocks error:', error.message);
        res.status(500).json({ message: 'Server Error' });
    }
});

router.get('/:type', handle(async (req, res, { model, sort }) => {
    const records = await model.find({}).sort(sort).lean();
    if (req.params.type === 'leads') return res.json(records);
    // Viewers need names, dates and amounts, not contact details.
    if (req.user.role === 'viewer') {
        records.forEach((record) => ['phone', 'email', 'city', 'extras'].forEach((key) => delete record[key]));
    }

    const history = await loadHistory();
    res.json(records.map((record) => ({ ...record, origin: originOf(record, history) })));
}));

router.post('/:type', handle(async (req, res, { model }) => {
    res.status(201).json(await model.create(pickFields(model, req.body)));
}));

// Adds records that are not in the database yet. Existing ones are left untouched,
// so importing the same file again never overwrites edits made in the admin panel.
router.post('/:type/import', handle(async (req, res, { model }) => {
    const records = Array.isArray(req.body?.records) ? req.body.records : [];
    let added = 0;

    for (const record of records) {
        const externalId = String(record.externalId || '');
        if (!externalId) return res.status(400).json({ message: 'Every imported record needs an externalId' });

        const doc = new model({ ...pickFields(model, record), externalId });
        await doc.validate();
        const result = await model.updateOne(
            { externalId },
            { $setOnInsert: doc.toObject() },
            { upsert: true }
        );
        added += result.upsertedCount;
    }

    res.json({ added, skipped: records.length - added });
}));

router.put('/:type/:id', handle(async (req, res, { model }) => {
    const record = await model.findByIdAndUpdate(req.params.id, pickFields(model, req.body), {
        new: true,
        runValidators: true
    });
    if (!record) return res.status(404).json({ message: 'Record not found' });
    res.json(record);
}));

router.delete('/:type/:id', handle(async (req, res, { model }) => {
    const record = await model.findByIdAndDelete(req.params.id);
    if (!record) return res.status(404).json({ message: 'Record not found' });
    res.json({ message: 'Record removed' });
}));

module.exports = router;
