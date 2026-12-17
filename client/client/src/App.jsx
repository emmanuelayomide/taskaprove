import { useEffect, useState } from "react";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
const box = "w-full border rounded p-2";
const btn = "w-full bg-blue-600 text-white rounded p-2";

async function request(path, body, token) {
  const res = await fetch(API + path, {
    method: body ? "POST" : "GET",
    headers: {
      "Content-Type": "application/json",
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: body && JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message);
  return data;
}

export default function App() {
  const [token, setToken] = useState(localStorage.getItem("token"));
  const [step, setStep] = useState("login");
  const [form, setForm] = useState({ name: "", email: "", phone: "", code: "" });
  const [user, setUser] = useState(null);
  const [task, setTask] = useState("");
  const [newTask, setNewTask] = useState("");
  const [message, setMessage] = useState("");

  function logout() {
    localStorage.removeItem("token");
    setToken(null);
    setUser(null);
    setTask("");
    setMessage("");
    setStep("login");
  }

  useEffect(() => {
    if (token) request("/user/me", null, token).then(setUser).catch(logout);
  }, [token]);

  async function submit(e) {
    e.preventDefault();
    setMessage("");
    try {
      if (step === "verify") {
        const data = await request("/auth/verify-otp", form);
        localStorage.setItem("token", data.token);
        setToken(data.token);
      } else {
        const data = await request(`/auth/${step}`, form);
        setMessage(data.message);
        setStep("verify");
      }
    } catch (err) {
      setMessage(err.message);
    }
  }

  async function getTask() {
    try {
      const data = await request("/user/task", null, token);
      setTask(data.task);
    } catch (err) {
      setMessage(err.message);
    }
  }

  async function addTask(e) {
    e.preventDefault();
    try {
      const data = await request("/user/tasks", { title: newTask }, token);
      setMessage(data.message);
      setNewTask("");
    } catch (err) {
      setMessage(err.message);
    }
  }

  const input = (key, label) => (
    <input
      className={box}
      placeholder={label}
      value={form[key]}
      onChange={(e) => setForm({ ...form, [key]: e.target.value })}
      required
    />
  );

  return (
    <main className="max-w-sm mx-auto p-6 space-y-3">
      <h1 className="text-2xl font-bold">Task Giver</h1>
      <p>{message}</p>

      {token ? (
        <>
          <p>{user?.name}</p>
          <p>{user?.email}</p>
          <p>{user?.phone}</p>
          <button className={btn} onClick={getTask}>My task today</button>
          <p className="text-lg font-semibold">{task}</p>

          {user?.isAdmin && (
            <form onSubmit={addTask} className="space-y-3">
              <input
                className={box}
                placeholder="New task"
                value={newTask}
                onChange={(e) => setNewTask(e.target.value)}
                required
              />
              <button className={btn}>Add task</button>
            </form>
          )}

          <button className="underline" onClick={logout}>Log out</button>
        </>
      ) : (
        <>
          <form onSubmit={submit} className="space-y-3">
            {step === "register" && input("name", "Name")}
            {step !== "verify" && input("email", "Email")}
            {step === "register" && input("phone", "Phone number")}
            {step === "verify" && input("code", "6-digit code")}
            <button className={btn}>
              {step === "verify" ? "Verify" : step === "login" ? "Log in" : "Sign up"}
            </button>
          </form>
          <button
            className="underline"
            onClick={() => setStep(step === "login" ? "register" : "login")}
          >
            {step === "login" ? "Create account" : "Back to log in"}
          </button>
        </>
      )}
    </main>
  );
}