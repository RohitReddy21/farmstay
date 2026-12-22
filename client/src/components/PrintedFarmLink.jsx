import { useEffect, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import axios from 'axios';
import API_URL from '../config';

// QR codes in published videos point at a farm ID that can change when farm records are
// recreated. Resolve the farm by title and keep the query string so UTM tracking survives.
const PrintedFarmLink = ({ title }) => {
    const { search } = useLocation();
    const [target, setTarget] = useState(null);

    useEffect(() => {
        axios.get(`${API_URL}/api/farms`)
            .then(({ data }) => {
                const farm = data.find((item) => item.title === title);
                setTarget(farm ? `/farm/${farm._id}` : '/farms');
            })
            .catch(() => setTarget('/farms'));
    }, [title]);

    if (!target) return <div className="py-20 text-center text-gray-600">Loading...</div>;
    return <Navigate to={{ pathname: target, search }} replace />;
};

export default PrintedFarmLink;
