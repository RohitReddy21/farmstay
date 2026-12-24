import { useState } from 'react';
import { Ban, CalendarDays, ChevronLeft, ChevronRight, Loader, LockOpen, Plus, Trash2 } from 'lucide-react';

const AdminCalendarSection = ({
    farms,
    selectedFarmId,
    onSelectedFarmChange,
    calendarMonth,
    monthLabel,
    shiftCalendarMonth,
    calendarStats,
    statusStyles,
    blockForm,
    openForm,
    blockError,
    openError,
    openNotice,
    blockSaving,
    openSaving,
    onBlockFormChange,
    onOpenFormChange,
    onCreateBlockedDate,
    onCreateOpenDate,
    onPrepareUnblockDate,
    selectedFarmBlocks,
    selectedFarmOpenDates,
    onDeleteBlockedDate,
    onDeleteOpenDate,
    calendarDays,
    formatDateKey,
    getCalendarDayStatus,
    selectedFarm,
    bookings,
    blockedDates,
    openDates,
    visibleMonth,
    formatDate,
    readOnly
}) => {
    const [selectedDay, setSelectedDay] = useState('');
    const selectedFarmCottageOptions = Array.from(new Set(
        (selectedFarm?.variations || []).flatMap((variation) => variation.availableCottages || [])
    ));
    const showAll = selectedFarmId === 'all';
    const canEdit = !readOnly && !showAll;
    const shortName = (farm) => String(farm?.title || '').replace(/^(Traditional|Luxury)\s+/, '').replace(/\s+Farm Stay$/, '').replace(' - ', ' ');
    const guestName = (booking) => booking.guestDetails?.name || booking.user?.name || 'Guest';
    const cottageNames = (booking) => (booking.variation?.cottages || []).map((name) => `Cottage ${name.split('-').pop().trim()}`);

    // Booked days before today are completed stays, shown in their own colour.
    const markCompleted = (day, result) => (result.type === 'booked' && formatDateKey(day) < todayKey
        ? { ...result, type: 'completed', label: 'Completed' }
        : result);

    // What one day shows: a status, plus a chip for each guest.
    const buildDay = (day) => {
        if (!showAll) {
            const status = getCalendarDayStatus(selectedFarm, day, bookings, blockedDates, openDates);
            const chips = status.bookings.map((booking) => ({
                key: booking._id,
                name: guestName(booking),
                detail: [readOnly ? null : booking.source || 'Website', ...cottageNames(booking)].filter(Boolean).join(' · '),
                pending: booking.status === 'Pending'
            }));
            return { ...status, chips };
        }

        const perFarm = farms.map((farm) => ({ farm, ...getCalendarDayStatus(farm, day, bookings, blockedDates, openDates) }));
        const guests = new Map();
        perFarm.forEach(({ farm, bookings: list }) => list.forEach((booking) => {
            const key = `${guestName(booking)}|${booking.status === 'Pending'}`;
            const chip = guests.get(key) || { key, name: guestName(booking), places: [], pending: booking.status === 'Pending' };
            if (!chip.places.includes(shortName(farm))) chip.places.push(shortName(farm));
            guests.set(key, chip);
        }));
        const chips = [...guests.values()].map((chip) => ({ ...chip, detail: chip.places.join(', ') }));
        const blockedPlaces = perFarm.filter((status) => status.type === 'blocked').map((status) => shortName(status.farm));

        if (chips.length) {
            const pending = chips.every((chip) => chip.pending);
            return { type: pending ? 'pending' : 'booked', label: pending ? 'Pending' : 'Booked', chips, blockedPlaces };
        }
        if (blockedPlaces.length) return { type: 'blocked', label: 'Blocked', chips, blockedPlaces };
        return { type: 'available', label: 'Available', chips };
    };

    const todayKey = formatDateKey(new Date());
    const getDay = (day) => markCompleted(day, buildDay(day));
    const upcomingGroups = new Map();
    bookings
        .filter((booking) => !['Rejected', 'Cancelled'].includes(booking.status) && formatDateKey(booking.endDate) >= todayKey)
        .forEach((booking) => {
            const farmId = booking.property?._id || booking.property;
            if (!showAll && farmId !== selectedFarmId) return;
            const start = formatDateKey(booking.startDate);
            const checkOut = formatDateKey(booking.checkOut || booking.endDate);
            const key = `${guestName(booking)}|${start}|${checkOut}`;
            const stay = upcomingGroups.get(key) || { key, name: guestName(booking), start, checkOut, places: [], pending: booking.status === 'Pending' };
            const place = shortName(farms.find((farm) => farm._id === farmId));
            if (place && !stay.places.includes(place)) stay.places.push(place);
            upcomingGroups.set(key, stay);
        });
    const upcoming = [...upcomingGroups.values()].sort((first, second) => first.start.localeCompare(second.start));
    const longDay = (key) => new Date(`${key}T00:00:00`).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });

    const monthKeys = calendarDays.filter((day) => day.getMonth() === visibleMonth).map((day) => formatDateKey(day));
    const activeKey = [selectedDay, todayKey].find((key) => monthKeys.includes(key)) || monthKeys[0];
    const activeDay = calendarDays.find((day) => formatDateKey(day) === activeKey);
    const activeStatus = activeDay && farms.length ? getDay(activeDay) : null;

    const dayDetails = (status, dayKey, limit) => (
        <>
            {status.chips.slice(0, limit ? 2 : undefined).map((chip) => (
                <div
                    key={chip.key}
                    title={[chip.name, chip.detail].filter(Boolean).join(' · ')}
                    className={`mb-1 rounded-md px-2 py-1 text-white ${chip.pending ? 'bg-[#8a642d]' : dayKey < todayKey ? 'bg-[#3f5f8a]' : 'bg-[#2f6b3a]'}`}
                >
                    <div className="break-words text-xs font-bold">{chip.name}</div>
                    {chip.detail && <div className="text-[10px] leading-tight opacity-90">{chip.detail}</div>}
                </div>
            ))}
            {limit && status.chips.length > 2 && (
                <div className="text-[11px] font-semibold text-[#7a5527]">+{status.chips.length - 2} more</div>
            )}
            {!readOnly && status.blocks?.slice(0, 1).map((block) => (
                <div key={block._id} className="mb-1 break-words rounded-md bg-[#f1eee7] px-2 py-1 text-[11px] font-semibold text-[#7b6a58]">
                    {block.reason || 'Manual block'}
                </div>
            ))}
            {status.blockedPlaces?.length > 0 && (
                <div className="mb-1 rounded-md bg-[#f1eee7] px-2 py-1 text-[10px] font-semibold leading-tight text-[#7b6a58]">
                    Blocked: {status.blockedPlaces.join(', ')}
                </div>
            )}
            {!readOnly && status.openDates?.slice(0, 1).map((openDate) => (
                <div key={openDate._id} className="mb-1 break-words rounded-md bg-[#eef8ff] px-2 py-1 text-[11px] font-semibold text-[#245b7a]">
                    {openDate.cottages?.length ? openDate.cottages.join(', ') : 'Unblocked for booking'}
                </div>
            ))}
            {canEdit && status.type === 'blocked' && (
                <button
                    type="button"
                    onClick={() => onPrepareUnblockDate(dayKey)}
                    className="mt-1 inline-flex items-center gap-1 rounded-md border border-[#b8d7ea] bg-[#eef8ff] px-2 py-1 text-[11px] font-bold text-[#245b7a] transition hover:bg-[#dceffc]"
                >
                    <LockOpen size={12} />
                    Unblock
                </button>
            )}
        </>
    );
    const cellTone = { completed: 'bg-[#dbe5f3]', booked: 'bg-[#dcefd5]', pending: 'bg-[#fff0c2]', blocked: 'bg-[#e9e4da]', open: 'bg-[#e3f3ff]', available: 'bg-white' };

    const styles = { ...statusStyles, completed: 'border-[#3f5f8a] bg-[#3f5f8a] text-white' };

    return (
    <section className="order-5 mb-8 rounded-xl border border-[#ead7b8] bg-white p-3 shadow-md sm:p-6">
        <div className="mb-5 flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div>
                <div className="flex items-center gap-2 text-[#7a5527]">
                    <CalendarDays size={22} />
                    <h2 className="text-xl font-bold text-gray-800">{readOnly ? 'Booking Calendar' : 'Admin Calendar View'}</h2>
                </div>
                <p className="mt-1 text-sm text-gray-500">
                    View booked, pending, blocked, and available dates by property.
                </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <select
                    value={selectedFarmId}
                    onChange={(event) => onSelectedFarmChange(event.target.value)}
                    className="rounded-lg border border-[#ead7b8] bg-[#fffaf1] px-3 py-2 text-sm font-semibold text-[#211b14] outline-none focus:border-primary"
                >
                    <option value="all">All properties</option>
                    {farms.map((farm) => (
                        <option key={farm._id} value={farm._id}>
                            {farm.title}
                        </option>
                    ))}
                </select>

                <div className="flex items-center justify-between rounded-lg border border-[#ead7b8] bg-[#fffaf1]">
                    <button
                        type="button"
                        onClick={() => shiftCalendarMonth(-1)}
                        className="p-3 text-[#7a5527] transition hover:bg-[#f8efdf] sm:p-2"
                        aria-label="Previous month"
                    >
                        <ChevronLeft size={20} />
                    </button>
                    <span className="min-w-[150px] px-3 text-center text-sm font-bold text-[#211b14]">
                        {monthLabel(calendarMonth)}
                    </span>
                    <button
                        type="button"
                        onClick={() => shiftCalendarMonth(1)}
                        className="p-3 text-[#7a5527] transition hover:bg-[#f8efdf] sm:p-2"
                        aria-label="Next month"
                    >
                        <ChevronRight size={20} />
                    </button>
                </div>
            </div>
        </div>

        {farms.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#ead7b8] bg-[#fffaf1] p-8 text-center text-gray-500">
                No farms available for calendar view.
            </div>
        ) : (
            <>
                <div className={showAll ? 'hidden' : 'mb-4 grid grid-cols-3 gap-2 sm:grid-cols-5'}>
                    {[
                        ['booked', 'Booked', calendarStats.booked],
                        ['pending', 'Pending', calendarStats.pending],
                        ['blocked', 'Blocked', calendarStats.blocked],
                        ['open', 'Unblocked', calendarStats.open],
                        ['available', 'Available', calendarStats.available]
                    ].map(([key, label, count]) => (
                        <div key={key} className={`rounded-xl border px-3 py-2 text-sm font-bold ${statusStyles[key]}`}>
                            <div>{label}</div>
                            <div className="text-lg">{count}</div>
                        </div>
                    ))}
                </div>

                {canEdit && (
                    <div className="mb-4 grid gap-4 lg:grid-cols-2">
                        <form onSubmit={onCreateBlockedDate} className="rounded-xl border border-[#ead7b8] bg-[#fffaf1] p-4">
                            <div className="mb-3 flex items-center gap-2 text-[#7a5527]">
                                <Ban size={18} />
                                <h3 className="font-bold text-[#211b14]">Block Dates Manually</h3>
                            </div>

                            {blockError && (
                                <div className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-semibold text-red-700">
                                    {blockError}
                                </div>
                            )}

                            <div className="grid gap-3 sm:grid-cols-3">
                                <label className="text-sm font-bold text-[#211b14]">
                                    Start Date
                                    <input
                                        type="date"
                                        value={blockForm.startDate}
                                        onChange={(event) => onBlockFormChange('startDate', event.target.value)}
                                        className="mt-1 w-full rounded-lg border border-[#ead7b8] bg-white px-3 py-2 text-base outline-none focus:border-primary"
                                    />
                                </label>
                                <label className="text-sm font-bold text-[#211b14]">
                                    End Date
                                    <input
                                        type="date"
                                        min={blockForm.startDate}
                                        value={blockForm.endDate}
                                        onChange={(event) => onBlockFormChange('endDate', event.target.value)}
                                        className="mt-1 w-full rounded-lg border border-[#ead7b8] bg-white px-3 py-2 text-base outline-none focus:border-primary"
                                    />
                                </label>
                                <label className="text-sm font-bold text-[#211b14]">
                                    Reason
                                    <input
                                        type="text"
                                        value={blockForm.reason}
                                        onChange={(event) => onBlockFormChange('reason', event.target.value)}
                                        placeholder="Maintenance"
                                        className="mt-1 w-full rounded-lg border border-[#ead7b8] bg-white px-3 py-2 text-base outline-none focus:border-primary"
                                    />
                                </label>
                            </div>

                            <button
                                type="submit"
                                disabled={blockSaving}
                                className="mt-4 inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 font-bold text-white transition hover:bg-primary-800 disabled:cursor-not-allowed disabled:opacity-70"
                            >
                                {blockSaving ? <Loader size={18} className="animate-spin" /> : <Plus size={18} />}
                                Block Dates
                            </button>
                        </form>

                        <form id="unblock-dates-form" onSubmit={onCreateOpenDate} className="rounded-xl border border-[#b8d7ea] bg-[#f3fbff] p-4">
                            <div className="mb-3 flex items-center gap-2 text-[#245b7a]">
                                <LockOpen size={18} />
                                <h3 className="font-bold text-[#211b14]">Unblock Dates for Booking</h3>
                            </div>
                            <p className="mb-3 text-sm text-[#566978]">
                                Use this for manual blocks or weekend-unavailable dates. Selected dates become bookable by clients.
                            </p>

                            {openError && (
                                <div className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-semibold text-red-700">
                                    {openError}
                                </div>
                            )}
                            {openNotice && (
                                <div className="mb-3 rounded-lg border border-[#b9d8ae] bg-[#eef7e9] px-3 py-2 text-sm font-semibold text-[#2f5f32]">
                                    {openNotice}
                                </div>
                            )}

                            <div className="grid gap-3 sm:grid-cols-3">
                                <label className="text-sm font-bold text-[#211b14]">
                                    Start Date
                                    <input
                                        type="date"
                                        value={openForm.startDate}
                                        onChange={(event) => onOpenFormChange('startDate', event.target.value)}
                                        className="mt-1 w-full rounded-lg border border-[#b8d7ea] bg-white px-3 py-2 text-base outline-none focus:border-[#245b7a]"
                                    />
                                </label>
                                <label className="text-sm font-bold text-[#211b14]">
                                    End Date
                                    <input
                                        type="date"
                                        min={openForm.startDate}
                                        value={openForm.endDate}
                                        onChange={(event) => onOpenFormChange('endDate', event.target.value)}
                                        className="mt-1 w-full rounded-lg border border-[#b8d7ea] bg-white px-3 py-2 text-base outline-none focus:border-[#245b7a]"
                                    />
                                </label>
                                <label className="text-sm font-bold text-[#211b14]">
                                    Reason
                                    <input
                                        type="text"
                                        value={openForm.reason}
                                        onChange={(event) => onOpenFormChange('reason', event.target.value)}
                                        placeholder="Available for booking"
                                        className="mt-1 w-full rounded-lg border border-[#b8d7ea] bg-white px-3 py-2 text-base outline-none focus:border-[#245b7a]"
                                    />
                                </label>
                            </div>

                            {selectedFarmCottageOptions.length > 0 && (
                                <div className="mt-3">
                                    <p className="mb-2 text-sm font-bold text-[#211b14]">
                                        Cottages to unblock <span className="font-medium text-gray-500">(leave all unchecked to open all)</span>
                                    </p>
                                    <div className="grid gap-2 sm:grid-cols-2">
                                        {selectedFarmCottageOptions.map((cottage) => (
                                            <label key={cottage} className="flex items-center gap-2 rounded-lg border border-[#b8d7ea] bg-white px-3 py-2 text-sm font-semibold text-[#211b14]">
                                                <input
                                                    type="checkbox"
                                                    checked={openForm.cottages.includes(cottage)}
                                                    onChange={(event) => {
                                                        const nextCottages = event.target.checked
                                                            ? [...openForm.cottages, cottage]
                                                            : openForm.cottages.filter((item) => item !== cottage);
                                                        onOpenFormChange('cottages', nextCottages);
                                                    }}
                                                    className="h-4 w-4 accent-[#245b7a]"
                                                />
                                                {cottage}
                                            </label>
                                        ))}
                                    </div>
                                </div>
                            )}

                            <button
                                type="submit"
                                disabled={openSaving}
                                className="mt-4 inline-flex items-center justify-center gap-2 rounded-lg bg-[#245b7a] px-4 py-2 font-bold text-white transition hover:bg-[#1c4962] disabled:cursor-not-allowed disabled:opacity-70"
                            >
                                {openSaving ? <Loader size={18} className="animate-spin" /> : <Plus size={18} />}
                                Unblock Dates
                            </button>
                        </form>
                    </div>
                )}

                {canEdit && (
                    <div className="mb-4 grid gap-4 lg:grid-cols-2">
                        <div className="rounded-xl border border-[#ead7b8] bg-[#fffaf1] p-4">
                            <h3 className="mb-3 font-bold text-[#211b14]">Manual Blocks</h3>
                            <div className="max-h-[210px] space-y-2 overflow-y-auto pr-1">
                                {selectedFarmBlocks.length === 0 ? (
                                    <p className="rounded-lg border border-dashed border-[#ead7b8] bg-white p-3 text-sm text-gray-500">
                                        No manual blocks for this farm.
                                    </p>
                                ) : (
                                    selectedFarmBlocks.map((block) => (
                                        <div key={block._id} className="flex items-start justify-between gap-3 rounded-lg border border-[#ead7b8] bg-white p-3">
                                            <div>
                                                <div className="text-sm font-bold text-[#211b14]">
                                                    {formatDate(block.startDate)} to {formatDate(block.endDate)}
                                                </div>
                                                <div className="mt-1 text-xs text-gray-500">
                                                    {block.reason || 'Blocked by admin'}
                                                </div>
                                            </div>
                                            {!readOnly && (
                                                <button
                                                    type="button"
                                                    onClick={() => onDeleteBlockedDate(block._id)}
                                                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#b8d7ea] bg-[#eef8ff] px-3 py-2 text-xs font-bold text-[#245b7a] transition hover:bg-[#dceffc]"
                                                    aria-label="Unblock this date range"
                                                >
                                                    <LockOpen size={14} />
                                                    Unblock
                                                </button>
                                            )}
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>

                        <div className="rounded-xl border border-[#b8d7ea] bg-[#f3fbff] p-4">
                            <h3 className="mb-3 font-bold text-[#211b14]">Unblocked Dates</h3>
                            <div className="max-h-[210px] space-y-2 overflow-y-auto pr-1">
                                {selectedFarmOpenDates.length === 0 ? (
                                    <p className="rounded-lg border border-dashed border-[#b8d7ea] bg-white p-3 text-sm text-gray-500">
                                        No unblocked dates for this farm.
                                    </p>
                                ) : (
                                    selectedFarmOpenDates.map((openDate) => (
                                        <div key={openDate._id} className="flex items-start justify-between gap-3 rounded-lg border border-[#b8d7ea] bg-white p-3">
                                            <div>
                                                <div className="text-sm font-bold text-[#211b14]">
                                                    {formatDate(openDate.startDate)} to {formatDate(openDate.endDate)}
                                                </div>
                                                <div className="mt-1 text-xs text-gray-500">
                                                    {openDate.cottages?.length ? openDate.cottages.join(', ') : 'All cottages'}
                                                </div>
                                                <div className="mt-1 text-xs text-gray-500">
                                                    {openDate.reason || 'Unblocked by admin'}
                                                </div>
                                            </div>
                                            {!readOnly && (
                                                <button
                                                    type="button"
                                                    onClick={() => onDeleteOpenDate(openDate._id)}
                                                    className="rounded-lg p-2 text-red-600 transition hover:bg-red-50"
                                                    aria-label="Remove unblock permission"
                                                >
                                                    <Trash2 size={16} />
                                                </button>
                                            )}
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    </div>
                )}

                <div className="overflow-hidden rounded-xl border border-[#ead7b8]">
                    <div className="bg-[#fffaf1]">
                        <div className="grid grid-cols-7 border-b border-[#ead7b8] bg-[#f8efdf] text-center text-xs font-bold uppercase text-[#7a5527] lg:tracking-[0.14em]">
                            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
                                <div key={day} className="py-3">{day[0]}<span className="hidden sm:inline">{day.slice(1)}</span></div>
                            ))}
                        </div>

                        <div className="grid grid-cols-7">
                            {calendarDays.map((day) => {
                                const dayKey = formatDateKey(day);
                                const status = getDay(day);
                                const isMuted = day.getMonth() !== visibleMonth;
                                const isToday = dayKey === formatDateKey(new Date());

                                return (
                                    <div
                                        key={dayKey}
                                        className={`relative min-h-[56px] min-w-0 border-b border-r border-[#ead7b8] p-1 md:min-h-[118px] lg:p-2 ${isMuted ? 'bg-[#f8efdf]/55 text-gray-400' : cellTone[status.type]}`}
                                    >
                                        <div className="mb-1 flex items-center justify-center gap-1 md:justify-between lg:mb-2">
                                            <span className={`flex h-7 w-7 items-center justify-center rounded-full text-sm font-bold ${isToday ? 'bg-primary text-white' : 'text-[#211b14]'}`}>
                                                {day.getDate()}
                                            </span>
                                            {!isMuted && (
                                                <span className={`hidden rounded-full border px-2 py-0.5 text-[10px] font-bold lg:inline ${styles[status.type]}`}>
                                                    {status.label}
                                                </span>
                                            )}
                                        </div>

                                        {!isMuted && <div className="hidden md:block">{dayDetails(status, dayKey, !showAll)}</div>}
                                        {!isMuted && (
                                            <>
                                                {status.chips?.length > 0 && (
                                                    <span className={`mx-auto block w-fit rounded-full ${dayKey < todayKey ? 'bg-[#3f5f8a]' : 'bg-[#2f6b3a]'} px-1.5 text-[10px] font-bold leading-4 text-white md:hidden`}>
                                                        {status.chips.length}
                                                    </span>
                                                )}
                                                <button
                                                    type="button"
                                                    onClick={() => setSelectedDay(dayKey)}
                                                    aria-label={`${longDay(dayKey)}: ${status.label}`}
                                                    aria-pressed={dayKey === activeKey}
                                                    className={`absolute inset-0 md:hidden ${dayKey === activeKey ? 'ring-2 ring-inset ring-[#7a5527]' : ''}`}
                                                />
                                            </>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>

                <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs font-semibold text-[#645747]">
                    {[['completed', 'Completed stay'], ['booked', 'Upcoming stay'], ['pending', 'Pending'], ['blocked', 'Blocked'], ['available', 'Available']].map(([key, label]) => (
                        <span key={key} className="inline-flex items-center gap-1.5">
                            <span className={`h-3 w-3 rounded border border-[#cbb894] ${cellTone[key]}`} />{label}
                        </span>
                    ))}
                </div>

                {activeStatus && (
                    <div className="mt-3 rounded-xl border border-[#ead7b8] bg-[#fffaf1] p-3 md:hidden" aria-live="polite">
                        <div className="mb-2 flex items-center justify-between gap-2">
                            <p className="font-bold text-[#211b14]">{longDay(activeKey)}</p>
                            <span className={`rounded-full border px-2 py-0.5 text-xs font-bold ${styles[activeStatus.type]}`}>{activeStatus.label}</span>
                        </div>
                        {dayDetails(activeStatus, activeKey, false)}
                    </div>
                )}

                <div className="mt-5">
                    <h3 className="mb-3 font-bold text-[#211b14]">Upcoming stays ({upcoming.length})</h3>
                    {!upcoming.length && <p className="text-sm text-gray-500">No upcoming stays.</p>}
                    <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                        {upcoming.map((stay) => (
                            <li key={stay.key} className="rounded-xl border border-l-4 border-[#b9d6af] border-l-[#2f6b3a] bg-[#f1f8ee] px-4 py-3">
                                <div>
                                    <p className="font-bold text-[#211b14]">{stay.name}{stay.pending && <span className="ml-2 text-xs text-[#8a642d]">Pending</span>}</p>
                                    <p className="text-sm text-[#645747]">{stay.places.join(', ')}</p>
                                </div>
                                <p className="mt-2 text-sm font-semibold text-[#2f5f32]">{longDay(stay.start)} to {longDay(stay.checkOut)}</p>
                            </li>
                        ))}
                    </ul>
                </div>
            </>
        )}
    </section>
    );
};

export default AdminCalendarSection;
