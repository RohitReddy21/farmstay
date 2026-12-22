export const formatMoney = (value) => `₹${Math.round(Number(value) || 0).toLocaleString('en-IN')}`;

export const formatDay = (value) => (value
    ? new Date(`${value}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
    : '-');

export const todayKey = () => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
};

// Left on "Automatic", Airbnb stays and returning customers are filled in by the server.
const CAME_FROM = { name: 'cameFrom', label: 'Came from', type: 'select', options: ['', 'Meta ad', 'Google ad', 'Reference', 'Repeat customer', 'Direct', 'Other'] };

export const percent = (part, total) => (total ? `${((part / total) * 100).toFixed(1)}%` : '-');

// Converted and not converted counts, with the reasons given by those who did not book.
export const leadConversion = (leads) => {
    const add = (name) => leads.reduce((total, lead) => total + (Number(lead[name]) || 0), 0);
    const total = add('total');
    const converted = add('booked');
    const notConverted = Math.max(total - converted, 0);
    const reasons = [
        ['lostPrice', 'Price too high'], ['lostTooFar', 'Location too far'], ['lostWantsPool', 'Wants a pool'],
        ['lostFullAdvance', 'Full advance required'], ['lostPlanCancelled', 'Plan cancelled']
    ]
        .map(([name, label]) => ({ label, count: add(name) }))
        .filter((reason) => reason.count > 0)
        .sort((a, b) => b.count - a.count);
    return { total, converted, notConverted, reasons };
};

// Field types: text (default), number, date, textarea, select, multi.
// `column: true` shows the field in the table.
export const RECORD_TYPES = {
    orders: {
        label: 'Ghee Orders',
        singular: 'order',
        fields: [
            { name: 'customer', label: 'Customer', required: true, column: true },
            { name: 'phone', label: 'Phone', column: true },
            { name: 'email', label: 'Email' },
            { name: 'city', label: 'City', column: true },
            { name: 'quantity', label: 'Quantity', column: true },
            { name: 'price', label: 'Price (₹)', type: 'number', required: true, column: true },
            { name: 'channel', label: 'Channel', type: 'select', options: ['Shopify', 'Amazon', 'WhatsApp', 'Website', 'Other'], column: true },
            CAME_FROM,
            { name: 'status', label: 'Status', type: 'select', options: ['Pending', 'Delivered', 'Check', 'RTO'], column: true },
            { name: 'orderDate', label: 'Order date', type: 'date', column: true },
            { name: 'deliveredDate', label: 'Delivered date', type: 'date' }
        ]
    },
    stays: {
        label: 'Farmstay Stays',
        singular: 'stay',
        fields: [
            { name: 'guest', label: 'Guest', required: true, column: true },
            { name: 'phone', label: 'Phone', column: true },
            { name: 'guests', label: 'Guests', column: true },
            { name: 'stayStart', label: 'Check-in', type: 'date', required: true, column: true },
            { name: 'stayEnd', label: 'Check-out', type: 'date', column: true },
            { name: 'bookedOn', label: 'Booked on', type: 'date' },
            { name: 'price', label: 'Price (₹)', type: 'number', required: true, column: true },
            { name: 'source', label: 'Source', type: 'select', options: ['Offline', 'Airbnb', 'Other'], column: true },
            CAME_FROM,
            { name: 'units', label: 'Units', type: 'multi', options: [
                'Vineyard Farmstay',
                'Limestone villa', 'Limestone villa 1', 'Limestone villa 2',
                'Mud cottage', 'Mud cottage 1', 'Mud cottage 2', 'Mud cottage 3', 'Mud cottage 4'
            ], column: true,
            hint: 'Dates are blocked for these. "Limestone villa" or "Mud cottage" without a number blocks all of them.' },
            { name: 'extras', label: 'Extras', type: 'textarea' }
        ]
    },
    leads: {
        label: 'Lead Summary',
        singular: 'lead summary',
        plural: 'lead summaries',
        // The table shows only these; the form below still keeps every count.
        tableColumns: [
            { name: 'platform', label: 'Platform' },
            { name: 'converted', label: 'Converted' },
            { name: 'notConverted', label: 'Not converted' }
        ],
        fields: [
            { name: 'from', label: 'From', type: 'date', required: true },
            { name: 'to', label: 'To', type: 'date' },
            { name: 'platform', label: 'Platform', type: 'select', options: ['Meta', 'Google', 'Not recorded', 'Other'] },
            { name: 'total', label: 'Total leads', type: 'number', required: true },
            { name: 'booked', label: 'Booked', type: 'number' },
            { name: 'pending', label: 'Pending', type: 'number' },
            { name: 'notResponding', label: 'Not responding', type: 'number' },
            { name: 'dateNotFixed', label: 'Date not fixed', type: 'number' },
            { name: 'notInterested', label: 'Not interested', type: 'number' },
            { name: 'noStatus', label: 'No status', type: 'number' },
            { name: 'lostPrice', label: 'Lost: price', type: 'number' },
            { name: 'lostTooFar', label: 'Lost: too far', type: 'number' },
            { name: 'lostWantsPool', label: 'Lost: wants pool', type: 'number' },
            { name: 'lostFullAdvance', label: 'Lost: full advance', type: 'number' },
            { name: 'lostPlanCancelled', label: 'Lost: plan cancelled', type: 'number' }
        ]
    }
};
