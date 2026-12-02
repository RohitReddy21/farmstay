// Date-based pricing: admins can override the nightly price for date ranges.
// Dates are handled as 'YYYY-MM-DD' strings so timezones never shift a night.
// Keep in sync with server/utils/datePricing.js.

export function toDateKey(value) {
    if (!value) return '';
    if (typeof value === 'string') {
        const match = value.match(/^(\d{4}-\d{2}-\d{2})/);
        if (match) return match[1];
    }
    const date = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    // Local calendar date, matching what the guest picked in the date picker.
    return date.toLocaleDateString('en-CA');
}

function addDays(dateKey, days) {
    const [year, month, day] = dateKey.split('-').map(Number);
    return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10);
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

export function getNightlyPrice(property, variation, dateKey) {
    const basePrice = Number(variation?.price || property?.price || 0);
    const rule = findDatePriceRule(property, variation?.type, dateKey);
    return rule ? Number(rule.price) : basePrice;
}

// Price every night from check-in up to (not including) check-out.
export function calculateStayPrice(property, variation, startDate, endDate) {
    const startKey = toDateKey(startDate);
    const endKey = toDateKey(endDate);
    const nightly = [];

    if (startKey && endKey) {
        for (let dateKey = startKey; dateKey < endKey && nightly.length < 366; dateKey = addDays(dateKey, 1)) {
            nightly.push({ date: dateKey, price: getNightlyPrice(property, variation, dateKey) });
        }
    }

    const totalPrice = nightly.reduce((sum, night) => sum + night.price, 0);
    const basePrice = Number(variation?.price || property?.price || 0);
    return {
        nights: nightly.length,
        nightly,
        totalPrice,
        hasDatePricing: nightly.some((night) => night.price !== basePrice)
    };
}
