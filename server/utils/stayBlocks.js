const StayRecord = require('../models/StayRecord');
const { originOf, loadHistory } = require('./origins');

const nextDay = (key) => {
    const date = new Date(`${key}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() + 1);
    return date.toISOString().slice(0, 10);
};

// Which part of a farm a stay occupies: null if none, [] for the whole property,
// or the names of the booked cottages.
const occupiedCottages = (stay, farm) => {
    const title = String(farm?.title || '').toLowerCase();
    const units = stay.units || [];
    const number = title.match(/-\s*(\d+)\s*$/)?.[1];

    if (title.includes('vineyard')) return units.includes('Vineyard Farmstay') ? [] : null;

    if (title.includes('limestone')) {
        const booked = units.includes('Limestone villa') || units.includes(`Limestone villa ${number}`);
        return booked ? [] : null;
    }

    if (title.includes('mud')) {
        if (units.includes('Mud cottage')) return [];
        const numbers = units.map((unit) => unit.match(/^Mud cottage (\d)$/)?.[1]).filter(Boolean);
        if (!numbers.length) return null;
        const names = (farm.variations || []).flatMap((variation) => variation.availableCottages || []);
        return [...new Set(names.filter((name) => numbers.some((n) => name.trim().endsWith(`- ${n}`))))];
    }

    return null;
};

// Nights run from check-in up to, but not including, check-out.
const toBlock = (stay, farm) => {
    const cottages = occupiedCottages(stay, farm);
    if (!cottages) return null;
    return {
        _id: `${stay._id}-${farm._id}`,
        farm: String(farm._id),
        guest: stay.guest,
        source: stay.source,
        origin: stay.origin,
        startDate: stay.stayStart,
        endDate: stay.stayEnd > stay.stayStart ? stay.stayEnd : nextDay(stay.stayStart),
        cottages
    };
};

const getStayBlocks = async (farms) => {
    const [records, history] = await Promise.all([StayRecord.find({}).lean(), loadHistory()]);
    const stays = records.map((stay) => ({ ...stay, origin: originOf(stay, history) }));
    return farms.flatMap((farm) => stays.map((stay) => toBlock(stay, farm)).filter(Boolean));
};

// startKey/endKey are 'YYYY-MM-DD'; endKey is the check-out day.
const hasStayConflict = async (farm, startKey, endKey, cottages = []) => {
    const blocks = await getStayBlocks([farm]);
    const until = endKey > startKey ? endKey : nextDay(startKey);
    return blocks.some((block) => (
        block.startDate < until
        && block.endDate > startKey
        && (!cottages.length || !block.cottages.length || block.cottages.some((name) => cottages.includes(name)))
    ));
};

module.exports = { getStayBlocks, hasStayConflict, toBlock };
