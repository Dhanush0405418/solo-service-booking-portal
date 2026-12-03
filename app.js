
const {
    validateBooking,
    isDuplicateBooking,
    generateBookingId,
    changeStatus,
    updateBooking
} = window.BookingLogic;

// DOM Elements
const bookingForm = document.getElementById("bookingForm");
const bookingTable = document.getElementById("bookingTable");
const emptyMessage = document.getElementById("emptyMessage");

const nameInput = document.getElementById("name");
const contactInput = document.getElementById("contact");
const serviceInput = document.getElementById("service");
const dateInput = document.getElementById("date");
const timeInput = document.getElementById("time");
const editIdInput = document.getElementById("editId");

const submitBtn = document.getElementById("submitBtn");
const resetBtn = document.getElementById("resetBtn");
const formHeading = document.getElementById("formHeading");

const STORAGE_KEY = "techcare_bookings";

// Load bookings
function loadBookings() {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);
        const bookings = saved ? JSON.parse(saved) : [];

        return Array.isArray(bookings) ? bookings : [];

    } catch (error) {
        console.error("Unable to load bookings:", error);
        alert("Could not read saved bookings.");
        return [];
    }
}

let bookings = loadBookings();

// Save bookings
function saveBookings() {
    try {
        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(bookings)
        );

        return true;

    } catch (error) {
        console.error("Unable to save bookings:", error);
        alert("Unable to save booking. Browser storage may be unavailable.");
        return false;
    }
}

// Get today's date in local YYYY-MM-DD format
function getLocalDate() {

    const today = new Date();

    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

// Set minimum date
function setMinimumDate() {
    dateInput.min = getLocalDate();
}

setMinimumDate();

// Read form data
function getFormData() {

    return {
        name: nameInput.value.trim(),
        contact: contactInput.value.trim(),
        service: serviceInput.value,
        date: dateInput.value,
        time: timeInput.value
    };
}

// Reset form
function resetForm() {

    bookingForm.reset();

    editIdInput.value = "";

    formHeading.textContent = "Book an IT Service";

    submitBtn.textContent = "Book Service";

    setMinimumDate();
}

resetBtn.addEventListener("click", resetForm);

// Escape HTML
function escapeHTML(value) {

    return String(value).replace(/[&<>"']/g, function (char) {

        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        };

        return entities[char];
    });
}

// Format date for display
function formatDate(date) {

    const [year, month, day] = date.split("-");

    return `${day}-${month}-${year}`;
}

// Generate unique booking ID
function createUniqueId() {

    let id;

    do {
        id = generateBookingId();

    } while (bookings.some(booking => booking.id === id));

    return id;
}

// Submit booking form
bookingForm.addEventListener("submit", function (event) {

    event.preventDefault();

    const formData = getFormData();

    const editingId = editIdInput.value;

    // Validate booking
    const errors = validateBooking(formData);

    if (errors.length > 0) {
        alert(errors.join("\n"));
        return;
    }

    // Check duplicate booking
    if (
        isDuplicateBooking(
            bookings,
            formData,
            editingId || null
        )
    ) {
        alert(
            "Duplicate booking!\n" +
            "An active booking already exists for this service, date and time slot."
        );

        return;
    }

    // Update existing booking
    if (editingId) {

        try {

            const updatedBookings = updateBooking(
                bookings,
                editingId,
                formData
            );

            const previousBookings = bookings;

            bookings = updatedBookings;

            if (!saveBookings()) {
                bookings = previousBookings;
                return;
            }

            alert("Booking updated successfully!");

            resetForm();

            renderDashboard();

        } catch (error) {

            alert(error.message);
        }

    } else {

        // Create new booking
        const newBooking = {

            id: createUniqueId(),

            ...formData,

            status: "Pending",

            createdAt: new Date().toISOString()
        };

        bookings.push(newBooking);

        if (!saveBookings()) {

            bookings.pop();

            return;
        }

        alert(
            "Booking successful!\n" +
            "Your Reference ID: " + newBooking.id
        );

        resetForm();

        renderDashboard();
    }
});

