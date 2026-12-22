export const formatMoney = (value) => `₹${Math.round(Number(value) || 0).toLocaleString('en-IN')}`;

export const formatDay = (value) => (value
    ? new Date(`${value}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
    : '-');

export const todayKey = () => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
};

// Left on "Automatic", Airbnb stays and returning customers are filled in by the server.
const CAME_FROM = { name: 'cameFrom', label: 'Came from', type: 'select', options: ['', 'Meta ad', 'Google ad', 'Reference', 'Repeat customer', 'Direct', 'Other'], column: true };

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
        fields: [
            { name: 'from', label: 'From', type: 'date', required: true, column: true },
            { name: 'to', label: 'To', type: 'date', column: true },
            { name: 'platform', label: 'Platform', type: 'select', options: ['Meta', 'Google', 'Not recorded', 'Other'], column: true },
            { name: 'total', label: 'Total leads', type: 'number', required: true, column: true },
            { name: 'booked', label: 'Booked', type: 'number', column: true },
            { name: 'pending', label: 'Pending', type: 'number', column: true },
            { name: 'notResponding', label: 'Not responding', type: 'number', column: true },
            { name: 'dateNotFixed', label: 'Date not fixed', type: 'number' },
            { name: 'notInterested', label: 'Not interested', type: 'number', column: true },
            { name: 'noStatus', label: 'No status', type: 'number' },
            { name: 'lostPrice', label: 'Lost: price', type: 'number' },
            { name: 'lostTooFar', label: 'Lost: too far', type: 'number' },
            { name: 'lostWantsPool', label: 'Lost: wants pool', type: 'number' },
            { name: 'lostFullAdvance', label: 'Lost: full advance', type: 'number' },
            { name: 'lostPlanCancelled', label: 'Lost: plan cancelled', type: 'number' }
        ]
    }
};
