import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { localDate } from "../lib/date";
import { logLoadError, reportSaveError } from "../lib/errors";
import { scheduledTasksOn, rangeLabel } from "../lib/scheduled";

// Returns the tasks for one date, or null if loading failed.
async function loadScheduled(date) {
  const { data, error } = await scheduledTasksOn(date);

  if (error) {
    logLoadError("scheduled tasks", error);
    return null;
  }
  return data;
}

function Scheduled() {
  const [tasks, setTasks] = useState([]);
  const [text, setText] = useState("");
  const [date, setDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [note, setNote] = useState("");
  const [openId, setOpenId] = useState(null);

  const [selectedDate, setSelectedDate] = useState(localDate);

  useEffect(() => {
    // Ignore a slow response for a date that is no longer selected.
    let cancelled = false;
    loadScheduled(selectedDate).then((data) => {
      if (!cancelled && data) setTasks(data);
    });
    return () => { cancelled = true; };
  }, [selectedDate]);

  const refresh = async () => {
    const data = await loadScheduled(selectedDate);
    if (data) setTasks(data);
  };

  const addTask = async () => {
    if (!text || !date) return;

    // "To" is optional: left empty, the task is for the "From" day only.
    const end = endDate || date;
    if (end < date) {
      window.alert("The \"To\" date can't be before the \"From\" date.");
      return;
    }

    const { error } = await supabase.from("scheduled_tasks").insert([
      { title: text, date, end_date: end, note }
    ]);
    if (error) return reportSaveError("add the task", error);

    setText("");
    setDate("");
    setEndDate("");
    setNote("");
    refresh();
  };

  const toggleTask = async (task) => {
    const { error } = await supabase
      .from("scheduled_tasks")
      .update({ completed: !task.completed })
      .eq("id", task.id);
    if (error) return reportSaveError("update the task", error);

    refresh();
  };

  const deleteTask = async (id) => {
    const { error } = await supabase.from("scheduled_tasks").delete().eq("id", id);
    if (error) return reportSaveError("delete the task", error);
    refresh();
  };

  return (
    <div className="card iii">
      <div className="tdy">
      <h2>Today Scheduled</h2>
      <input
        type="date"
        value={selectedDate}
        onChange={(e)=>setSelectedDate(e.target.value)}
      />

      {tasks.map((task) => (
        <div key={task.id} className="task">

          <div
            className="task-header"
            onClick={() =>
              setOpenId(openId === task.id ? null : task.id)
            }
          >
            <span onClick={(e) => { e.stopPropagation(); toggleTask(task); }}>
              {task.completed ? "✔" : "☐"} {task.title}
            </span>
            {rangeLabel(task) && <span className="range">📅 {rangeLabel(task)}</span>}
          </div>

          {openId === task.id && (
            <div className="task-body">
              {task.note && <div>📝 {task.note}</div>}
              <button className="btn btn-danger" onClick={()=>deleteTask(task.id)}>✖</button>
            </div>
          )}
        </div>
      ))}

      </div>

      <div className="add-bar2">
        <input value={text} onChange={(e)=>setText(e.target.value)} placeholder="Task"/>
        <div className="date-range">
          <label>
            From
            <input
              type="date"
              value={date}
              onChange={(e) => {
                setDate(e.target.value);
                if (endDate && endDate < e.target.value) setEndDate(e.target.value);
              }}
            />
          </label>
          <label>
            To
            <input
              type="date"
              value={endDate}
              min={date || undefined}
              onChange={(e)=>setEndDate(e.target.value)}
            />
          </label>
        </div>
        <input value={note} onChange={(e)=>setNote(e.target.value)} placeholder="Note"/>
        <button className="btn" onClick={addTask}>✔</button>
      </div>

      

      
    </div>
  );
}

export default Scheduled;