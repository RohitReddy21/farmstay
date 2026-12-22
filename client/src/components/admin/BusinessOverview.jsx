import { RECORD_TYPES, formatDay, formatMoney, todayKey } from './businessConfig';

const sum = (list, field = 'price') => list.reduce((total, item) => total + (Number(item[field]) || 0), 0);

const OUTCOMES = ['booked', 'pending', 'notResponding', 'dateNotFixed', 'notInterested', 'noStatus'];
const REASONS = ['lostPrice', 'lostTooFar', 'lostWantsPool', 'lostFullAdvance', 'lostPlanCancelled'];
const leadLabel = (name) => RECORD_TYPES.leads.fields.find((field) => field.name === name).label.replace('Lost: ', '');

const groupBy = (list, getKey) => list.reduce((groups, item) => {
    [].concat(getKey(item)).forEach((key) => {
        (groups[key] ||= []).push(item);
    });
    return groups;
}, {});

const monthName = (key) => (key === 'No date'
    ? key
    : new Date(`${key}-01T00:00:00`).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' }));

const Panel = ({ title, children }) => (
    <section className="rounded-xl border border-[#ead7b8] bg-white p-4">
        <h2 className="mb-3 font-bold text-[#211b14]">{title}</h2>
        {children}
    </section>
);

// rows: [label, count, value used for the bar, text shown on the right]
const Bars = ({ rows }) => {
    const max = Math.max(1, ...rows.map((row) => row[2]));
    if (!rows.length) return <p className="text-sm text-[#7b6a58]">No data yet.</p>;

    return (
        <ul className="space-y-3">
            {rows.map(([label, count, value, text]) => (
                <li key={label} className="text-sm">
                    <div className="flex justify-between gap-3 text-[#645747]">
                        <span>{label} <span className="text-[#9a8b78]">({count})</span></span>
                        <span className="font-semibold text-[#211b14]">{text}</span>
                    </div>
                    <div className="mt-1 h-2 rounded-full bg-[#f1eee7]">
                        <div className="h-2 rounded-full bg-[#8a642d]" style={{ width: `${(value / max) * 100}%` }} />
                    </div>
                </li>
            ))}
        </ul>
    );
};

const revenueRows = (groups, label = (key) => key) => Object.entries(groups)
    .map(([key, list]) => [label(key), list.length, sum(list), formatMoney(sum(list))]);

const byMonth = (list, field) => revenueRows(
    Object.fromEntries(Object.entries(groupBy(list, (item) => item[field]?.slice(0, 7) || 'No date')).sort()),
    monthName
);

const BusinessOverview = ({ orders, stays, leads }) => {
    const soldOrders = orders.filter((order) => order.status !== 'RTO');
    const upcoming = stays
        .filter((stay) => stay.stayStart >= todayKey())
        .sort((a, b) => a.stayStart.localeCompare(b.stayStart));
    const totalLeads = sum(leads, 'total');
    const booked = sum(leads, 'booked');
    const rate = (part, total) => (total ? `${((part / total) * 100).toFixed(1)}%` : '-');

    const cards = [
        ['Ghee revenue', formatMoney(sum(soldOrders)), `${soldOrders.length} orders (RTO excluded)`],
        ['Farmstay revenue', formatMoney(sum(stays)), `${stays.length} stays (${upcoming.length} upcoming)`],
        ['Ad leads', totalLeads, 'Meta and Google'],
        ['Lead booking rate', rate(booked, totalLeads), `${booked} booked, ${totalLeads - booked} not booked`]
    ];

    const countRows = (names) => names
        .map((name) => [leadLabel(name), sum(leads, name)])
        .filter(([, value]) => value > 0)
        .sort((x, y) => y[1] - x[1])
        .map(([label, value]) => [label, value, value, rate(value, totalLeads)]);

    const platformRows = Object.entries(groupBy(leads, (lead) => lead.platform)).map(([key, list]) => {
        const total = sum(list, 'total');
        const won = sum(list, 'booked');
        return [key, total, total ? won / total : 0, `${won} booked · ${rate(won, total)}`];
    });

    return (
        <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {cards.map(([label, value, hint]) => (
                    <div key={label} className="rounded-xl border border-[#ead7b8] bg-white p-4">
                        <p className="text-sm text-[#7b6a58]">{label}</p>
                        <p className="text-2xl font-bold text-[#211b14]">{value}</p>
                        <p className="text-xs text-[#9a8b78]">{hint}</p>
                    </div>
                ))}
            </div>

            <Panel title="Upcoming stays">
                {!upcoming.length && <p className="text-sm text-[#7b6a58]">No upcoming stays.</p>}
                <ul className="divide-y divide-[#f1eee7] text-sm text-[#645747]">
                    {upcoming.map((stay) => (
                        <li key={stay._id} className="flex flex-wrap justify-between gap-2 py-2">
                            <span className="font-semibold text-[#211b14]">{stay.guest}</span>
                            <span>{formatDay(stay.stayStart)} – {formatDay(stay.stayEnd)}</span>
                            <span>{stay.units?.join(', ') || '-'}</span>
                            <span>{formatMoney(stay.price)}</span>
                        </li>
                    ))}
                </ul>
            </Panel>

            <div className="grid gap-4 lg:grid-cols-2">
                <Panel title="Ghee revenue by channel"><Bars rows={revenueRows(groupBy(soldOrders, (order) => order.channel))} /></Panel>
                <Panel title="Ghee revenue by month"><Bars rows={byMonth(soldOrders, 'orderDate')} /></Panel>
                <Panel title="Farmstay revenue by source"><Bars rows={revenueRows(groupBy(stays, (stay) => stay.source))} /></Panel>
                <Panel title="Farmstay revenue by check-in month"><Bars rows={byMonth(stays, 'stayStart')} /></Panel>
                <Panel title="Lead outcomes"><Bars rows={countRows(OUTCOMES)} /></Panel>
                <Panel title="Conversion by ad platform"><Bars rows={platformRows} /></Panel>
                <Panel title="Why leads were not booked"><Bars rows={countRows(REASONS)} /></Panel>
            </div>
        </div>
    );
};

export default BusinessOverview;
