import { memo, useEffect, useRef, useState } from "react";
import useLoader from "../hooks/useLoader";
import useNow from "../hooks/useNow";
import { loadEvents, addEvent, updateEvent, deleteEvent, setEventDescription, eventNotes, noteCount } from "../lib/api";
import { countdownProgress, currentTime, daysFromToday, eventStart, eventStatus, eventWhen, isMultiDay, repeatText, timeLeft, shortLeft } from "../lib/events";
import { formatDate, localDate } from "../lib/date";
import { eventAnimation, typeIcon, typeLook } from "../lib/eventTypes";
import EventMotion from "../ui/EventMotion";
import EventTypes from "../ui/EventTypes";
import Countdown from "../ui/Countdown";
import EventForm from "../ui/EventForm";
import TaskNotes from "../ui/TaskNotes";
import Empty from "../ui/Empty";
import Modal from "../ui/Modal";
import QuickAdd, { Fab } from "../ui/QuickAdd";
import Skeleton from "../ui/Skeleton";
import LoadFailed from "../ui/LoadFailed";
import Icon from "../ui/Icon";
import Level from "../ui/brim/Level";
import Markdown from "../ui/Markdown";
import { plainText } from "../lib/markdown";
import ReadMore from "../ui/ReadMore";

// The description, edit / delete, and the event's notes.
// Memoized so the countdown's tick every second doesn't re-render editors.
const EventDetails = memo(function EventDetails({ event, onChanged, onDeleted }) {
  const [editing, setEditing] = useState(false);
  const count = noteCount(event);

  if (editing) {
    return (
      <div className="event-details">
        <EventForm initial={event} submitLabel="Save" onCancel={() => setEditing(false)}
          onSubmit={async (v) => {
            const ok = await updateEvent(event.id, v);
            if (ok) { setEditing(false); onChanged(); }
            return ok;
          }} />
      </div>
    );
  }

  return (
    <div className="event-details">
      {event.description
        ? (
          <ReadMore>
            <Markdown text={event.description} className="task-desc" onChange={async (next) => {
              const ok = await setEventDescription(event.id, next);
              if (ok) onChanged();
              return ok;
            }} />
          </ReadMore>
        )
        : <p className="muted small">No description.</p>}
      {event.first && (
        <p className="muted small">{repeatText(event.first)}{event.event_date !== event.first.event_date && `, since ${formatDate(event.first.event_date)}`}</p>
      )}
      <p className="muted small">
        Countdown {new Date(event.countdown_from) > new Date() ? "starts" : "started"} {formatDate(localDate(new Date(event.countdown_from)))}
      </p>
      <div className="actions">
        <button type="button" className="btn btn-danger-solid btn-sm actions-start" onClick={async () => {
          onDeleted?.();
          if (await deleteEvent(event.id)) onChanged();
        }}>
          <Icon name="trash" size={15} /> Delete
        </button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditing(true)}>
          <Icon name="edit" size={15} /> Edit
        </button>
      </div>
      <section className="panel-section">
        <div className="panel-section-head">
          <h3>Notes{count ? <span className="count">{count}</span> : null}</h3>
        </div>
        <TaskNotes taskId={event.id} api={eventNotes} table="event_notes" onChanged={onChanged} />
      </section>
    </div>
  );
});

