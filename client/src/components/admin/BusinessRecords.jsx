import { useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import { RECORD_TYPES, formatDay, formatMoney, leadConversion, percent } from './businessConfig';

const PAGE_SIZE = 25;

const emptyRecord = (fields) => Object.fromEntries(fields.map((field) => [
    field.name,
    field.type === 'multi' ? [] : field.type === 'select' ? field.options[0] : ''
]));

const cellText = (field, value) => {
    if (field.type === 'date') return formatDay(value);
    if (field.type === 'multi') return value?.join(', ') || '-';
    if (field.name === 'price') return formatMoney(value);
    return value === 0 ? 0 : value || '-';
};

const BADGES = {
    Delivered: 'bg-[#e5f3e0] text-[#2f5f32]',
    Booked: 'bg-[#e5f3e0] text-[#2f5f32]',
    Pending: 'bg-[#fff3d1] text-[#7a5417]',
    Check: 'bg-[#fff3d1] text-[#7a5417]',
    RTO: 'bg-[#fde8e6] text-[#9b2c2c]',
    Shopify: 'bg-[#e7f1fc] text-[#1d5699]',
    Offline: 'bg-[#e7f1fc] text-[#1d5699]',
    Google: 'bg-[#e7f1fc] text-[#1d5699]',
    Amazon: 'bg-[#fdebe2] text-[#99421b]',
    Airbnb: 'bg-[#fdebe2] text-[#99421b]',
    WhatsApp: 'bg-[#e2f5ee] text-[#11704f]',
    Meta: 'bg-[#eceafa] text-[#3c2f86]',
    'Meta ad': 'bg-[#eceafa] text-[#3c2f86]',
    'Google ad': 'bg-[#e7f1fc] text-[#1d5699]',
    Reference: 'bg-[#e2f5ee] text-[#11704f]',
    'Repeat customer': 'bg-[#e5f3e0] text-[#2f5f32]'
};

const isRight = (field) => field.type === 'number';

const renderLeadCell = (name, record) => {
    const { total, converted, notConverted, reasons } = leadConversion([record]);
    if (name === 'platform') {
        return (
            <div>
                <div className="font-semibold text-[#211b14]">{record.platform}</div>
                <div className="whitespace-nowrap text-xs text-[#9a8b78]">{formatDay(record.from)} to {formatDay(record.to)} · {total} leads</div>
            </div>
        );
    }
    const count = name === 'converted' ? converted : notConverted;
    return (
        <div>
            <div className="font-bold text-[#211b14]">{percent(count, total)} <span className="font-normal text-[#7b6a58]">({count})</span></div>
            {name === 'notConverted' && reasons.length > 0 && (
                <ul className="mt-1 space-y-0.5 border-l-2 border-[#ead7b8] pl-3 text-xs">
                    {reasons.map((reason) => (
                        <li key={reason.label}>{reason.label}: <span className="font-semibold">{percent(reason.count, notConverted)}</span> ({reason.count})</li>
                    ))}
                </ul>
            )}
        </div>
    );
};

const renderCell = (field, record, isFirst) => {
    if (['platform', 'converted', 'notConverted'].includes(field.name) && 'total' in record) return renderLeadCell(field.name, record);
    // A stay's Source column says where the guest came from when that is known.
    const origin = record.origin && record.origin !== 'Not recorded' ? record.origin : null;
    const value = field.name === 'source' ? origin || record.source : record[field.name];
    if (field.type === 'select' && value) {
        return <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-bold ${BADGES[value] || 'bg-[#f1eee7] text-[#645747]'}`}>{value}</span>;
    }
    if (field.type === 'multi' && value?.length) {
        return (
            <div className="flex flex-wrap gap-1">
                {value.map((item) => <span key={item} className="whitespace-nowrap rounded-md bg-[#f8efdf] px-2 py-0.5 text-xs font-semibold text-[#645747]">{item}</span>)}
            </div>
        );
    }
    if (isFirst && !field.type && value) {
        return (
            <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#f8efdf] text-xs font-bold text-[#7a5527]">{value.trim().charAt(0).toUpperCase()}</span>
                <span className="font-semibold text-[#211b14]">{value}</span>
            </div>
        );
    }
    if (field.type === 'date') return <span className="whitespace-nowrap">{cellText(field, value)}</span>;
    return cellText(field, value);
};

const inputClass = 'w-full rounded-lg border border-[#ead7b8] bg-white px-3 py-2 text-sm text-[#211b14]';

const BusinessRecords = ({ type, records, onSave, onDelete, readOnly }) => {
    const { fields, singular, plural = `${singular}s` } = RECORD_TYPES[type];
    const columns = RECORD_TYPES[type].tableColumns || fields.filter((field) => field.column);
    const [query, setQuery] = useState('');
    const [page, setPage] = useState(0);
    const [form, setForm] = useState(null);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');

    const needle = query.trim().toLowerCase();
    const filtered = needle
        ? records.filter((record) => fields.some((field) => String((field.name === 'cameFrom' ? record.origin : record[field.name]) ?? '').toLowerCase().includes(needle)))
        : records;
    const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
    const currentPage = Math.min(page, pageCount - 1);

    const openForm = (record) => {
        setError('');
        setForm(record ? { ...emptyRecord(fields), ...record } : emptyRecord(fields));
    };

    const change = (name, value) => setForm((current) => ({ ...current, [name]: value }));

    const submit = async (event) => {
        event.preventDefault();
        setSaving(true);
        setError('');
        try {
            await onSave(form);
            setForm(null);
        } catch (err) {
            setError(err.response?.data?.message || 'Could not save.');
        } finally {
            setSaving(false);
        }
    };

    const renderInput = (field) => {
        const value = form[field.name] ?? '';
        const common = {
            id: `field-${field.name}`,
            required: field.required,
            value,
            className: inputClass,
            onChange: (event) => change(field.name, event.target.value)
        };

        if (field.type === 'textarea') return <textarea rows={3} {...common} />;
        if (field.type === 'select') {
            return (
                <select {...common}>
                    {field.options.map((option) => <option key={option} value={option}>{option || 'Automatic'}</option>)}
                </select>
            );
        }
        if (field.type === 'multi') {
            return (
                <div className="flex flex-wrap gap-3 text-sm text-[#645747]">
                    {field.options.map((option) => (
                        <label key={option} className="flex items-center gap-2">
                            <input
                                type="checkbox"
                                checked={value.includes(option)}
                                onChange={(event) => change(field.name, event.target.checked
                                    ? [...value, option]
                                    : value.filter((item) => item !== option))}
                            />
                            {option}
                        </label>
                    ))}
                </div>
            );
        }
        return <input type={field.type || 'text'} {...(field.type === 'number' ? { min: 0, step: 'any' } : {})} {...common} />;
    };

    return (
        <div>
            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:justify-between">
                <input
                    type="search"
                    value={query}
                    onChange={(event) => { setQuery(event.target.value); setPage(0); }}
                    placeholder={`Search ${plural}`}
                    className={`${inputClass} sm:max-w-xs`}
                />
                {!readOnly && (
                    <button type="button" onClick={() => openForm()} className="rounded-lg bg-[#211b14] px-4 py-2 text-sm font-semibold text-white">
                        Add {singular}
                    </button>
                )}
            </div>

            {form && (
                <form onSubmit={submit} className="mb-4 rounded-xl border border-[#ead7b8] bg-[#fffaf0] p-4">
                    <h2 className="mb-3 font-bold text-[#211b14]">{form._id ? 'Edit' : 'New'} {singular}</h2>
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        {fields.map((field) => (
                            <div key={field.name} className={['textarea', 'multi'].includes(field.type) ? 'sm:col-span-2 lg:col-span-3' : ''}>
                                <label htmlFor={`field-${field.name}`} className="mb-1 block text-xs font-semibold text-[#7b6a58]">{field.label}</label>
                                {renderInput(field)}
                                {field.hint && <p className="mt-1 text-xs text-[#9a8b78]">{field.hint}</p>}
                            </div>
                        ))}
                    </div>
                    {error && <p className="mt-3 text-sm text-red-700">{error}</p>}
                    <div className="mt-4 flex gap-2">
                        <button type="submit" disabled={saving} className="rounded-lg bg-[#211b14] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">
                            {saving ? 'Saving…' : 'Save'}
                        </button>
                        <button type="button" onClick={() => setForm(null)} className="rounded-lg border border-[#ead7b8] bg-white px-4 py-2 text-sm font-semibold text-[#645747]">
                            Cancel
                        </button>
                    </div>
                </form>
            )}

            <div className="max-h-[70vh] overflow-auto rounded-2xl border border-[#ead7b8] bg-white shadow-sm">
                <table className="w-full text-left text-sm">
                    <thead className="sticky top-0 z-10 bg-[#f8efdf] text-xs uppercase tracking-wide text-[#7a5527]">
                        <tr>
                            {columns.map((field) => <th key={field.name} className={`whitespace-nowrap px-4 py-3 ${isRight(field) ? 'text-right' : ''}`}>{field.label}</th>)}
                            {!readOnly && <th className="px-4 py-3 text-right">Actions</th>}
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-[#f1eee7] text-[#645747]">
                        {filtered.slice(currentPage * PAGE_SIZE, (currentPage + 1) * PAGE_SIZE).map((record) => (
                            <tr key={record._id} className="transition even:bg-[#fdfbf6] hover:bg-[#fff6e6]">
                                {columns.map((field, index) => (
                                    <td key={field.name} className={`px-4 py-3 ${type === 'leads' ? 'align-top' : 'align-middle'} ${isRight(field) ? 'text-right font-semibold tabular-nums text-[#211b14]' : ''}`}>
                                        {renderCell(field, record, index === 0)}
                                    </td>
                                ))}
                                {!readOnly && (
                                    <td className="whitespace-nowrap px-4 py-3 text-right">
                                        <button type="button" onClick={() => openForm(record)} aria-label="Edit" title="Edit" className="mr-1 rounded-lg p-2 text-[#8a642d] hover:bg-[#f8efdf]">
                                            <Pencil size={16} />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => window.confirm(`Permanently delete this ${singular}?`) && onDelete(record._id)}
                                            aria-label="Delete"
                                            title="Delete"
                                            className="rounded-lg p-2 text-red-600 hover:bg-red-50"
                                        >
                                            <Trash2 size={16} />
                                        </button>
                                    </td>
                                )}
                            </tr>
                        ))}
                        {!filtered.length && (
                            <tr><td colSpan={columns.length + 1} className="px-4 py-8 text-center">No {plural} found.</td></tr>
                        )}
                    </tbody>
                </table>
            </div>
            <p className="mt-2 text-sm text-[#7b6a58]">
                {filtered.length} {filtered.length === 1 ? singular : plural}
                {fields.some((field) => field.name === 'price') && ` · ${formatMoney(filtered.reduce((total, record) => total + (Number(record.price) || 0), 0))}`}
                {type === 'leads' && ` · ${filtered.reduce((total, record) => total + (Number(record.total) || 0), 0)} leads`}
            </p>

            {pageCount > 1 && (
                <div className="mt-3 flex items-center justify-end gap-3 text-sm text-[#645747]">
                    <button type="button" disabled={currentPage === 0} onClick={() => setPage(currentPage - 1)} className="font-semibold disabled:opacity-40">Previous</button>
                    <span>Page {currentPage + 1} of {pageCount}</span>
                    <button type="button" disabled={currentPage >= pageCount - 1} onClick={() => setPage(currentPage + 1)} className="font-semibold disabled:opacity-40">Next</button>
                </div>
            )}
        </div>
    );
};

export default BusinessRecords;
