import { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { Link, useNavigate } from 'react-router-dom';
import API_URL from '../config';
import { canOpenAdmin, useReadOnly } from '../utils/access';
import ViewerOverview from '../components/admin/ViewerOverview';
import RegisteredUsersSection from '../components/admin/RegisteredUsersSection';
import AdminBookingsSection from '../components/admin/AdminBookingsSection';
import PrivateCouponsSection from '../components/admin/PrivateCouponsSection';
import AdminFarmManager from '../components/AdminFarmManager';
import AdminCalendarSection from '../components/admin/AdminCalendarSection';

const formatDate = (date) => date ? new Date(date).toLocaleDateString('en-IN') : '-';
const formatDateKey = (date) => {
    const value = new Date(date);
    const year = value.getFullYear();
    const month = String(value.getMonth() + 1).padStart(2, '0');
    const day = String(value.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
};

const monthLabel = (date) => new Date(date).toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric'
});

const getMonthGrid = (date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const first = new Date(year, month, 1);
    const start = new Date(first);
    start.setDate(first.getDate() - first.getDay());

    return Array.from({ length: 42 }, (_, index) => {
        const day = new Date(start);
        day.setDate(start.getDate() + index);
        return day;
    });
};

const getBookingFarmId = (booking) => {
    if (!booking?.property) return '';
    return typeof booking.property === 'object' ? booking.property._id : booking.property;
};

const bookingIncludesDate = (booking, date) => {
    const key = formatDateKey(date);
    return key >= formatDateKey(booking.startDate) && key <= formatDateKey(booking.endDate);
};

const isActiveCalendarBooking = (booking) => !['Rejected', 'Cancelled'].includes(booking.status);

const isBlockedFarmDate = (farm, date) => {
    const day = date.getDay();
    return farm?.availability === 'Monday to Friday' && (day === 0 || day === 6);
};

const blockIncludesDate = (block, date) => {
    const key = formatDateKey(date);
    return key >= formatDateKey(block.startDate) && key <= formatDateKey(block.endDate);
};

const getBlockFarmId = (block) => {
    if (!block?.farm) return '';
    return typeof block.farm === 'object' ? block.farm._id : block.farm;
};

const getCalendarDayStatus = (farm, date, bookings, blockedDates, openDates = []) => {
    if (!farm) return { type: 'available', label: 'Available', bookings: [] };

    const dayBookings = bookings.filter((booking) => (
        getBookingFarmId(booking) === farm._id
        && isActiveCalendarBooking(booking)
        && bookingIncludesDate(booking, date)
    ));
    const manualBlocks = blockedDates.filter((block) => (
        getBlockFarmId(block) === farm._id && blockIncludesDate(block, date)
    ));
    const openedDates = openDates.filter((openDate) => (
        getBlockFarmId(openDate) === farm._id && blockIncludesDate(openDate, date)
    ));

    const booked = dayBookings.filter((booking) => ['Confirmed', 'Approved', 'Completed'].includes(booking.status));
    const pending = dayBookings.filter((booking) => booking.status === 'Pending');

    if (booked.length) return { type: 'booked', label: 'Booked', bookings: booked };
    if (pending.length) return { type: 'pending', label: 'Pending', bookings: pending };
    if (manualBlocks.length) return { type: 'blocked', label: 'Blocked', bookings: [], blocks: manualBlocks };
    if (openedDates.length) return { type: 'open', label: 'Unblocked', bookings: [], blocks: [], openDates: openedDates };
    if (isBlockedFarmDate(farm, date)) return { type: 'blocked', label: 'Blocked', bookings: [], blocks: [] };
    return { type: 'available', label: 'Available', bookings: [] };
};

const statusStyles = {
    booked: 'border-[#2f6b3a] bg-[#2f6b3a] text-white',
    pending: 'border-[#ead7b8] bg-[#fff6dd] text-[#8a642d]',
    blocked: 'border-[#ded6ca] bg-[#f1eee7] text-[#7b6a58]',
    open: 'border-[#b8d7ea] bg-[#eef8ff] text-[#245b7a]',
    available: 'border-[#ead7b8] bg-white text-[#645747]'
};

