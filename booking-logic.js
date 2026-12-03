
(function (root, factory) {
    const logic = factory();

    // Node.js export
    if (typeof module !== "undefined" && module.exports) {
        module.exports = logic;
    }

    // Browser export
    if (typeof window !== "undefined") {
        window.BookingLogic = logic;
    }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {

    const SERVICES = [
        "Computer Repair",
        "Software Installation",
        "Network Support",
        "Virus Removal",
        "Data Recovery",
        "System Maintenance"
    ];

    const STATUSES = [
        "Pending",
        "Confirmed",
        "Completed",
        "Cancelled"
    ];

    const ACTIVE_STATUSES = ["Pending", "Confirmed"];

    // 1. Validate booking details
    function validateBooking(booking) {
        const errors = [];

        if (!booking || typeof booking !== "object") {
            return ["Invalid booking details."];
        }

        // Validate name
        if (
            typeof booking.name !== "string" ||
            !booking.name.trim() ||
            booking.name.trim().length < 2
        ) {
            errors.push("Enter a valid name (minimum 2 characters).");
        }

        // Validate contact number
        if (
            typeof booking.contact !== "string" ||
            !/^[6-9]\d{9}$/.test(booking.contact.trim())
        ) {
            errors.push("Enter a valid 10-digit Indian mobile number.");
        }

        // Validate service
        if (!SERVICES.includes(booking.service)) {
            errors.push("Please select a valid IT service.");
        }

        // 2. Correct date validation
        if (
            typeof booking.date !== "string" ||
            !/^\d{4}-\d{2}-\d{2}$/.test(booking.date)
        ) {
            errors.push("Enter a valid booking date.");
        } else {

            const [year, month, day] = booking.date.split("-").map(Number);

            // Create local date without UTC conversion
            const selectedDate = new Date(year, month - 1, day);

            // Check whether the selected date actually exists
            const isValidDate =
                selectedDate.getFullYear() === year &&
                selectedDate.getMonth() === month - 1 &&
                selectedDate.getDate() === day;

            if (!isValidDate) {
                errors.push("Enter a valid calendar date.");
            } else {

                // Compare calendar dates without timezone issues
                const today = new Date();

                today.setHours(0, 0, 0, 0);

                if (selectedDate < today) {
                    errors.push("Booking date cannot be in the past.");
                }
            }
        }

        // Validate time slot
        const validTimeSlots = [
            "09:00 AM - 10:00 AM",
            "10:00 AM - 11:00 AM",
            "11:00 AM - 12:00 PM",
            "02:00 PM - 03:00 PM",
            "03:00 PM - 04:00 PM",
            "04:00 PM - 05:00 PM"
        ];

        if (!validTimeSlots.includes(booking.time)) {
            errors.push("Please select a valid time slot.");
        }

        return errors;
    }

    // 3. Check duplicate active bookings
    function isDuplicateBooking(bookings, newBooking, excludeId = null) {
        return bookings.some(function (booking) {

            if (booking.id === excludeId) {
                return false;
            }

            return (
                booking.service === newBooking.service &&
                booking.date === newBooking.date &&
                booking.time === newBooking.time &&
                ACTIVE_STATUSES.includes(booking.status)
            );
        });
    }

    // 4. Generate unique booking reference ID
    function generateBookingId(now = Date.now(), random = Math.random()) {

        const timestamp = Number(now).toString(36).toUpperCase();

        const randomPart = Math.floor(
            Number(random) * 1679616
        ).toString(36).toUpperCase().padStart(4, "0");

        return "TC-" + timestamp + "-" + randomPart;
    }

    // 5. Change booking status
    function changeStatus(booking, newStatus) {

        if (!STATUSES.includes(newStatus)) {
            throw new Error("Invalid booking status.");
        }

        if (!booking || !booking.id) {
            throw new Error("Invalid booking.");
        }

        const allowedTransitions = {
            Pending: ["Confirmed", "Cancelled"],
            Confirmed: ["Completed", "Cancelled"],
            Completed: [],
            Cancelled: []
        };

        if (booking.status === newStatus) {
            return { ...booking };
        }

        if (
            !allowedTransitions[booking.status] ||
            !allowedTransitions[booking.status].includes(newStatus)
        ) {
            throw new Error(
                "Cannot change status from " +
                booking.status + " to " + newStatus + "."
            );
        }

        return {
            ...booking,
            status: newStatus
        };
    }

    // 6. Update existing booking
    function updateBooking(bookings, id, updatedDetails) {

        const index = bookings.findIndex(
            booking => booking.id === id
        );

        if (index === -1) {
            throw new Error("Booking not found.");
        }

        const existing = bookings[index];

        if (!ACTIVE_STATUSES.includes(existing.status)) {
            throw new Error("Only active bookings can be updated.");
        }

        const updatedBooking = {
            ...existing,
            ...updatedDetails,
            id: existing.id,
            status: existing.status
        };

        const errors = validateBooking(updatedBooking);

        if (errors.length > 0) {
            throw new Error(errors.join("\n"));
        }

        if (isDuplicateBooking(bookings, updatedBooking, id)) {
            throw new Error(
                "An active booking already exists for this service, date and time slot."
            );
        }

        return bookings.map(booking =>
            booking.id === id ? updatedBooking : booking
        );
    }

    return {
        SERVICES,
        STATUSES,
        validateBooking,
        isDuplicateBooking,
        generateBookingId,
        changeStatus,
        updateBooking
    };

});
