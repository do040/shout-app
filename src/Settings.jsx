import { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { ArrowLeft, Save, Trash2 } from "lucide-react";

const USERS_KEY = "shout:users";
const PROFILE_KEY = "shout:profile";

function loadUsers() {
  try { return JSON.parse(localStorage.getItem(USERS_KEY) || "[]"); } catch { return []; }
}
function saveUsers(users) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

function getProfile() {
  try { return JSON.parse(localStorage.getItem(PROFILE_KEY) || "null"); } catch { return null; }
}
function saveProfile(p) {
  localStorage.setItem(PROFILE_KEY, JSON.stringify(p));
}

export default function Settings() {
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [username, setUsername] = useState("");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  // Auth guard + load existing profile
  useEffect(() => {
    const p = getProfile();
    if (!p || !p.id) {
      navigate("/", { replace: true });
      return;
    }
    setProfile(p);
    setName(p.name || "");
    setEmail(p.email || "");
    setPhone(p.phone || "");
    setUsername(p.username || "");
  }, [navigate]);

  function handleSave(e) {
    e.preventDefault();
    if (!profile) return;
    setMsg(""); setErr("");

    const users = loadUsers();
    const idx = users.findIndex(u => u.id === profile.id);
    if (idx === -1) {
      setErr("Could not find your user record.");
      return;
    }

    // update user
    const updatedUser = {
      ...users[idx],
      name: name || username || email || phone,
      email,
      phone,
      username: username || email || phone,
    };
    users[idx] = updatedUser;
    saveUsers(users);

    const updatedProfile = {
      id: updatedUser.id,
      name: updatedUser.name,
      email: updatedUser.email,
      phone: updatedUser.phone,
      username: updatedUser.username,
    };
    saveProfile(updatedProfile);
    setProfile(updatedProfile);
    setMsg("Settings saved.");
  }

  function handleDeleteAccount() {
    if (!profile) return;
    if (!confirm("Delete your account and local data? This cannot be undone (demo).")) return;

    const users = loadUsers().filter(u => u.id !== profile.id);
    saveUsers(users);
    localStorage.removeItem(PROFILE_KEY);

    // In a real app you’d also revoke tokens / server data.
    navigate("/", { replace: true });
  }

  if (!profile) {
    return null; // or a small loading indicator if you like
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-100 to-purple-200 flex flex-col items-center p-6">
      <div className="w-full max-w-md rounded-2xl bg-white/90 backdrop-blur shadow p-6">
        <div className="flex items-center gap-3 mb-4">
          <button
            className="rounded-2xl px-3 py-2 bg-white hover:bg-purple-50 text-purple-700 shadow flex items-center gap-1 text-sm"
            onClick={() => navigate("/home")}
          >
            <ArrowLeft size={16} /> Back
          </button>
          <h1 className="text-xl font-bold text-purple-700">Settings</h1>
        </div>

        <form onSubmit={handleSave} className="space-y-3">
          <div>
            <label className="block text-xs text-gray-500 mb-1">Name</label>
            <input
              className="w-full rounded-xl border p-3"
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="Your name"
            />
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">Email</label>
            <input
              className="w-full rounded-xl border p-3"
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">Phone</label>
            <input
              className="w-full rounded-xl border p-3"
              value={phone}
              onChange={e => setPhone(e.target.value)}
              placeholder="+61..."
            />
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">Username</label>
            <input
              className="w-full rounded-xl border p-3"
              value={username}
              onChange={e => setUsername(e.target.value)}
              placeholder="Your username"
            />
          </div>

          {err && <p className="text-sm text-red-600">{err}</p>}
          {msg && <p className="text-sm text-green-700">{msg}</p>}

          <button className="w-full rounded-2xl bg-purple-600 hover:bg-purple-700 text-white px-4 py-3 font-medium shadow flex items-center justify-center gap-1">
            <Save size={18} /> Save changes
          </button>
        </form>

        <div className="mt-6 border-t pt-4">
          <p className="text-xs text-gray-500 mb-2">
            Danger zone (demo only — wipes local data on this device).
          </p>
          <button
            onClick={handleDeleteAccount}
            className="w-full rounded-2xl bg-red-600 hover:bg-red-700 text-white px-4 py-3 font-medium shadow flex items-center justify-center gap-1 text-sm"
          >
            <Trash2 size={16} /> Delete account & sign out
          </button>
        </div>

        <div className="mt-4 text-xs text-gray-500 text-center">
          <Link to="/home" className="underline text-purple-700">Back to Shouts</Link>
        </div>
      </div>
    </div>
  );
}
