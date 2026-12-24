import { useEffect, useState } from 'react';
import axios from 'axios';
import API_URL from '../../config';
import BusinessOverview from './BusinessOverview';

// The viewer's Dashboard: revenue, then the calendar passed in as children, then leads.
const ViewerOverview = ({ children }) => {
    const [data, setData] = useState(null);
    const [error, setError] = useState('');

    useEffect(() => {
        const headers = { Authorization: `Bearer ${localStorage.getItem('token')}` };
        Promise.all(['orders', 'stays', 'leads'].map((type) => axios.get(`${API_URL}/api/admin/business/${type}`, { headers })))
            .then(([orders, stays, leads]) => setData({ orders: orders.data, stays: stays.data, leads: leads.data }))
            .catch(() => setError('Could not load revenue and leads. Please refresh.'));
    }, []);

    if (!data) {
        return (
            <>
                <p className="mb-6 text-sm text-[#7b6a58]">{error || 'Loading revenue and leads...'}</p>
                {children}
            </>
        );
    }
    return <div className="mb-6"><BusinessOverview {...data} viewer>{children}</BusinessOverview></div>;
};

export default ViewerOverview;
