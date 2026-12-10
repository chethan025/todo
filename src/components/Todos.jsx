import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { logLoadError, reportSaveError } from "../lib/errors";

// Returns the reminders, or null if loading failed.
async function loadTodos() {
  const { data, error } = await supabase.from("todos").select("*");
  if (error) {
    logLoadError("reminders", error);
    return null;
  }
  return data;
}

function Todos() {
  const [tasks, setTasks] = useState([]);
  const [text, setText] = useState("");
  const [note, setNote] = useState("");
  const [openId, setOpenId] = useState(null);

  useEffect(() => {
    let cancelled = false;
    loadTodos().then((data) => {
      if (!cancelled && data) setTasks(data);
    });
    return () => { cancelled = true; };
  }, []);

  const refresh = async () => {
    const data = await loadTodos();
    if (data) setTasks(data);
  };

  const addTask = async () => {
    if (!text) return;

    const { error } = await supabase.from("todos").insert([{ title: text, note }]);
    if (error) return reportSaveError("add the reminder", error);

    setText("");
    setNote("");
    refresh();
  };

  const toggleTask = async (task) => {
    const { error } = await supabase
      .from("todos")
      .update({ completed: !task.completed })
      .eq("id", task.id);
    if (error) return reportSaveError("update the reminder", error);

    refresh();
  };

  const deleteTask = async (id) => {
    const { error } = await supabase.from("todos").delete().eq("id", id);
    if (error) return reportSaveError("delete the reminder", error);
    refresh();
  };

  return (
    <div className="card">
      <h2>Reminders</h2>

      <div className="add-bar2">
        <input value={text} onChange={(e)=>setText(e.target.value)} placeholder="Todo"/>
        <input value={note} onChange={(e)=>setNote(e.target.value)} placeholder="Note"/>
        <button className="btn" onClick={addTask}>✔</button>
      </div>

      {tasks.map(task => (
        <div key={task.id} className="task">

          <div
            className="task-header"
            onClick={()=>setOpenId(openId === task.id ? null : task.id)}
          >
            <span onClick={(e) => { e.stopPropagation(); toggleTask(task); }}>
              {task.completed ? "✔" : "☐"} {task.title}
            </span>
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
  );
}

export default Todos;