import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { localDate } from "../lib/date";
import { logLoadError, reportSaveError } from "../lib/errors";

// Returns the routines with "completed" reset for any not ticked off today,
// or null if loading failed.
async function loadDailyTasks(today) {
  const { data, error } = await supabase
    .from("daily_routines")
    .select("*")
    .order("created_at", { ascending: true });

  if (error) {
    logLoadError("daily tasks", error);
    return null;
  }

  return data.map((task) =>
    task.last_completed_date !== today ? { ...task, completed: false } : task
  );
}

// The editable fields of each task, keyed by id.
function editDataFor(tasks) {
  const edit = {};
  tasks.forEach((t) => {
    edit[t.id] = {
      note: t.note || "",
      next_day_reminder: t.next_day_reminder || "",
    };
  });
  return edit;
}

function Daily() {
  const [tasks, setTasks] = useState([]);
  const [openId, setOpenId] = useState(null);

  const [text, setText] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [editData, setEditData] = useState({});

  const today = localDate();

  useEffect(() => {
    let cancelled = false;
    loadDailyTasks(today).then((updated) => {
      if (cancelled || !updated) return;
      setTasks(updated);
      setEditData(editDataFor(updated));
    });
    return () => { cancelled = true; };
  }, [today]);

  const refresh = async () => {
    const updated = await loadDailyTasks(today);
    if (!updated) return;
    setTasks(updated);
    setEditData(editDataFor(updated));
  };

  const addTask = async () => {
    if (!text.trim()) return;

    const { error } = await supabase.from("daily_routines").insert([
      { title: text, "start-time": startTime, "end-time": endTime }
    ]);
    if (error) return reportSaveError("add the task", error);

    setText("");
    setStartTime("");
    setEndTime("");
    refresh();
  };

  const toggleTask = async (task) => {
    const { error } = await supabase.from("daily_routines")
      .update({ completed: !task.completed, last_completed_date: today })
      .eq("id", task.id);
    if (error) return reportSaveError("update the task", error);

    refresh();
  };

  const saveTask = async (id) => {
    const { error } = await supabase.from("daily_routines")
      .update(editData[id])
      .eq("id", id);
    if (error) return reportSaveError("save the task", error);

    refresh();
  };

  const deleteTask = async (id) => {
    const { error } = await supabase.from("daily_routines").delete().eq("id", id);
    if (error) return reportSaveError("delete the task", error);
    refresh();
  };

  return (
    <div className="card">
      <h2>Daily Tasks</h2>

      <div className="add-bar">
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Task"/>
        <input type="time" value={startTime} onChange={(e)=>setStartTime(e.target.value)}/>
        <input type="time" value={endTime} onChange={(e)=>setEndTime(e.target.value)}/>
        <button className="btn" onClick={addTask}>✔</button>
      </div>

      {tasks.map((task) => (
        <div key={task.id} className="task">

          <div className="task-header" onClick={() => setOpenId(openId === task.id ? null : task.id)}>
            <span onClick={(e) => { e.stopPropagation(); toggleTask(task); }}>
              {task.completed ? "✔" : "☐"} {task.title}
            </span>

            <span>⏰ {task["start-time"] || "--"} → {task["end-time"] || "--"}</span>
          </div>

          {openId === task.id && (
            <div className="task-body">
              <textarea
                value={editData[task.id]?.note}
                onChange={(e)=>setEditData(prev=>({...prev,[task.id]:{...prev[task.id],note:e.target.value}}))}
                placeholder="Note"
              />

              <textarea
                value={editData[task.id]?.next_day_reminder}
                onChange={(e)=>setEditData(prev=>({...prev,[task.id]:{...prev[task.id],next_day_reminder:e.target.value}}))}
                placeholder="Next day"
              />

              <div>
                <button className="btn btn-icon" onClick={()=>saveTask(task.id)}>✔</button>
                <button className="btn btn-danger btn-icon" onClick={()=>deleteTask(task.id)}>✖</button>
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

export default Daily;