import { useState } from 'react';
import { RECORD_TYPES, formatDay, formatMoney } from './businessConfig';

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

const inputClass = 'w-full rounded-lg border border-[#ead7b8] bg-white px-3 py-2 text-sm text-[#211b14]';

const BusinessRecords = ({ type, records, onSave, onDelete }) => {
    const { fields, singular, plural = `${singular}s` } = RECORD_TYPES[type];
    const columns = fields.filter((field) => field.column);
    const [query, setQuery] = useState('');
    const [page, setPage] = useState(0);
    const [form, setForm] = useState(null);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');

    const needle = query.trim().toLowerCase();
    const filtered = needle
        ? records.filter((record) => fields.some((field) => String(record[field.name] ?? '').toLowerCase().includes(needle)))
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
                    {field.options.map((option) => <option key={option} value={option}>{option || 'Not recorded'}</option>)}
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
                <button type="button" onClick={() => openForm()} className="rounded-lg bg-[#211b14] px-4 py-2 text-sm font-semibold text-white">
                    Add {singular}
                </button>
            </div>

            {form && (
                <form onSubmit={submit} className="mb-4 rounded-xl border border-[#ead7b8] bg-[#fffaf0] p-4">
                    <h2 className="mb-3 font-bold text-[#211b14]">{form._id ? 'Edit' : 'New'} {singular}</h2>
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        {fields.map((field) => (
                            <div key={field.name} className={['textarea', 'multi'].includes(field.type) ? 'sm:col-span-2 lg:col-span-3' : ''}>
                                <label htmlFor={`field-${field.name}`} className="mb-1 block text-xs font-semibold text-[#7b6a58]">{field.label}</label>
                                {renderInput(field)}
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

            <div className="overflow-x-auto rounded-xl border border-[#ead7b8] bg-white">
                <table className="w-full text-left text-sm">
                    <thead className="bg-[#fffaf0] text-xs uppercase text-[#7b6a58]">
                        <tr>
                            {columns.map((field) => <th key={field.name} className="whitespace-nowrap px-3 py-2">{field.label}</th>)}
                            <th className="px-3 py-2">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-[#f1eee7] text-[#645747]">
                        {filtered.slice(currentPage * PAGE_SIZE, (currentPage + 1) * PAGE_SIZE).map((record) => (
                            <tr key={record._id}>
                                {columns.map((field) => <td key={field.name} className="px-3 py-2">{cellText(field, record[field.name])}</td>)}
                                <td className="whitespace-nowrap px-3 py-2">
                                    <button type="button" onClick={() => openForm(record)} className="mr-3 font-semibold text-[#8a642d]">Edit</button>
                                    <button
                                        type="button"
                                        onClick={() => window.confirm(`Permanently delete this ${singular}?`) && onDelete(record._id)}
                                        className="font-semibold text-red-600"
                                    >
                                        Delete
                                    </button>
                                </td>
                            </tr>
                        ))}
                        {!filtered.length && (
                            <tr><td colSpan={columns.length + 1} className="px-3 py-6 text-center">No {plural} found.</td></tr>
                        )}
                    </tbody>
                </table>
            </div>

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
