import { useState } from "react";

// A fixed list for Week 4. The real spaces live in the database (see the Week 5 backend).
const SPACES = [
  { id: "quiet-study-room", name: "Quiet Study Room", capacity: 4 },
  { id: "group-discussion-room", name: "Group Discussion Room", capacity: 8 },
  { id: "computer-lab", name: "Computer Lab", capacity: 20 },
  { id: "reading-lounge", name: "Reading Lounge", capacity: 12 },
];

const EMPTY_FORM = { spaceId: "", date: "", startTime: "", endTime: "" };

// Today's date as YYYY-MM-DD in the user's own time zone (what <input type="date"> uses).
function todayString() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

function validate({ spaceId, date, startTime, endTime }) {
  const errors = {};
  if (!spaceId) errors.spaceId = "Please choose a space.";

  if (!date) errors.date = "Please choose a date.";
  else if (date < todayString()) errors.date = "The date cannot be in the past.";

  if (!startTime) errors.startTime = "Please choose a start time.";
  if (!endTime) errors.endTime = "Please choose an end time.";
  // "HH:mm" strings compare correctly as text, e.g. "09:30" < "10:00".
  if (startTime && endTime && endTime <= startTime) {
    errors.endTime = "The end time must be later than the start time.";
  }
  return errors;
}

export default function SpaceBookingPage() {
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [confirmation, setConfirmation] = useState(null);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: undefined }));
  }

  function handleSubmit(event) {
    event.preventDefault();
    const validationErrors = validate(form);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    const space = SPACES.find((item) => item.id === form.spaceId);
    setConfirmation({ ...form, spaceName: space.name });
  }

  function handleReset() {
    setForm(EMPTY_FORM);
    setErrors({});
    setConfirmation(null);
  }

  if (confirmation) {
    return (
      <main className="container page-wrap">
        <div className="form-card">
          <div className="state-icon mb-3" aria-hidden="true">✓</div>
          <p className="eyebrow">BOOKING DETAILS RECEIVED</p>
          <h1 className="form-title">Thank you!</h1>
          <dl className="detail-list mb-3" aria-label="Booking summary">
            <div className="detail-row"><dt>Space</dt><dd>{confirmation.spaceName}</dd></div>
            <div className="detail-row"><dt>Date</dt><dd>{confirmation.date}</dd></div>
            <div className="detail-row"><dt>Time</dt><dd>{confirmation.startTime} – {confirmation.endTime}</dd></div>
          </dl>
          <div className="alert alert-warning" role="status">
            This confirmation is shown in your browser only. The booking has not been saved to the
            library system yet.
          </div>
          <button type="button" className="btn btn-dark-green w-100" onClick={handleReset}>Make another booking</button>
        </div>
      </main>
    );
  }

  return (
    <main className="container page-wrap">
      <div className="form-card">
        <p className="eyebrow">STUDY SPACES</p>
        <h1 className="form-title">Book a space</h1>
        <p className="form-subtitle">Choose a space, a day and a time window.</p>

        <form onSubmit={handleSubmit} noValidate>
          <div className="mb-3">
            <label className="form-label" htmlFor="booking-space">Space</label>
            <select
              id="booking-space"
              name="spaceId"
              className={`form-select ${errors.spaceId ? "is-invalid" : ""}`}
              value={form.spaceId}
              onChange={handleChange}
            >
              <option value="">Select a space…</option>
              {SPACES.map((space) => (
                <option key={space.id} value={space.id}>{space.name} (up to {space.capacity} people)</option>
              ))}
            </select>
            {errors.spaceId && <div className="invalid-feedback">{errors.spaceId}</div>}
          </div>

          <div className="mb-3">
            <label className="form-label" htmlFor="booking-date">Date</label>
            <input
              id="booking-date"
              name="date"
              type="date"
              min={todayString()}
              className={`form-control ${errors.date ? "is-invalid" : ""}`}
              value={form.date}
              onChange={handleChange}
            />
            {errors.date && <div className="invalid-feedback">{errors.date}</div>}
          </div>

          <div className="row g-3 mb-4">
            <div className="col-6">
              <label className="form-label" htmlFor="booking-start">Start time</label>
              <input
                id="booking-start"
                name="startTime"
                type="time"
                className={`form-control ${errors.startTime ? "is-invalid" : ""}`}
                value={form.startTime}
                onChange={handleChange}
              />
              {errors.startTime && <div className="invalid-feedback">{errors.startTime}</div>}
            </div>
            <div className="col-6">
              <label className="form-label" htmlFor="booking-end">End time</label>
              <input
                id="booking-end"
                name="endTime"
                type="time"
                className={`form-control ${errors.endTime ? "is-invalid" : ""}`}
                value={form.endTime}
                onChange={handleChange}
              />
              {errors.endTime && <div className="invalid-feedback">{errors.endTime}</div>}
            </div>
          </div>

          <button type="submit" className="btn btn-dark-green w-100">Submit booking</button>
        </form>
      </div>
    </main>
  );
}
