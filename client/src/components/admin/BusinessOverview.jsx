import { CalendarCheck, IndianRupee, Milk, Users } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { formatDay, formatMoney, leadConversion, percent, todayKey } from './businessConfig';

// Colour follows the entity, so a channel keeps its colour whatever its rank.
const COLORS = {
    Shopify: '#2a78d6', Amazon: '#eb6834', WhatsApp: '#1baf7a', Website: '#4a3aa7',
    Offline: '#2a78d6', Airbnb: '#eb6834', Other: '#8b8b86'
};
const ORIGINS = ['Meta ad', 'Google ad', 'Reference', 'Repeat customer', 'Airbnb', 'Direct', 'Other', 'Not recorded'];
const CONVERTED = ['Meta ad', 'Google ad', 'Reference', 'Repeat customer'];
const sum = (list, field = 'price') => list.reduce((total, item) => total + (Number(item[field]) || 0), 0);

const groupBy = (list, getKey) => list.reduce((groups, item) => {
    (groups[getKey(item)] ||= []).push(item);
    return groups;
}, {});

const revenueBy = (list, field) => Object.entries(groupBy(list, (item) => item[field]))
    .map(([name, items]) => ({ name, count: items.length, value: sum(items) }))
    .sort((a, b) => b.value - a.value);

const byMonth = (list, field) => Object.entries(groupBy(list.filter((item) => item[field]), (item) => item[field].slice(0, 7)))
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, items]) => ({
        name: new Date(`${key}-01T00:00:00`).toLocaleDateString('en-IN', { month: 'short', year: '2-digit' }),
        value: sum(items)
    }));

const Panel = ({ title, subtitle, children, className = '' }) => (
    <section className={`rounded-2xl border border-[#ead7b8] bg-white p-5 shadow-sm ${className}`}>
        <h2 className="font-bold text-[#211b14]">{title}</h2>
        {subtitle && <p className="text-xs text-[#9a8b78]">{subtitle}</p>}
        <div className="mt-4">{children}</div>
    </section>
);

const Empty = () => <p className="text-sm text-[#7b6a58]">No data yet.</p>;

const Donut = ({ rows }) => {
    const total = sum(rows, 'value');
    if (!total) return <Empty />;

    return (
        <div className="flex flex-col items-center gap-5 sm:flex-row">
            <div className="relative h-44 w-44 shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                        <Pie data={rows} dataKey="value" nameKey="name" innerRadius={56} outerRadius={84} stroke="#fff" strokeWidth={2} isAnimationActive={false}>
                            {rows.map((row) => <Cell key={row.name} fill={COLORS[row.name] || COLORS.Other} />)}
                        </Pie>
                        <Tooltip formatter={(value) => formatMoney(value)} />
                    </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-[11px] text-[#9a8b78]">Total</span>
                    <span className="font-bold text-[#211b14]">{formatMoney(total)}</span>
                </div>
            </div>
            <ul className="w-full space-y-2 text-sm">
                {rows.map((row) => (
                    <li key={row.name} className="flex items-center gap-2 text-[#645747]">
                        <span className="h-3 w-3 rounded-sm" style={{ background: COLORS[row.name] || COLORS.Other }} />
                        <span>{row.name} <span className="text-[#9a8b78]">({row.count})</span></span>
                        <span className="ml-auto font-semibold text-[#211b14]">{formatMoney(row.value)}</span>
                        <span className="w-12 text-right text-xs text-[#9a8b78]">{Math.round((row.value / total) * 100)}%</span>
                    </li>
                ))}
            </ul>
        </div>
    );
};

const Columns = ({ rows }) => (rows.length ? (
    <div className="h-56">
        <ResponsiveContainer width="100%" height="100%">
            <BarChart data={rows} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="#f1eee7" />
                <XAxis dataKey="name" tickLine={false} axisLine={{ stroke: '#ead7b8' }} tick={{ fontSize: 11, fill: '#7b6a58' }} />
                <YAxis width={44} tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: '#9a8b78' }} tickFormatter={(value) => (value >= 1000 ? `${value / 1000}k` : value)} />
                <Tooltip cursor={{ fill: '#fffaf1' }} formatter={(value) => [formatMoney(value), 'Revenue']} />
                <Bar dataKey="value" fill="#8a642d" radius={[4, 4, 0, 0]} maxBarSize={36} isAnimationActive={false} />
            </BarChart>
        </ResponsiveContainer>
    </div>
) : <Empty />);

