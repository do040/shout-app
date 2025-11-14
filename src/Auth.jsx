import { useEffect, useMemo, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { LogIn, UserPlus, KeyRound, Search, ArrowRight, ArrowLeft } from "lucide-react";

// Local storage keys
const USERS_KEY = "shout:users";
const PROFILE_KEY = "shout:profile";

// tiny utils
const uid = () => Math.random().toString(36).slice(2, 10);
const loadUsers = () => {
  try { return JSON.parse(localStorage.getItem(USERS_KEY) || "[]"); } catch { return []; }
};
const saveUsers = (list) => localStorage.setItem(USERS_KEY, JSON.stringify(list));
const saveProfile = (p) => localStorage.setItem(PROFILE_KEY, JSON.stringify(p));
const getProfile = () => {
  try { return JSON.parse(localStorage.getItem(PROFILE_KEY) || "null"); } catch { return null; }
};

export default function Auth() {
  const nav = useNavigate();
  const [mode, setMode] = useState("signin"); // signin | signup | forgotpw | forgotuser
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  // shared fields
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [username, setUsername] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");

  // forgot flows
  const [resetCode, setResetCode] = useState(""); // display-only demo
  const [recoveredUsername, setRecoveredUsername] = useState("");

  useEffect(() => {
    // if already signed in, go straight to app
    if (getProfile()) nav("/home", { replace: true });
  }, [nav]);

  const switchMode = (m) => {
    setMode(m);
    setMsg(""); setErr("");
    setEmail(""); setPhone(""); setUsername(""); setName(""); setPassword("");
    setResetCode(""); setRecoveredUsername("");
  };

  function handleSignUp(e) {
    e.preventDefault();
    setMsg(""); setErr("");
    const users = loadUsers();
    const exists = users.find(u => u.email?.toLowerCase() === email.toLowerCase() || (username && u.username?.toLowerCase() === username.toLowerCase()));
    if (exists) { setErr("That email/username is already registered."); return; }
    if (!email && !phone) { setErr("Please provide an email or phone."); return; }
    if (!password) { setErr("Please choose a password."); return; }

    const user = {
      id: uid(),
      name: name || username || email || phone,
      email: email || "",
      phone: phone || "",
      username: username || email || phone,
      // DEMO ONLY: storing password in plain text. Do NOT do this in production.
      password,
      createdAt: Date.now(),
    };
    users.push(user);
    saveUsers(users);
    saveProfile({ id: user.id, name: user.name, email: user.email, phone: user.phone, username: user.username });
    setMsg("Account created. Redirecting…");
    setTimeout(() => nav("/home"), 400);
  }

  function handleSignIn(e) {
    e.preventDefault();
    setMsg(""); setErr("");
    const users = loadUsers();
    const q = (username || email || phone || "").toLowerCase().trim();
    const user = users.find(u =>
      (u.email && u.email.toLowerCase() === q) ||
      (u.username && u.username.toLowerCase() === q) ||
      (u.phone && u.phone.toLowerCase() === q)
    );
    if (!user || user.password !== password) { setErr("Invalid credentials."); return; }
    saveProfile({ id: user.id, name: user.name, email: user.email, phone: user.phone, username: user.username });
    setMsg("Signed in. Redirecting…");
    setTimeout(() => nav("/home"), 300);
  }

  function handleForgotPassword(e) {
    e.preventDefault();
    setMsg(""); setErr("");
    const users = loadUsers();
    const q = (email || username || phone || "").toLowerCase().trim();
    const user = users.find(u =>
      (email && u.email?.toLowerCase() === q) ||
      (username && u.username?.toLowerCase() === q) ||
      (phone && u.phone?.toLowerCase() === q)
    );
    if (!user) { setErr("We couldn’t find an account with those details."); return; }
    // DEMO: generate code and "show" it
    const code = Math.random().toString(36).slice(2, 8).toUpperCase();
    setResetCode(code);
    setMsg("Reset code generated (demo). In production we’d email/SMS this.");
  }

  function handleForgotUsername(e) {
    e.preventDefault();
    setMsg(""); setErr("");
    const users = loadUsers();
    const q = (email || phone || "").toLowerCase().trim();
    const user = users.find(u =>
      (email && u.email?.toLowerCase() === q) ||
      (phone && u.phone?.toLowerCase() === q)
    );
    if (!user) { setErr("No account matched that email/phone."); return; }
    setRecoveredUsername(user.username || user.email || "(no username set)");
    setMsg("We found your username (demo).");
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-100 to-purple-200 flex items-center justify-center p-6">
      <div className="w-full max-w-md rounded-2xl bg-white/90 backdrop-blur shadow p-6">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-2xl font-bold text-purple-700">Shout — Welcome</h1>
          <Link to="/home" className="text-sm text-purple-600 underline">Skip demo</Link>
        </div>

        {/* Mode switcher */}
        <div className="flex gap-2 mb-4">
          <button className={`flex-1 rounded-xl px-3 py-2 text-sm ${mode==='signin'?'bg-purple-600 text-white':'bg-purple-50 text-purple-700'}`} onClick={() => switchMode('signin')}>
            <div className="inline-flex items-center gap-1"><LogIn size={16}/> Sign in</div>
          </button>
          <button className={`flex-1 rounded-xl px-3 py-2 text-sm ${mode==='signup'?'bg-purple-600 text-white':'bg-purple-50 text-purple-700'}`} onClick={() => switchMode('signup')}>
            <div className="inline-flex items-center gap-1"><UserPlus size={16}/> Sign up</div>
          </button>
        </div>

        {mode === "signin" && (
          <form onSubmit={handleSignIn} className="space-y-3">
            <div>
              <label className="block text-xs text-gray-500 mb-1">Email / Username / Phone</label>
              <input className="w-full rounded-xl border p-3" value={username} onChange={e=>setUsername(e.target.value)} placeholder="e.g. amy@example.com" />
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Password</label>
              <input className="w-full rounded-xl border p-3" type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="••••••••" />
            </div>
            {err && <p className="text-red-600 text-sm">{err}</p>}
            {msg && <p className="text-green-700 text-sm">{msg}</p>}
            <button className="w-full rounded-2xl bg-purple-600 hover:bg-purple-700 text-white px-4 py-3 font-medium shadow">
              Sign in <ArrowRight className="inline-block ml-1" size={16}/>
            </button>
            <div className="flex justify-between text-sm mt-2">
              <button type="button" className="underline text-purple-700" onClick={()=>switchMode('forgotpw')}>Forgot password?</button>
              <button type="button" className="underline text-purple-700" onClick={()=>switchMode('forgotuser')}>Forgot username?</button>
            </div>
          </form>
        )}

        {mode === "signup" && (
          <form onSubmit={handleSignUp} className="space-y-3">
            <div>
              <label className="block text-xs text-gray-500 mb-1">Name</label>
              <input className="w-full rounded-xl border p-3" value={name} onChange={e=>setName(e.target.value)} placeholder="Your name" />
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Email</label>
              <input className="w-full rounded-xl border p-3" type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com" />
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Phone</label>
              <input className="w-full rounded-xl border p-3" value={phone} onChange={e=>setPhone(e.target.value)} placeholder="+61..." />
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Username (optional)</label>
              <input className="w-full rounded-xl border p-3" value={username} onChange={e=>setUsername(e.target.value)} placeholder="Pick a username (or leave blank)" />
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Password</label>
              <input className="w-full rounded-xl border p-3" type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="••••••••" />
            </div>
            {err && <p className="text-red-600 text-sm">{err}</p>}
            {msg && <p className="text-green-700 text-sm">{msg}</p>}
            <button className="w-full rounded-2xl bg-purple-600 hover:bg-purple-700 text-white px-4 py-3 font-medium shadow">
              Create account <ArrowRight className="inline-block ml-1" size={16}/>
            </button>
            <div className="text-sm mt-2">
              <button type="button" className="underline text-purple-700" onClick={()=>switchMode('signin')}>
                <ArrowLeft className="inline-block mr-1" size={14}/> Back to sign in
              </button>
            </div>
          </form>
        )}

        {mode === "forgotpw" && (
          <form onSubmit={handleForgotPassword} className="space-y-3">
            <p className="text-sm text-gray-700">Enter your email, username, or phone. We’ll generate a reset code (demo).</p>
            <input className="w-full rounded-xl border p-3" value={email} onChange={e=>setEmail(e.target.value)} placeholder="Email (or leave blank)" />
            <input className="w-full rounded-xl border p-3" value={username} onChange={e=>setUsername(e.target.value)} placeholder="Username (or leave blank)" />
            <input className="w-full rounded-xl border p-3" value={phone} onChange={e=>setPhone(e.target.value)} placeholder="Phone (or leave blank)" />
            {resetCode && <p className="text-sm text-gray-800">Reset code: <span className="font-mono">{resetCode}</span></p>}
            {err && <p className="text-red-600 text-sm">{err}</p>}
            {msg && <p className="text-green-700 text-sm">{msg}</p>}
            <div className="flex gap-2">
              <button className="flex-1 rounded-2xl bg-purple-600 hover:bg-purple-700 text-white px-4 py-3 font-medium shadow">
                Get reset code
              </button>
              <button type="button" className="flex-1 rounded-2xl bg-white hover:bg-purple-50 text-purple-700 px-4 py-3 shadow"
                onClick={()=>switchMode('signin')}>Back</button>
            </div>
          </form>
        )}

        {mode === "forgotuser" && (
          <form onSubmit={handleForgotUsername} className="space-y-3">
            <p className="text-sm text-gray-700">Enter your email or phone. We’ll show the username (demo).</p>
            <input className="w-full rounded-xl border p-3" value={email} onChange={e=>setEmail(e.target.value)} placeholder="Email" />
            <input className="w-full rounded-xl border p-3" value={phone} onChange={e=>setPhone(e.target.value)} placeholder="Phone" />
            {recoveredUsername && <p className="text-sm text-gray-800">Username: <span className="font-mono">{recoveredUsername}</span></p>}
            {err && <p className="text-red-600 text-sm">{err}</p>}
            {msg && <p className="text-green-700 text-sm">{msg}</p>}
            <div className="flex gap-2">
              <button className="flex-1 rounded-2xl bg-purple-600 hover:bg-purple-700 text-white px-4 py-3 font-medium shadow">
                Find username <Search className="inline-block ml-1" size={16}/>
              </button>
              <button type="button" className="flex-1 rounded-2xl bg-white hover:bg-purple-50 text-purple-700 px-4 py-3 shadow"
                onClick={()=>switchMode('signin')}>Back</button>
            </div>
          </form>
        )}
                {/* App store / Play store links */}
        <div className="mt-6 border-t pt-4 text-center text-xs text-gray-500">
          <p className="mb-2">Prefer the mobile app?</p>
          <div className="flex justify-center gap-3">
            {/* Replace # with real store links when you have them */}
            <a
              href="#"
              className="inline-flex items-center gap-2 rounded-xl px-3 py-2 bg-black text-white text-xs font-medium"
            >
              {/* simple fake logo circle */}
              <span className="w-4 h-4 rounded-full bg-white/20" />
              <span>Download on the<br />App Store</span>
            </a>
            <a
              href="#"
              className="inline-flex items-center gap-2 rounded-xl px-3 py-2 bg-[#2DAB5F] text-white text-xs font-medium"
            >
              <span className="w-4 h-4 rounded-sm bg-white/20" />
              <span>Get it on<br />Google Play</span>
            </a>
          </div>
          <p className="mt-2 text-[11px] text-gray-400">
            (Coming soon — buttons are placeholders for now.)
          </p>
        </div>
      </div>
    </div>
  );
}
