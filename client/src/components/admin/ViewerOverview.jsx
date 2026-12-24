import { useEffect, useState } from 'react';
import axios from 'axios';
import API_URL from '../../config';
import BusinessOverview from './BusinessOverview';

// Revenue and leads overview shown to viewers on the Admin page.
const ViewerOverview = () => {
    const [data, setData] = useState(null);
    const [error, setError] = useState('');

    useEffect(() => {
        const headers = { Authorization: `Bearer ${localStorage.getItem('token')}` };
        Promise.all(['orders', 'stays', 'leads'].map((type) => axios.get(`${API_URL}/api/admin/business/${type}`, { headers })))
            .then(([orders, stays, leads]) => setData({ orders: orders.data, stays: stays.data, leads: leads.data }))
            .catch(() => setError('Could not load revenue and leads. Please refresh.'));
    }, []);

    if (!data) return <p className="mb-6 text-sm text-[#7b6a58]">{error || 'Loading revenue and leads...'}</p>;
    return <div className="mb-6"><BusinessOverview {...data} viewer /></div>;
};

export default ViewerOverview;
