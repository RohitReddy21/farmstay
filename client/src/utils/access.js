import { useAuth } from '../context/AuthContext';

// Viewers can open the admin pages but not change anything. The server enforces this too.
export const canOpenAdmin = (user) => ['admin', 'viewer'].includes(user?.role);
export const useReadOnly = () => useAuth().user?.role === 'viewer';