const getGuests = (guests) => {
    if (!guests) return '-';
    if (typeof guests === 'object') {
        return `${guests.adults || 0}${guests.children ? ` + ${guests.children} children` : ''}`;
    }
    return guests;
};
const csvEscape = (value) => `"${String(value ?? '').replace(/"/g, '""')}"`;
const getDefaultCouponForm = () => {
    const end = new Date();
    end.setDate(end.getDate() + 30);
    return {
        code: '',
        discountType: 'Percentage',
        discountValue: '',
        maxDiscount: '',
        usageLimit: '',
        startDate: formatDateKey(new Date()),
        endDate: formatDateKey(end),
        isActive: true
    };
};
const formatCouponDiscount = (coupon) => {
    if (!coupon) return '-';
    return coupon.discountType === 'Percentage'
        ? `${coupon.discountValue}%${coupon.maxDiscount ? ` up to Rs ${Number(coupon.maxDiscount).toLocaleString('en-IN')}` : ''}`
        : `Rs ${Number(coupon.discountValue || 0).toLocaleString('en-IN')}`;
};
const getBookingNetTotal = (booking) => (
    Math.max(0, Number(booking.totalPrice || 0) + Number(booking.tax || 0) - Number(booking.discountAmount || 0))
);

const Admin = () => {
    const [users, setUsers] = useState([]);
    const [bookings, setBookings] = useState([]);
    const [farms, setFarms] = useState([]);
    const [blockedDates, setBlockedDates] = useState([]);
    const [openDates, setOpenDates] = useState([]);
    const [stayBlocks, setStayBlocks] = useState([]);
    const [stays, setStays] = useState([]);
    const [coupons, setCoupons] = useState([]);
    const [couponForm, setCouponForm] = useState(getDefaultCouponForm);
    const [couponSaving, setCouponSaving] = useState(false);
    const [couponError, setCouponError] = useState('');
    const [selectedFarmId, setSelectedFarmId] = useState('');
    const [calendarMonth, setCalendarMonth] = useState(() => new Date());
    const [blockForm, setBlockForm] = useState({
        startDate: formatDateKey(new Date()),
        endDate: formatDateKey(new Date()),
        reason: ''
    });
    const [openForm, setOpenForm] = useState({
        startDate: formatDateKey(new Date()),
        endDate: formatDateKey(new Date()),
        cottages: [],
        reason: ''
    });
    const [blockSaving, setBlockSaving] = useState(false);
    const [blockError, setBlockError] = useState('');
    const [openSaving, setOpenSaving] = useState(false);
    const [openError, setOpenError] = useState('');
    const [openNotice, setOpenNotice] = useState('');
    const [bookingFilter, setBookingFilter] = useState('all');
    const [tab, setTab] = useState('calendar');
    const [loadError, setLoadError] = useState('');
    const { user } = useAuth();
    const readOnly = useReadOnly();
    const navigate = useNavigate();

    useEffect(() => {
        if (!user) {
            navigate('/login');
            return;
        }
        if (!canOpenAdmin(user)) {
            navigate('/');
            return;
        }
        fetchData();
    }, [user]);

    const authConfig = () => ({
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
    });

    const handleAddUser = async (email, role) => {
        await axios.post(`${API_URL}/api/admin/users`, { email, role }, authConfig());
        await fetchData();
    };

    const fetchData = async () => {
        try {
            if (!readOnly) {
                const usersRes = await axios.get(`${API_URL}/api/admin/users`, authConfig());
                setUsers(usersRes.data);
            }

            const farmsRes = await axios.get(`${API_URL}/api/admin/farms`, authConfig());
            setFarms(farmsRes.data);
            setSelectedFarmId((current) => current || (readOnly ? 'all' : farmsRes.data?.[0]?._id || ''));

            const bookingsRes = await axios.get(`${API_URL}/api/admin/bookings`, authConfig());
            setBookings(bookingsRes.data);

            const blockedDatesRes = await axios.get(`${API_URL}/api/admin/blocked-dates`, authConfig());
            setBlockedDates(blockedDatesRes.data);

            const openDatesRes = await axios.get(`${API_URL}/api/admin/open-dates`, authConfig());
            setOpenDates(openDatesRes.data);

            const stayBlocksRes = await axios.get(`${API_URL}/api/admin/business/calendar/blocks`, authConfig());
            setStayBlocks(stayBlocksRes.data);

            const staysRes = await axios.get(`${API_URL}/api/admin/business/stays`, authConfig());
            setStays(staysRes.data);

            if (!readOnly) {
                const couponsRes = await axios.get(`${API_URL}/api/admin/coupons`, authConfig());
                setCoupons(couponsRes.data);
            }
            setLoadError('');
        } catch (error) {
            console.error(error);
            setLoadError(error.response?.data?.message || 'Could not load everything. Refresh the page to try again.');
        }
    };

    const handleRoleUpdate = async (userId, newRole) => {
        try {
            await axios.put(`${API_URL}/api/admin/users/${userId}/role`, { role: newRole }, authConfig());
            await new Promise((resolve) => setTimeout(resolve, 200));
            fetchData();
        } catch (error) {
            console.error('Error updating role:', error);
            alert('Failed to update role');
        }
    };

    const handleDeleteUser = async (userId, email) => {
        if (email === user?.email) {
            alert('You cannot delete your own account while logged in.');
            return;
        }

        if (window.confirm('Are you sure you want to permanently delete this user?')) {
            try {
                await axios.delete(`${API_URL}/api/admin/users/${userId}`, authConfig());
                fetchData();
                alert('User deleted successfully');
            } catch (error) {
                console.error('Error deleting user:', error);
                alert('Failed to delete user');
            }
        }
    };

    const handleBookingStatus = async (bookingId, status) => {
        try {
            let rejectionReason = '';
            if (status === 'Rejected') {
                rejectionReason = window.prompt('Please enter a reason for rejection:');
                if (rejectionReason === null) return;
            }

            const booking = bookings.find((item) => item._id === bookingId);
            const isOnlinePaidBooking = booking && (
                booking.paymentMethod === 'Razorpay'
                || ['Authorized', 'Captured'].includes(booking.paymentStatus)
            );
            const isCodBooking = booking && (booking.paymentMethod === 'COD' || booking.paymentStatus === 'COD');

            await axios.put(`${API_URL}/api/admin/bookings/${bookingId}/status`, { status, rejectionReason }, authConfig());
            fetchData();
            alert(status === 'Rejected'
                ? `Booking rejected and guest email sent if configured.${isOnlinePaidBooking ? ' Refund notice included: any debited amount will be refunded within 7 working days.' : ''}${isCodBooking ? ' COD payment notice included: no online amount was collected.' : ''}`
                : 'Booking accepted and guest email sent if configured.');
        } catch (error) {
            console.error('Error updating booking status:', error);
            alert(error.response?.data?.message || 'Failed to update booking status');
        }
    };

    const handleDeleteBooking = async (bookingId) => {
        if (window.confirm('Are you sure you want to permanently delete this booking?')) {
            try {
                await axios.delete(`${API_URL}/api/admin/bookings/${bookingId}`, authConfig());
                fetchData();
                alert('Booking deleted successfully');
            } catch (error) {
                console.error('Error deleting booking:', error);
                alert(error.response?.data?.message || 'Failed to delete booking');
            }
        }
    };

    // The Bookings Table lists website bookings together with offline and Airbnb stays.
    const tableBookings = [...bookings, ...stays.map((stay) => ({
        _id: stay._id,
        isStay: true,
        propertyTitle: stay.units?.join(', ') || 'Unit not recorded',
        guestDetails: { name: stay.guest, phone: stay.phone },
        startDate: `${stay.stayStart}T00:00:00`,
        endDate: stay.stayEnd ? `${stay.stayEnd}T00:00:00` : undefined,
        createdAt: stay.bookedOn ? `${stay.bookedOn}T00:00:00` : undefined,
        guests: stay.guests,
        totalPrice: stay.price,
        paymentStatus: stay.source,
        origin: stay.origin,
        status: (stay.stayEnd || stay.stayStart) < formatDateKey(new Date()) ? 'Completed' : 'Confirmed'
    }))].sort((first, second) => new Date(second.startDate) - new Date(first.startDate));

    const downloadBookings = () => {
        const headers = [
            'Booking ID',
            'Property',
            'Location',
            'Guest Name',
            'Guest Phone',
            'Guest Email',
            'User Email',
            'Check-in',
            'Check-out',
            'Guests',
            'Base Price',
            'Tax',
            'Discount',
            'Total',
            'Payment Status',
            'Booking Status',
            'Rejection Reason',
            'Booked On'
        ];

        const rows = tableBookings.map((b) => [
            b._id,
            b.property?.title || b.propertyTitle || b.farm?.title || 'Unknown Property',
            b.property?.location || b.propertyLocation || b.farm?.location || '',
            b.guestDetails?.name || b.user?.name || '',
            b.guestDetails?.phone || '',
            b.guestDetails?.email || '',
            b.user?.email || '',
            formatDate(b.startDate),
            formatDate(b.endDate),
            getGuests(b.guests),
            b.totalPrice || 0,
            b.tax || 0,
            b.discountAmount || 0,
            getBookingNetTotal(b),
            b.paymentStatus || 'Pending',
            b.status || 'Pending',
            b.rejectionReason || '',
            formatDate(b.createdAt)
        ]);

        const csv = [headers, ...rows].map((row) => row.map(csvEscape).join(',')).join('\n');
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'brown-cows-all-bookings.csv';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    };

    const handleCouponFormChange = (field, value) => {
        setCouponForm((current) => ({ ...current, [field]: value }));
        setCouponError('');
    };

    const handleCreateCoupon = async (event) => {
        event.preventDefault();
        try {
            setCouponSaving(true);
            setCouponError('');
            const { data } = await axios.post(`${API_URL}/api/admin/coupons`, couponForm, authConfig());
            setCoupons((current) => [data, ...current]);
            setCouponForm(getDefaultCouponForm());
        } catch (error) {
            setCouponError(error.response?.data?.message || 'Could not create coupon.');
        } finally {
            setCouponSaving(false);
        }
    };

    const handleToggleCoupon = async (coupon) => {
        try {
            const payload = {
                code: coupon.code,
                discountType: coupon.discountType,
                discountValue: coupon.discountValue,
                maxDiscount: coupon.maxDiscount || '',
                usageLimit: coupon.usageLimit || '',
                startDate: formatDateKey(coupon.startDate),
                endDate: formatDateKey(coupon.endDate),
                isActive: !coupon.isActive
            };
            const { data } = await axios.put(`${API_URL}/api/admin/coupons/${coupon._id}`, payload, authConfig());
            setCoupons((current) => current.map((item) => (item._id === coupon._id ? data : item)));
        } catch (error) {
            alert(error.response?.data?.message || 'Could not update coupon.');
        }
    };

    const handleDeleteCoupon = async (couponId) => {
        if (!window.confirm('Delete this private coupon code?')) return;

        try {
            await axios.delete(`${API_URL}/api/admin/coupons/${couponId}`, authConfig());
            setCoupons((current) => current.filter((coupon) => coupon._id !== couponId));
        } catch (error) {
            alert(error.response?.data?.message || 'Could not delete coupon.');
        }
    };

    const selectedFarm = farms.find((farm) => farm._id === selectedFarmId);
    const calendarBookings = [...bookings, ...stayBlocks.map((block) => {
        const lastNight = new Date(`${block.endDate}T00:00:00`);
        lastNight.setDate(lastNight.getDate() - 1);
        return {
            _id: block._id,
            property: block.farm,
            status: 'Confirmed',
            startDate: `${block.startDate}T00:00:00`,
            endDate: lastNight,
            checkOut: `${block.endDate}T00:00:00`,
            guestDetails: { name: block.guest },
            source: [block.source, block.origin].filter((value, index) => value && value !== 'Not recorded' && (index === 0 || value !== block.source)).join(' · '),
            variation: { cottages: block.cottages }
        };
    })];
    const calendarDays = getMonthGrid(calendarMonth);
    const visibleMonth = calendarMonth.getMonth();
    const calendarStats = calendarDays.reduce((stats, day) => {
        if (day.getMonth() !== visibleMonth) return stats;
        const status = getCalendarDayStatus(selectedFarm, day, calendarBookings, blockedDates, openDates).type;
        stats[status] += 1;
        return stats;
    }, { booked: 0, pending: 0, blocked: 0, open: 0, available: 0 });
    const selectedFarmBlocks = blockedDates
        .filter((block) => getBlockFarmId(block) === selectedFarmId)
        .sort((a, b) => new Date(a.startDate) - new Date(b.startDate));
    const selectedFarmOpenDates = openDates
        .filter((openDate) => getBlockFarmId(openDate) === selectedFarmId)
        .sort((a, b) => new Date(a.startDate) - new Date(b.startDate));
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const filteredBookings = tableBookings.filter((booking) => {
        if (bookingFilter === 'pending') return booking.status === 'Pending';
        if (bookingFilter === 'upcoming') return new Date(booking.startDate) >= today && !['Cancelled', 'Rejected', 'Completed'].includes(booking.status);
        if (bookingFilter === 'cod') return booking.paymentStatus === 'COD' || booking.paymentMethod === 'COD';
        if (bookingFilter === 'paid') return ['Authorized', 'Captured'].includes(booking.paymentStatus);
        if (bookingFilter === 'rejected') return booking.status === 'Rejected';
        return true;
    });
    const quickFilters = [
        { key: 'all', label: 'All', count: tableBookings.length },
        { key: 'pending', label: 'Pending', count: tableBookings.filter((booking) => booking.status === 'Pending').length },
        { key: 'upcoming', label: 'Upcoming', count: tableBookings.filter((booking) => new Date(booking.startDate) >= today && !['Cancelled', 'Rejected', 'Completed'].includes(booking.status)).length },
        { key: 'cod', label: 'COD', count: tableBookings.filter((booking) => booking.paymentStatus === 'COD' || booking.paymentMethod === 'COD').length },
        { key: 'paid', label: 'Paid', count: tableBookings.filter((booking) => ['Authorized', 'Captured'].includes(booking.paymentStatus)).length },
        { key: 'rejected', label: 'Rejected', count: tableBookings.filter((booking) => booking.status === 'Rejected').length },
        { key: 'blocked', label: 'Blocked Dates', count: blockedDates.length }
    ];

    const shiftCalendarMonth = (direction) => {
        setCalendarMonth((current) => new Date(current.getFullYear(), current.getMonth() + direction, 1));
    };

    const handleSelectedFarmChange = (farmId) => {
        setSelectedFarmId(farmId);
        setOpenForm((current) => ({ ...current, cottages: [] }));
        setBlockError('');
        setOpenError('');
        setOpenNotice('');
    };

    const handleBlockFormChange = (field, value) => {
        setBlockForm((current) => ({ ...current, [field]: value }));
        setBlockError('');
    };

    const handleOpenFormChange = (field, value) => {
        setOpenForm((current) => ({ ...current, [field]: value }));
        setOpenError('');
        setOpenNotice('');
    };

    const handlePrepareUnblockDate = (dateValue) => {
        setOpenForm({
            startDate: dateValue,
            endDate: dateValue,
            cottages: [],
            reason: ''
        });
        setOpenError('');
        setOpenNotice('');

        window.requestAnimationFrame(() => {
            document.getElementById('unblock-dates-form')?.scrollIntoView({
                behavior: 'smooth',
                block: 'center'
            });
        });
    };

    const handleCreateBlockedDate = async (event) => {
        event.preventDefault();
        if (!selectedFarmId) return;

        if (!blockForm.startDate || !blockForm.endDate) {
            setBlockError('Please select start and end dates.');
            return;
        }

        if (new Date(blockForm.endDate) < new Date(blockForm.startDate)) {
            setBlockError('End date must be the same as or after start date.');
            return;
        }

        try {
            setBlockSaving(true);
            const { data } = await axios.post(`${API_URL}/api/admin/blocked-dates`, {
                farm: selectedFarmId,
                startDate: blockForm.startDate,
                endDate: blockForm.endDate,
                reason: blockForm.reason
            }, authConfig());

            setBlockedDates((current) => [...current, data]);
            setBlockForm({
                startDate: blockForm.startDate,
                endDate: blockForm.endDate,
                reason: ''
            });
        } catch (error) {
            setBlockError(error.response?.data?.message || 'Could not block dates.');
        } finally {
            setBlockSaving(false);
        }
    };

    const handleCreateOpenDate = async (event) => {
        event.preventDefault();
        if (!selectedFarmId) return;

        if (!openForm.startDate || !openForm.endDate) {
            setOpenError('Please select start and end dates.');
            return;
        }

        if (new Date(openForm.endDate) < new Date(openForm.startDate)) {
            setOpenError('End date must be the same as or after start date.');
            return;
        }

        try {
            setOpenSaving(true);
            const { data } = await axios.post(`${API_URL}/api/admin/open-dates`, {
                farm: selectedFarmId,
                startDate: openForm.startDate,
                endDate: openForm.endDate,
                cottages: openForm.cottages,
                reason: openForm.reason
            }, authConfig());

            await fetchData();
            setOpenNotice(data.message || 'Dates unblocked and available for client booking.');
            setOpenForm({
                startDate: openForm.startDate,
                endDate: openForm.endDate,
                cottages: [],
                reason: ''
            });
        } catch (error) {
            setOpenError(error.response?.data?.message || 'Could not open dates.');
            setOpenNotice('');
        } finally {
            setOpenSaving(false);
        }
    };

    const handleDeleteBlockedDate = async (blockId) => {
        if (!window.confirm('Unblock this manually blocked date range for booking?')) return;

        try {
            const { data } = await axios.delete(`${API_URL}/api/admin/blocked-dates/${blockId}`, authConfig());
            await fetchData();
            setOpenNotice(data.message || 'Dates unblocked and available for client booking.');
        } catch (error) {
            console.error('Error deleting blocked date:', error);
            alert(error.response?.data?.message || 'Could not remove blocked date.');
        }
    };

    const handleDeleteOpenDate = async (openDateId) => {
        if (!window.confirm('Remove this unblock permission? Restricted dates may become unavailable again.')) return;

        try {
            await axios.delete(`${API_URL}/api/admin/open-dates/${openDateId}`, authConfig());
            setOpenDates((current) => current.filter((openDate) => openDate._id !== openDateId));
        } catch (error) {
            console.error('Error deleting open date:', error);
            alert(error.response?.data?.message || 'Could not remove opened date.');
        }
    };

    const calendar = (
        <AdminCalendarSection
            readOnly={readOnly}
            farms={farms}
            selectedFarmId={selectedFarmId}
            onSelectedFarmChange={handleSelectedFarmChange}
            calendarMonth={calendarMonth}
            monthLabel={monthLabel}
            shiftCalendarMonth={shiftCalendarMonth}
            calendarStats={calendarStats}
            statusStyles={statusStyles}
            blockForm={blockForm}
            openForm={openForm}
            blockError={blockError}
            openError={openError}
            openNotice={openNotice}
            blockSaving={blockSaving}
            openSaving={openSaving}
            onBlockFormChange={handleBlockFormChange}
            onOpenFormChange={handleOpenFormChange}
            onCreateBlockedDate={handleCreateBlockedDate}
            onCreateOpenDate={handleCreateOpenDate}
            onPrepareUnblockDate={handlePrepareUnblockDate}
            selectedFarmBlocks={selectedFarmBlocks}
            selectedFarmOpenDates={selectedFarmOpenDates}
            onDeleteBlockedDate={handleDeleteBlockedDate}
            onDeleteOpenDate={handleDeleteOpenDate}
            calendarDays={calendarDays}
            formatDateKey={formatDateKey}
            getCalendarDayStatus={getCalendarDayStatus}
            selectedFarm={selectedFarm}
            bookings={calendarBookings}
            blockedDates={blockedDates}
            openDates={openDates}
            visibleMonth={visibleMonth}
            formatDate={formatDate}
        />
    );

    // Viewers get the calendar with upcoming stays, revenue and leads, nothing else.
    if (readOnly) {
        return (
            <div className="mx-auto flex w-full max-w-7xl flex-col px-2 py-5 sm:px-4 sm:py-8">
                <h1 className="mb-4 text-2xl font-bold text-[#211b14] sm:mb-6 sm:text-3xl">Dashboard</h1>
                <ViewerOverview>{calendar}</ViewerOverview>
            </div>
        );
    }

    const pendingCount = tableBookings.filter((booking) => booking.status === 'Pending').length;
    const tabs = [
        { key: 'calendar', label: 'Calendar' },
        { key: 'bookings', label: pendingCount ? `Bookings (${pendingCount} pending)` : 'Bookings' },
        { key: 'properties', label: 'Properties' },
        { key: 'coupons', label: 'Coupons' },
        { key: 'users', label: 'Users' }
    ];

    return (
        <div className="mx-auto flex w-full max-w-7xl flex-col px-2 py-5 sm:px-4 sm:py-8">
            <div className="mb-5 flex flex-col justify-between gap-3 md:flex-row md:items-center">
                <h1 className="text-2xl font-bold text-[#211b14] sm:text-3xl">Admin Dashboard</h1>
                <Link to="/admin/business" className="rounded-lg bg-[#211b14] px-4 py-2 text-center text-sm font-semibold text-white">
                    Business Dashboard
                </Link>
            </div>

            {loadError && <p className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{loadError}</p>}

            <div className="mb-5 flex flex-wrap gap-2">
                {tabs.map((item) => (
                    <button
                        key={item.key}
                        type="button"
                        aria-pressed={tab === item.key}
                        onClick={() => {
                            // Pick up farms added or edited under Properties.
                            if (tab === 'properties' && item.key !== 'properties') fetchData();
                            setTab(item.key);
                        }}
                        className={`rounded-full border px-4 py-2 text-sm font-semibold ${tab === item.key ? 'border-[#211b14] bg-[#211b14] text-white' : 'border-[#ead7b8] bg-white text-[#645747]'}`}
                    >
                        {item.label}
                    </button>
                ))}
            </div>

            {tab === 'calendar' && calendar}

            {tab === 'bookings' && (
                <AdminBookingsSection
                    readOnly={readOnly}
                    bookingFilter={bookingFilter}
                    setBookingFilter={setBookingFilter}
                    quickFilters={quickFilters}
                    filteredBookings={filteredBookings}
                    blockedDates={blockedDates}
                    bookings={tableBookings}
                    downloadBookings={downloadBookings}
                    onDeleteBlockedDate={handleDeleteBlockedDate}
                    onBookingStatus={handleBookingStatus}
                    onDeleteBooking={handleDeleteBooking}
                    formatDate={formatDate}
                    getGuests={getGuests}
                    getBookingNetTotal={getBookingNetTotal}
                />
            )}

            {tab === 'properties' && <AdminFarmManager />}

            {tab === 'coupons' && (
                <PrivateCouponsSection
                    readOnly={readOnly}
                    coupons={coupons}
                    couponForm={couponForm}
                    couponError={couponError}
                    couponSaving={couponSaving}
                    onCouponFormChange={handleCouponFormChange}
                    onCreateCoupon={handleCreateCoupon}
                    onToggleCoupon={handleToggleCoupon}
                    onDeleteCoupon={handleDeleteCoupon}
                    formatDate={formatDate}
                    formatCouponDiscount={formatCouponDiscount}
                />
            )}

            {tab === 'users' && (
                <RegisteredUsersSection
                    readOnly={readOnly}
                    onAddUser={handleAddUser}
                    users={users}
                    currentEmail={user?.email}
                    onRoleUpdate={handleRoleUpdate}
                    onDeleteUser={handleDeleteUser}
                />
            )}
        </div>
    );
};

export default Admin;
