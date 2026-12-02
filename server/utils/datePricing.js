// Date-based pricing: admins can override the nightly price for date ranges.
// Dates are handled as 'YYYY-MM-DD' strings so timezones never shift a night.
// Keep in sync with client/src/utils/datePricing.js.

const DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/;

function toDateKey(value) {
    if (!value) return '';
    if (typeof value === 'string') {
        const match = value.match(/^(\d{4}-\d{2}-\d{2})/);
        if (match) return match[1];
    }
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    return date.toISOString().slice(0, 10);
}

function addDays(dateKey, days) {
    const [year, month, day] = dateKey.split('-').map(Number);
    return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10);
}

function isValidDateKey(value) {
    return DATE_ONLY.test(String(value || '')) && toDateKey(new Date(`${value}T00:00:00Z`)) === value;
}

// Later rules win over earlier ones; a rule for the specific variation wins over an "all options" rule.
function findDatePriceRule(property, variationType, dateKey) {
    const rules = Array.isArray(property?.datePrices) ? property.datePrices : [];
    let general = null;
    for (let index = rules.length - 1; index >= 0; index -= 1) {
        const rule = rules[index];
        if (!(rule.startDate <= dateKey && dateKey <= rule.endDate)) continue;
        if (rule.variationType) {
            if (variationType && rule.variationType === variationType) return rule;
        } else if (!general) {
            general = rule;
        }
    }
    return general;
}

function getNightlyPrice(property, variationConfig, dateKey) {
    const basePrice = Number(variationConfig?.price || property?.price || 0);
    const rule = findDatePriceRule(property, variationConfig?.type, dateKey);
    return rule ? Number(rule.price) : basePrice;
}

// Price every night from check-in up to (not including) check-out.
function calculateStayPrice(property, variationConfig, startDate, endDate) {
    const startKey = toDateKey(startDate);
    const endKey = toDateKey(endDate);
    const nightly = [];

    if (startKey && endKey) {
        for (let dateKey = startKey; dateKey < endKey && nightly.length < 366; dateKey = addDays(dateKey, 1)) {
            nightly.push({ date: dateKey, price: getNightlyPrice(property, variationConfig, dateKey) });
        }
    }

    const totalPrice = nightly.reduce((sum, night) => sum + night.price, 0);
    return { nights: nightly.length, nightly, totalPrice };
}

function sanitizeDatePrices(input) {
    if (!Array.isArray(input)) {
        const error = new Error('datePrices must be an array');
        error.statusCode = 400;
        throw error;
    }

    return input.map((rule, index) => {
        const startDate = String(rule?.startDate || '');
        const endDate = String(rule?.endDate || '');
        const price = Number(rule?.price);
        const variationType = String(rule?.variationType || '');
        const row = `Row ${index + 1}`;

        if (!isValidDateKey(startDate) || !isValidDateKey(endDate)) {
            throw Object.assign(new Error(`${row}: start and end dates are required.`), { statusCode: 400 });
        }
        if (endDate < startDate) {
            throw Object.assign(new Error(`${row}: end date must be on or after the start date.`), { statusCode: 400 });
        }
        if (!Number.isFinite(price) || price < 0) {
            throw Object.assign(new Error(`${row}: price must be 0 or more.`), { statusCode: 400 });
        }
        return {
            startDate,
            endDate,
            price: Math.round(price),
            variationType,
            label: String(rule?.label || '').trim().slice(0, 80)
        };
    });
}

module.exports = {
    toDateKey,
    getNightlyPrice,
    calculateStayPrice,
    sanitizeDatePrices
};