// rows: { name, value (bar length), text }
const Bars = ({ rows, max }) => {
    const scale = max || Math.max(1, ...rows.map((row) => row.value));
    if (!rows.length) return <Empty />;

    return (
        <ul className="space-y-3">
            {rows.map((row) => (
                <li key={row.name} className="text-sm">
                    <div className="flex justify-between gap-3 text-[#645747]">
                        <span>{row.name}</span>
                        <span className="font-semibold text-[#211b14]">{row.text}</span>
                    </div>
                    <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-[#f4efe5]">
                        <div className="h-full rounded-full bg-[#8a642d]" style={{ width: `${(row.value / scale) * 100}%` }} />
                    </div>
                </li>
            ))}
        </ul>
    );
};

const BusinessOverview = ({ orders, stays, leads, viewer, children }) => {
    const soldOrders = orders.filter((order) => order.status !== 'RTO');
    const upcoming = stays
        .filter((stay) => stay.stayStart >= todayKey())
        .sort((a, b) => a.stayStart.localeCompare(b.stayStart));
    const totalLeads = sum(leads, 'total');
    const booked = sum(leads, 'booked');

    const cards = [
        { label: 'Total revenue', value: formatMoney(sum(soldOrders) + sum(stays)), hint: 'Ghee and farmstay', Icon: IndianRupee, tone: 'bg-[#211b14] text-white' },
        { label: 'Ghee revenue', value: formatMoney(sum(soldOrders)), hint: `${soldOrders.length} orders (RTO excluded)`, Icon: Milk, tone: 'bg-[#fff6dd] text-[#211b14]' },
        { label: 'Farmstay revenue', value: formatMoney(sum(stays)), hint: `${stays.length} stays · ${upcoming.length} upcoming`, Icon: CalendarCheck, tone: 'bg-[#e8f3e4] text-[#211b14]' },
        { label: 'Lead booking rate', value: percent(booked, totalLeads), hint: `${booked} booked of ${totalLeads} ad leads`, Icon: Users, tone: 'bg-[#eef5fd] text-[#211b14]' }
    ].slice(0, viewer ? 3 : 4);

    const sales = [
        ...stays.map((stay) => ({ ...stay, name: stay.guest, date: stay.stayStart, kind: 'Farmstay' })),
        ...soldOrders.map((order) => ({ ...order, name: order.customer, date: order.orderDate, kind: 'Ghee' }))
    ];
    const originRows = ORIGINS
        .map((name) => ({ name, list: sales.filter((sale) => sale.origin === name) }))
        .filter(({ list }) => list.length)
        .map(({ name, list }) => ({ name, value: sum(list), text: `${list.length} · ${formatMoney(sum(list))}` }));
    const converted = sales
        .filter((sale) => CONVERTED.includes(sale.origin))
        .sort((a, b) => (b.date || '').localeCompare(a.date || ''));

    const conversion = leadConversion(leads);

    const platformRows = Object.entries(groupBy(leads, (lead) => lead.platform)).map(([name, list]) => {
        const total = sum(list, 'total');
        const won = sum(list, 'booked');
        const revenue = sum(sales.filter((sale) => sale.origin === `${name} ad`));
        return { name: `${name} (${total} leads)`, value: total ? won / total : 0, text: `${won} booked · ${percent(won, total)}${revenue ? ` · ${formatMoney(revenue)}` : ''}` };
    });

    return (
        <div className="space-y-4">
            <div className={`grid gap-4 ${viewer ? 'sm:grid-cols-3' : 'sm:grid-cols-2 lg:grid-cols-4'}`}>
                {cards.map(({ label, value, hint, Icon, tone }) => (
                    <div key={label} className={`rounded-2xl border border-[#ead7b8] p-5 shadow-sm ${tone}`}>
                        <div className="flex items-center justify-between text-sm opacity-80">
                            <span>{label}</span>
                            <Icon size={20} aria-hidden="true" />
                        </div>
                        <p className="mt-2 text-3xl font-bold">{value}</p>
                        <p className="mt-1 text-xs opacity-70">{hint}</p>
                    </div>
                ))}
            </div>

            {!viewer && (
                <Panel title="Upcoming stays" subtitle="These dates are blocked on the calendar">
                    {!upcoming.length && <p className="text-sm text-[#7b6a58]">No upcoming stays.</p>}
                    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        {upcoming.map((stay) => {
                            const start = new Date(`${stay.stayStart}T00:00:00`);
                            return (
                                <li key={stay._id} className="flex gap-3 rounded-xl border border-[#d5e7cf] bg-[#f4faf1] p-3">
                                    <div className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-lg bg-[#2f6b3a] text-white">
                                        <span className="text-lg font-bold leading-none">{start.getDate()}</span>
                                        <span className="text-[11px] uppercase">{start.toLocaleDateString('en-IN', { month: 'short' })}</span>
                                    </div>
                                    <div className="min-w-0 text-sm">
                                        <p className="truncate font-bold text-[#211b14]">{stay.guest}</p>
                                        <p className="truncate text-[#645747]">{stay.units?.join(', ') || '-'}</p>
                                        <p className="text-xs text-[#7b6a58]">Until {formatDay(stay.stayEnd)} · {formatMoney(stay.price)}</p>
                                    </div>
                                </li>
                            );
                        })}
                    </ul>
                </Panel>
            )}

            <div className="grid gap-4 lg:grid-cols-2">
                {!viewer && (
                    <Panel title="Where customers come from" subtitle="Farmstay stays and ghee orders">
                        <Bars rows={originRows} />
                    </Panel>
                )}
                {!viewer && (
                    <Panel title="Converted customers" subtitle="From ads, references and repeat visits">
                        {!converted.length && <p className="text-sm text-[#7b6a58]">Set "Came from" on a stay or order to list it here.</p>}
                        <ul className="max-h-80 divide-y divide-[#f1eee7] overflow-auto text-sm">
                            {converted.map((sale) => (
                                <li key={sale._id} className="flex items-center justify-between gap-3 py-2">
                                    <div className="min-w-0">
                                        <p className="truncate font-semibold text-[#211b14]">{sale.name}</p>
                                        <p className="text-xs text-[#9a8b78]">{sale.kind} · {formatDay(sale.date)}</p>
                                    </div>
                                    <div className="shrink-0 text-right">
                                        <p className="font-semibold text-[#211b14]">{formatMoney(sale.price)}</p>
                                        <p className="text-xs text-[#7b6a58]">{sale.origin}</p>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    </Panel>
                )}
                <Panel title="Ghee revenue by channel"><Donut rows={revenueBy(soldOrders, 'channel')} /></Panel>
                <Panel title="Farmstay revenue by source"><Donut rows={revenueBy(stays, 'source')} /></Panel>
                <Panel title="Ghee revenue by month"><Columns rows={byMonth(soldOrders, 'orderDate')} /></Panel>
                <Panel title="Farmstay revenue by check-in month"><Columns rows={byMonth(stays, 'stayStart')} /></Panel>
                {children && <div className="min-w-0 lg:col-span-2">{children}</div>}
                <Panel title={viewer ? 'Leads' : 'Lead conversion'} className="lg:col-span-2">
                    <Bars rows={[{ name: 'Converted', value: conversion.converted, text: `${percent(conversion.converted, conversion.total)} (${conversion.converted})` }]} max={conversion.total} />
                    <div className="mt-4">
                        <Bars rows={[{ name: 'Not converted', value: conversion.notConverted, text: `${percent(conversion.notConverted, conversion.total)} (${conversion.notConverted})` }]} max={conversion.total} />
                    </div>
                    {conversion.reasons.length > 0 && (
                        <div className="ml-2 mt-3 border-l-2 border-[#ead7b8] pl-4">
                            <p className="mb-2 text-xs text-[#9a8b78]">Reasons, as a share of those not converted. A lead can give more than one.</p>
                            <Bars
                                rows={conversion.reasons.map((reason) => ({ name: reason.label, value: reason.count, text: `${percent(reason.count, conversion.notConverted)} (${reason.count})` }))}
                                max={conversion.notConverted}
                            />
                        </div>
                    )}
                </Panel>
                {!viewer && <Panel title="Conversion by ad platform" className="lg:col-span-2"><Bars rows={platformRows} /></Panel>}
            </div>
        </div>
    );
};

export default BusinessOverview;