// Render dashboard
function renderDashboard() {

    document.getElementById("totalBookings").textContent =
        bookings.length;

    // Upcoming bookings
    const today = getLocalDate();

    const upcoming = bookings.filter(booking => {

        return (
            booking.date >= today &&
            ["Pending", "Confirmed"].includes(booking.status)
        );
    });

    const completed = bookings.filter(
        booking => booking.status === "Completed"
    );

    const cancelled = bookings.filter(
        booking => booking.status === "Cancelled"
    );

    document.getElementById("upcomingBookings").textContent =
        upcoming.length;

    document.getElementById("completedBookings").textContent =
        completed.length;

    document.getElementById("cancelledBookings").textContent =
        cancelled.length;

    // Clear table
    bookingTable.innerHTML = "";

    emptyMessage.style.display =
        bookings.length === 0 ? "block" : "none";

    // Sort bookings
    const sortedBookings = [...bookings].sort((a, b) =>
        (b.createdAt || "").localeCompare(a.createdAt || "")
    );

    sortedBookings.forEach(booking => {

        const row = document.createElement("tr");

        const statusClass = booking.status.toLowerCase();

        let actionButtons = "";

        if (booking.status === "Pending") {

            actionButtons = `
                <button class="action-btn edit-btn"
                    data-action="edit" data-id="${escapeHTML(booking.id)}">
                    Edit
                </button>

                <button class="action-btn confirm-btn"
                    data-action="confirm" data-id="${escapeHTML(booking.id)}">
                    Confirm
                </button>

                <button class="action-btn cancel-btn"
                    data-action="cancel" data-id="${escapeHTML(booking.id)}">
                    Cancel
                </button>
            `;

        } else if (booking.status === "Confirmed") {

            actionButtons = `
                <button class="action-btn edit-btn"
                    data-action="edit" data-id="${escapeHTML(booking.id)}">
                    Edit
                </button>

                <button class="action-btn complete-btn"
                    data-action="complete" data-id="${escapeHTML(booking.id)}">
                    Complete
                </button>

                <button class="action-btn cancel-btn"
                    data-action="cancel" data-id="${escapeHTML(booking.id)}">
                    Cancel
                </button>
            `;

        } else {

            actionButtons = "No actions available";
        }

        row.innerHTML = `
            <td>${escapeHTML(booking.id)}</td>
            <td>${escapeHTML(booking.name)}</td>
            <td>${escapeHTML(booking.contact)}</td>
            <td>${escapeHTML(booking.service)}</td>
            <td>${escapeHTML(formatDate(booking.date))}</td>
            <td>${escapeHTML(booking.time)}</td>

            <td>
                <span class="status ${statusClass}">
                    ${escapeHTML(booking.status)}
                </span>
            </td>

            <td>${actionButtons}</td>
        `;

        bookingTable.appendChild(row);
    });
}

// Handle dashboard actions
bookingTable.addEventListener("click", function (event) {

    const button = event.target.closest("button[data-action]");

    if (!button) return;

    const action = button.dataset.action;

    const id = button.dataset.id;

    const booking = bookings.find(item => item.id === id);

    if (!booking) {
        alert("Booking not found.");
        return;
    }

    // Edit booking
    if (action === "edit") {

        if (!["Pending", "Confirmed"].includes(booking.status)) {
            alert("Only active bookings can be edited.");
            return;
        }

        nameInput.value = booking.name;

        contactInput.value = booking.contact;

        serviceInput.value = booking.service;

        dateInput.value = booking.date;

        timeInput.value = booking.time;

        editIdInput.value = booking.id;

        formHeading.textContent = "Update Booking";

        submitBtn.textContent = "Update Booking";

        // Keep existing booking date available during editing
        dateInput.min = getLocalDate();

        document.querySelector(".booking-section").scrollIntoView({
            behavior: "smooth"
        });
    }

    // Status actions
    const statusActions = {
        confirm: "Confirmed",
        complete: "Completed",
        cancel: "Cancelled"
    };

    if (statusActions[action]) {

        const newStatus = statusActions[action];

        const confirmed = window.confirm(
            `Are you sure you want to mark this booking as ${newStatus}?`
        );

        if (!confirmed) return;

        try {

            const updatedBooking = changeStatus(
                booking,
                newStatus
            );

            const index = bookings.findIndex(
                item => item.id === id
            );

            const previousBooking = bookings[index];

            bookings[index] = updatedBooking;

            if (!saveBookings()) {

                bookings[index] = previousBooking;

                return;
            }

            if (editIdInput.value === id) {
                resetForm();
            }

            alert(
                `Booking ${newStatus.toLowerCase()} successfully!`
            );

            renderDashboard();

        } catch (error) {

            alert(error.message);
        }
    }
});

// Initial dashboard
renderDashboard();
