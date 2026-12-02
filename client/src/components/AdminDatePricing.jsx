import { useState } from 'react';
import axios from 'axios';
import API_URL from '../config';
import { PlusCircle, Trash2, X } from 'lucide-react';

const EMPTY_RULE = { startDate: '', endDate: '', price: '', variationType: '', label: '' };

const formatDate = (dateKey) => new Date(`${dateKey}T00:00:00`).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
});

const AdminDatePricing = ({ farm, getAuthConfig, onSaved, onClose }) => {
    const [rules, setRules] = useState(() => (farm.datePrices || []).map((rule) => ({
        startDate: rule.startDate,
        endDate: rule.endDate,
        price: String(rule.price),
        variationType: rule.variationType || '',
        label: rule.label || ''
    })));
    const [draft, setDraft] = useState(EMPTY_RULE);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [message, setMessage] = useState('');

    const variations = (farm.variations || []).filter((variation) => variation.type);
    const today = new Date().toLocaleDateString('en-CA');

    const getVariationLabel = (type) => {
        if (!type) return 'All room options';
        return variations.find((variation) => variation.type === type)?.label || type;
    };

    const getBasePrice = (type) => {
        const variation = variations.find((item) => item.type === type);
        return Number(variation?.price || farm.price || 0);
    };

    const saveRules = async (nextRules) => {
        setSaving(true);
        setError('');
        setMessage('');
        try {
            const { data } = await axios.put(
                `${API_URL}/api/admin/farms/${farm._id}/date-prices`,
                { datePrices: nextRules.map((rule) => ({ ...rule, price: Number(rule.price) })) },
                getAuthConfig()
            );
            setRules(nextRules);
            onSaved(data);
            setMessage('Date prices saved.');
            return true;
        } catch (e) {
            setError(e?.response?.data?.message || 'Failed to save date prices');
            return false;
        } finally {
            setSaving(false);
        }
    };

    const onAdd = async (e) => {
        e.preventDefault();
        if (!draft.startDate || !draft.endDate || draft.price === '') {
            setError('Pick a start date, end date and price.');
            return;
        }
        if (draft.endDate < draft.startDate) {
            setError('End date must be on or after the start date.');
            return;
        }
        const saved = await saveRules([...rules, draft]);
        if (saved) setDraft(EMPTY_RULE);
    };

    const onRemove = (index) => {
        saveRules(rules.filter((_, ruleIndex) => ruleIndex !== index));
    };

    const sortedRules = rules
        .map((rule, index) => ({ ...rule, index }))
        .sort((a, b) => a.startDate.localeCompare(b.startDate));

    return (
        <div className="mb-8 rounded-xl border border-gray-100 bg-gray-50 p-5">
            <div className="flex items-start justify-between gap-4 mb-4">
                <div>
                    <h3 className="text-lg font-bold text-gray-800">Date prices · {farm.title}</h3>
                    <p className="text-sm text-gray-500">
                        Set a different nightly price for specific dates (weekends, festivals, peak season).
                        Other dates use the normal price of ₹{Number(farm.price || 0).toLocaleString('en-IN')}.
                    </p>
                </div>
                <button
                    type="button"
                    onClick={onClose}
                    className="rounded-full p-2 text-gray-500 hover:bg-gray-100"
                    title="Close"
                >
                    <X size={18} />
                </button>
            </div>

            {error && (
                <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
            )}
            {message && (
                <div className="mb-4 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">{message}</div>
            )}

            <form onSubmit={onAdd} className="grid grid-cols-1 md:grid-cols-6 gap-3 items-end">
                <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">From</label>
                    <input
                        type="date"
                        value={draft.startDate}
                        min={today}
                        onChange={(e) => setDraft((p) => ({ ...p, startDate: e.target.value, endDate: p.endDate || e.target.value }))}
                        className="w-full rounded-lg border border-gray-200 px-3 py-2 outline-none focus:ring-2 focus:ring-primary bg-white"
                        required
                    />
                </div>
                <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">To (night of)</label>
                    <input
                        type="date"
                        value={draft.endDate}
                        min={draft.startDate || today}
                        onChange={(e) => setDraft((p) => ({ ...p, endDate: e.target.value }))}
                        className="w-full rounded-lg border border-gray-200 px-3 py-2 outline-none focus:ring-2 focus:ring-primary bg-white"
                        required
                    />
                </div>
                <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">Price / night</label>
                    <input
                        type="number"
                        min="0"
                        value={draft.price}
                        onChange={(e) => setDraft((p) => ({ ...p, price: e.target.value }))}
                        className="w-full rounded-lg border border-gray-200 px-3 py-2 outline-none focus:ring-2 focus:ring-primary bg-white"
                        placeholder={String(getBasePrice(draft.variationType))}
                        required
                    />
                </div>
                <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">Applies to</label>
                    <select
                        value={draft.variationType}
                        onChange={(e) => setDraft((p) => ({ ...p, variationType: e.target.value }))}
                        className="w-full rounded-lg border border-gray-200 px-3 py-2 outline-none focus:ring-2 focus:ring-primary bg-white"
                    >
                        <option value="">All room options</option>
                        {variations.map((variation) => (
                            <option key={variation.type} value={variation.type}>
                                {variation.label || variation.type} (₹{variation.price})
                            </option>
                        ))}
                    </select>
                </div>
                <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">Note (optional)</label>
                    <input
                        value={draft.label}
                        onChange={(e) => setDraft((p) => ({ ...p, label: e.target.value }))}
                        className="w-full rounded-lg border border-gray-200 px-3 py-2 outline-none focus:ring-2 focus:ring-primary bg-white"
                        placeholder="e.g., New Year"
                        maxLength={80}
                    />
                </div>
                <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-primary text-white hover:bg-primary-800 disabled:opacity-60"
                >
                    <PlusCircle size={16} /> {saving ? 'Saving...' : 'Add'}
                </button>
            </form>
            <p className="mt-2 text-xs text-gray-500">
                Both dates are included: a guest staying the night of any date in the range pays this price for that night.
                If ranges overlap, the most recently added one wins, and a rule for a specific room option beats an "All room options" rule.
            </p>

            <div className="mt-5 overflow-x-auto">
                {sortedRules.length === 0 ? (
                    <div className="py-6 text-center text-sm text-gray-500">No date prices yet. All dates use the normal price.</div>
                ) : (
                    <table className="w-full bg-white rounded-lg">
                        <thead>
                            <tr className="border-b border-gray-200">
                                <th className="text-left py-2 px-3 text-sm font-semibold text-gray-600">Dates</th>
                                <th className="text-left py-2 px-3 text-sm font-semibold text-gray-600">Price / night</th>
                                <th className="text-left py-2 px-3 text-sm font-semibold text-gray-600">Applies to</th>
                                <th className="text-left py-2 px-3 text-sm font-semibold text-gray-600">Note</th>
                                <th className="text-right py-2 px-3 text-sm font-semibold text-gray-600">Remove</th>
                            </tr>
                        </thead>
                        <tbody>
                            {sortedRules.map((rule) => (
                                <tr key={rule.index} className={`border-b border-gray-100 ${rule.endDate < today ? 'opacity-50' : ''}`}>
                                    <td className="py-2 px-3 text-sm text-gray-800">
                                        {formatDate(rule.startDate)}
                                        {rule.endDate !== rule.startDate && ` – ${formatDate(rule.endDate)}`}
                                        {rule.endDate < today && <span className="ml-2 text-xs text-gray-500">(past)</span>}
                                    </td>
                                    <td className="py-2 px-3 text-sm font-semibold text-gray-900">
                                        ₹{Number(rule.price).toLocaleString('en-IN')}
                                        <span className="ml-1 text-xs font-normal text-gray-500">
                                            (normal ₹{getBasePrice(rule.variationType).toLocaleString('en-IN')})
                                        </span>
                                    </td>
                                    <td className="py-2 px-3 text-sm text-gray-700">{getVariationLabel(rule.variationType)}</td>
                                    <td className="py-2 px-3 text-sm text-gray-700">{rule.label || '—'}</td>
                                    <td className="py-2 px-3 text-right">
                                        <button
                                            type="button"
                                            onClick={() => onRemove(rule.index)}
                                            disabled={saving}
                                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-red-200 text-red-700 hover:bg-red-50 disabled:opacity-60"
                                        >
                                            <Trash2 size={14} />
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>
        </div>
    );
};

export default AdminDatePricing;
