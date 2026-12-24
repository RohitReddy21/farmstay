const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Verify Token (Any authenticated user)
const verifyToken = async (req, res, next) => {
    try {
        const token = req.headers.authorization?.split(' ')[1];

        if (!token) {
            return res.status(401).json({ message: 'No token provided' });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        const user = await User.findById(decoded._id).select('-password');
        if (!user) {
            return res.status(401).json({ message: 'User not found' });
        }

        req.user = user;
        next();
    } catch (error) {
        return res.status(401).json({ message: 'Invalid token' });
    }
};

// Attach user when a token is present, but allow public requests through.
const optionalAuth = async (req, res, next) => {
    try {
        const token = req.headers.authorization?.split(' ')[1];

        if (!token) {
            req.user = null;
            return next();
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findById(decoded._id).select('-password');

        req.user = user || null;
        return next();
    } catch (error) {
        req.user = null;
        return next();
    }
};

// The only data a Viewer can read: what the calendar, revenue and leads need.
const VIEWER_PATHS = [
    '/api/admin/farms',
    '/api/admin/bookings',
    '/api/admin/blocked-dates',
    '/api/admin/open-dates',
    '/api/admin/business/calendar/blocks',
    '/api/admin/business/orders',
    '/api/admin/business/stays',
    '/api/admin/business/leads'
];

// Verify Admin Role. Viewers may read the data above but never change anything.
const verifyAdmin = async (req, res, next) => {
    try {
        const token = req.headers.authorization?.split(' ')[1];

        if (!token) {
            return res.status(401).json({ message: 'No token provided' });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        const user = await User.findById(decoded._id);

        const viewerRead = user?.role === 'viewer'
            && ['GET', 'HEAD'].includes(req.method)
            && VIEWER_PATHS.includes(`${req.baseUrl}${req.path}`.replace(/\/$/, ''));

        if (!user || (user.role !== 'admin' && !viewerRead)) {
            return res.status(403).json({ message: 'Access denied. Admin only.' });
        }

        req.user = user;
        next();
    } catch (error) {
        return res.status(401).json({ message: 'Invalid token' });
    }
};

module.exports = { verifyAdmin, verifyToken, optionalAuth };