// One event. Counting down and ongoing events show the live countdown;
// the others a line saying when the countdown starts or how long ago the
// event was. Clicking the card opens it in a dialog (onOpen).
function EventCard({ event, status, now, focused, onOpen }) {
  const ref = useRef(null);
  useEffect(() => {
    if (focused) ref.current?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [focused]);
  const today = localDate(now);
  const count = noteCount(event);
  const preview = plainText(event.description);
  const look = typeLook(event.type);
  const motion = eventAnimation(event, now);

  let sub;
  if (status === "upcoming") {
    const from = new Date(event.countdown_from);
    sub = `Countdown starts ${daysFromToday(localDate(from), today)} · event ${daysFromToday(event.event_date, today)}`;
  } else if (status === "past") {
    const last = event.end_date ?? event.event_date;
    sub = last === today ? "Today" : `${isMultiDay(event) ? "Ended " : ""}${daysFromToday(last, today)}`;
  }

  return (
    <li ref={ref} className={`event-card is-${status} ${focused ? "focused" : ""} ${look.className}`} style={look.style}>
      {motion && <EventMotion {...motion} />}
      <button type="button" className="event-head" aria-haspopup="dialog" onClick={onOpen}>
        <span className="event-icon"><Icon name={event.type ? typeIcon(event.type) : status === "past" ? "check" : "clock"} size={18} /></span>
        <span className="event-main">
          <span className="event-name"><Markdown text={event.name} inline noLinks /></span>
          <span className="event-when">
            <Icon name="calendar" size={13} />{eventWhen(event)}
            {event.type && <span className="sr-only">, {event.type.name}</span>}
            {count > 0 && <span className="event-notes-count"><Icon name="note" size={13} />{count}</span>}
          </span>
          {sub && <span className="event-sub">{sub}</span>}
          {preview && <span className="event-desc">{preview}</span>}
        </span>
        {status === "upcoming" && <span className="pill">{shortLeft(timeLeft(new Date(event.countdown_from), now))}</span>}
        <Icon name="right" size={16} className="chevron" />
      </button>
      {(status === "countdown" || status === "ongoing") && (
        <div className="event-timer">
          <Countdown event={event} now={now} />
          <div className="progress" aria-hidden="true"><span style={{ width: `${countdownProgress(event, now)}%` }} /></div>
        </div>
      )}
    </li>
  );
}

// An event opened in a dialog: the live countdown, its description, edit
// and delete, and its notes. All of it wears its type's look.
function EventDialog({ event, now, onChanged, onClose }) {
  const status = eventStatus(event, now);
  const motion = eventAnimation(event, now);
  const look = typeLook(event.type);
  return (
    <Modal size="lg" onClose={onClose} ariaLabel={`Event: ${event.name}`} className={`event-dialog ${look.className}`}
      style={look.style} backdrop={motion && <EventMotion {...motion} />}
      title={
        <div className="event-dialog-title">
          {event.type && <span className="event-icon"><Icon name={typeIcon(event.type)} size={20} /></span>}
          <h2><Markdown text={event.name} inline /></h2>
          <span className="muted small"><Icon name="calendar" size={13} /> {eventWhen(event)}{event.type && ` · ${event.type.name}`}</span>
        </div>
      }>
      {(status === "countdown" || status === "ongoing") && (
        <div className="event-timer">
          <Countdown event={event} now={now} />
          <div className="progress" aria-hidden="true"><span style={{ width: `${countdownProgress(event, now)}%` }} /></div>
        </div>
      )}
      <EventDetails event={event} onChanged={onChanged} onDeleted={onClose} />
    </Modal>
  );
}

export default function EventsPage({ param }) {
  const events = useLoader(loadEvents, "events");
  const { data, loading, reload } = events;
  const now = useNow(1000);
  const [showPast, setShowPast] = useState(null); // null: closed, unless opening a past event
  const [creating, setCreating] = useState(null); // the new-event form's name, or null
  const [typesOpen, setTypesOpen] = useState(false);
  // The event open in the dialog (from search: the one in the URL).
  const [openId, setOpenId] = useState(param);
  const [linked, setLinked] = useState(param);
  if (param !== linked) {
    setLinked(param);
    if (param) setOpenId(param);
  }

  const all = (data ?? []).map((e) => currentTime(e, now)).sort((a, b) => eventStart(a) - eventStart(b));
  const ongoing = all.filter((e) => eventStatus(e, now) === "ongoing");
  const counting = all.filter((e) => eventStatus(e, now) === "countdown");
  const upcoming = all.filter((e) => eventStatus(e, now) === "upcoming")
    .sort((a, b) => a.countdown_from.localeCompare(b.countdown_from));
  // The wait for the next event is what drains here.
  const next = counting[0];
  const past = all.filter((e) => eventStatus(e, now) === "past").reverse();
  const showPastNow = showPast ?? past.some((e) => e.id === param);
  const opened = openId && all.find((e) => e.id === openId);

  const card = (status) => (e) => (
    <EventCard key={e.id} event={e} status={status} now={now} focused={param === e.id} onOpen={() => setOpenId(e.id)} />
  );

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <p className="eyebrow">Countdowns</p>
          <h1>Events</h1>
          <p className="muted">Count down to the days that matter.</p>
          <button type="button" className="btn btn-ghost btn-sm types-open" aria-haspopup="dialog" onClick={() => setTypesOpen(true)}>
            <Icon name="sparkle" size={15} /> Event types
          </button>
        </div>
        {!loading && data && (
          <div className="head-stats">
            <div><strong>{ongoing.length}</strong><span>ongoing</span></div>
            <div><strong>{counting.length}</strong><span>counting down</span></div>
            <div><strong>{upcoming.length}</strong><span>upcoming</span></div>
            <div><strong>{past.length}</strong><span>past</span></div>
          </div>
        )}
        {next && <Level left={100 - countdownProgress(next, now)} total={100} label={`${shortLeft(timeLeft(eventStart(next), now))} to go`} />}
      </div>

      <div className="stack events">
          <section className="card">
            <QuickAdd placeholder="Add an event… (then pick its date)" label="New event"
              onAdd={(name) => { setCreating(name); return true; }} onDetails={(name) => setCreating(name)} />
          </section>
          {ongoing.length > 0 && (
            <section className="card">
              <h2>Ongoing events <span className="count">{ongoing.length}</span></h2>
              <p className="muted small">Started, and not over yet.</p>
              <ul className="event-list">{ongoing.map(card("ongoing"))}</ul>
            </section>
          )}

          <section className="card">
            <h2>Counting down {counting.length > 0 && <span className="count">{counting.length}</span>}</h2>
            {loading ? <Skeleton rows={2} /> : events.failed ? <LoadFailed loader={events} /> : counting.length === 0 ? (
              <Empty icon="clock">No countdowns running. Add an event to start one.</Empty>
            ) : (
              <ul className="event-list">{counting.map(card("countdown"))}</ul>
            )}
          </section>

          <section className="card">
            <h2>Upcoming events {upcoming.length > 0 && <span className="count">{upcoming.length}</span>}</h2>
            <p className="muted small">Events whose countdown hasn't started yet.</p>
            {loading ? <Skeleton rows={2} /> : events.failed ? null : upcoming.length === 0 ? (
              <Empty icon="calendar">Nothing waiting to start.</Empty>
            ) : (
              <ul className="event-list">{upcoming.map(card("upcoming"))}</ul>
            )}
          </section>

          <section className="card">
            <div className="panel-head">
              <h2>Event history {past.length > 0 && <span className="count">{past.length}</span>}</h2>
              {past.length > 0 && (
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setShowPast(!showPastNow)}>
                  {showPastNow ? "Hide" : "Show"}
                </button>
              )}
            </div>
            {loading ? <Skeleton rows={1} /> : events.failed ? null : past.length === 0 ? (
              <Empty icon="history">No past events yet.</Empty>
            ) : showPastNow ? (
              <ul className="event-list">{past.map(card("past"))}</ul>
            ) : (
              <p className="muted small">{past.length} past event{past.length === 1 ? "" : "s"}, latest {daysFromToday(past[0].end_date ?? past[0].event_date, localDate(now))}.</p>
            )}
          </section>
      </div>

      <Fab label="New event" onClick={() => setCreating("")} />
      {opened && <EventDialog key={opened.id} event={opened} now={now} onChanged={reload} onClose={() => setOpenId(null)} />}
      {typesOpen && <EventTypes onChanged={reload} onClose={() => setTypesOpen(false)} />}
      {creating != null && (
        <Modal title="New event" onClose={() => setCreating(null)}>
          <EventForm defaultName={creating} submitLabel="Add event" onCancel={() => setCreating(null)}
            onSubmit={async (v) => {
              const ok = await addEvent(v);
              if (ok) { reload(); setCreating(null); }
              return ok;
            }} />
        </Modal>
      )}
    </div>
  );
}
