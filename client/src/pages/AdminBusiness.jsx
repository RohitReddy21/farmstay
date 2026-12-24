import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import API_URL from '../config';
import { useAuth } from '../context/AuthContext';
import { useReadOnly } from '../utils/access';
import BusinessOverview from '../components/admin/BusinessOverview';
import BusinessRecords from '../components/admin/BusinessRecords';
import { RECORD_TYPES } from '../components/admin/businessConfig';

const authConfig = () => ({
    headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
});

const IMPORT_BATCH = 40;

const AdminBusiness = () => {
    const { user } = useAuth();
    const readOnly = useReadOnly();
    const navigate = useNavigate();
    const [data, setData] = useState({ orders: [], stays: [], leads: [] });
    const [tab, setTab] = useState('overview');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');
    const [importing, setImporting] = useState(false);

    const url = (path) => `${API_URL}/api/admin/business/${path}`;

    const load = useCallback(async () => {
        try {
            const types = readOnly ? ['orders', 'stays'] : ['orders', 'stays', 'leads'];
            const [orders, stays, leads] = await Promise.all(
                types.map((type) => axios.get(`${API_URL}/api/admin/business/${type}`, authConfig()))
            );
            setData({ orders: orders.data, stays: stays.data, leads: leads?.data || [] });
            setError('');
        } catch (err) {
            setError(err.response?.data?.message || 'Could not load business data.');
        } finally {
            setLoading(false);
        }
    }, [readOnly]);

    useEffect(() => {
        if (!user) {
            navigate('/login');
            return;
        }
        if (user.role !== 'admin') {
            navigate(user.role === 'viewer' ? '/admin' : '/');
            return;
        }
        load();
    }, [user, navigate, load]);

    const saveRecord = async (type, record) => {
        if (record._id) await axios.put(url(`${type}/${record._id}`), record, authConfig());
        else await axios.post(url(type), record, authConfig());
        await load();
    };

    const deleteRecord = async (type, id) => {
        try {
            await axios.delete(url(`${type}/${id}`), authConfig());
            await load();
        } catch (err) {
            setError(err.response?.data?.message || 'Could not delete the record.');
        }
    };

    const importFile = async (event) => {
        const file = event.target.files?.[0];
        event.target.value = '';
        if (!file) return;

        setImporting(true);
        setNotice('');
        setError('');
        try {
            const parsed = JSON.parse(await file.text());
            let added = 0;
            let skipped = 0;
            for (const type of Object.keys(RECORD_TYPES)) {
                const records = parsed[type] || [];
                for (let i = 0; i < records.length; i += IMPORT_BATCH) {
                    const res = await axios.post(url(`${type}/import`), { records: records.slice(i, i + IMPORT_BATCH) }, authConfig());
                    added += res.data.added;
                    skipped += res.data.skipped;
                }
            }
            setNotice(`Import finished: ${added} added, ${skipped} already in the database.`);
        } catch (err) {
            setError(err.response?.data?.message || `Import failed: ${err.message}`);
        } finally {
            await load();
            setImporting(false);
        }
    };

    const tabs = [
        { key: 'overview', label: 'Overview' },
        ...Object.entries(RECORD_TYPES).map(([key, config]) => ({ key, label: `${config.label} (${data[key].length})` }))
    ];

    return (
        <div className="mx-auto w-full max-w-7xl px-3 py-5 sm:px-4 sm:py-8">
            <div className="mb-6 flex flex-col justify-between gap-4 md:flex-row md:items-center">
                <div>
                    <Link to="/admin" className="text-sm font-semibold text-[#8a642d]">← {readOnly ? 'Calendar' : 'Admin Dashboard'}</Link>
                    <h1 className="text-3xl font-bold text-[#211b14]">{readOnly ? 'Revenue Dashboard' : 'Business Dashboard'}</h1>
                </div>
                {!readOnly && (
                    <label className="cursor-pointer rounded-lg border border-[#ead7b8] bg-white px-4 py-2 text-sm font-semibold text-[#645747]">
                        {importing ? 'Importing…' : 'Import records'}
                        <input type="file" accept="application/json,.json" className="hidden" onChange={importFile} disabled={importing} />
                    </label>
                )}
            </div>

            {error && <p className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
            {notice && <p className="mb-4 rounded-lg bg-[#eef7e9] px-4 py-3 text-sm text-[#2f5f32]">{notice}</p>}

            <div className={readOnly ? 'hidden' : 'mb-6 flex flex-wrap gap-2'}>
                {tabs.map((item) => (
                    <button
                        key={item.key}
                        type="button"
                        onClick={() => setTab(item.key)}
                        className={`rounded-full border px-4 py-2 text-sm font-semibold ${tab === item.key ? 'border-[#211b14] bg-[#211b14] text-white' : 'border-[#ead7b8] bg-white text-[#645747]'}`}
                    >
                        {item.label}
                    </button>
                ))}
            </div>

            {loading && <p className="text-[#7b6a58]">Loading…</p>}
            {!loading && tab === 'overview' && <BusinessOverview {...data} />}
            {!loading && tab !== 'overview' && (
                <BusinessRecords
                    readOnly={readOnly}
                    key={tab}
                    type={tab}
                    records={data[tab]}
                    onSave={(record) => saveRecord(tab, record)}
                    onDelete={(id) => deleteRecord(tab, id)}
                />
            )}
        </div>
    );
};

export default AdminBusiness;
