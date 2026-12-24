import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import AdminFarmManager from '../components/AdminFarmManager';

const AdminDashboard = () => {
    const { user } = useAuth();
    const navigate = useNavigate();

    useEffect(() => {
        if (!user) navigate('/login');
        else if (user.role !== 'admin') navigate(user.role === 'viewer' ? '/admin' : '/');
    }, [user, navigate]);

    if (user?.role !== 'admin') return null;

    return (
        <div className="mx-auto w-full max-w-7xl px-2 py-5 sm:px-4 sm:py-8">
            <Link to="/admin" className="text-sm font-semibold text-[#8a642d]">← Admin Dashboard</Link>
            <h1 className="text-2xl font-bold text-[#211b14] sm:text-3xl">Properties</h1>
            <AdminFarmManager />
        </div>
    );
};

export default AdminDashboard;
