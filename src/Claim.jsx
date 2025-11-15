import QRCode from "react-qr-code";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams, Link, useNavigate } from "react-router-dom";
import { Check, AlertTriangle, Coffee, Beer, ArrowLeft, MapPin } from "lucide-react";

/* --- Items --- */
const ITEMS = {
  latte: { name: "Latte", emoji: "☕", Icon: Coffee },
  flatwhite: { name: "Flat White", emoji: "☕", Icon: Coffee },
  beer: { name: "Beer", emoji: "🍺", Icon: Beer },
  craft: { name: "Craft Beer", emoji: "🍺", Icon: Beer },
};

/* --- Demo venues (fallback for old links) --- */
const VENUES = [
  { id: "v1", name: "Daily Grind Café",  type: "cafe", lat: -27.4698, lon: 153.0251, address: "123 Queen St, Brisbane" },
  { id: "v2", name: "Riverside Roasters", type: "cafe", lat: -27.4689, lon: 153.0225, address: "5 Eagle St, Brisbane" },
  { id: "v3", name: "Laneway Brews",     type: "bar",  lat: -27.4712, lon: 153.0237, address: "74 Albert St, Brisbane" },
  { id: "v4", name: "The Hoppy Kangaroo", type: "bar",  lat: -27.4731, lon: 153.0280, address: "200 George St, Brisbane" },
  { id: "v5", name: "City Central Coffee",type: "cafe", lat: -27.4667, lon: 153.0287, address: "Ann St, Brisbane" },
];

const Card = ({ className = "", children }) => (
  <div className={`rounded-2xl bg-white/90 backdrop-blur shadow p-4 ${className}`}>{children}</div>
);
const Button = ({ className = "", children, ...props }) => (
  <button className={`rounded-2xl px-4 py-3 font-medium shadow transition active:scale-[0.98] ${className}`} {...props}>
    {children}
  </button>
);

function mapLink(lat, lon, label) {
  const q = encodeURIComponent(label || `${lat},${lon}`);
  return `https://www.google.com/maps?q=${q}&ll=${lat},${lon}&z=17`;
}

const PROFILE_KEY = "shout:profile"; // simple demo “account”

export default function Claim() {
  const [params] = useSearchParams();
  const navigate = useNavigate();

  const id = params.get("id") || "";
  const toName = params.get("to") || "you";
  const itemId = params.get("item") || "";
  const signupRequired = params.get("signup") === "1";
  const remail = params.get("remail") || "";
  const rphone = params.get("rphone") || "";
  const item = ITEMS[itemId];

  // Icon for the drink
  const ItemIcon = item ? item.Icon : ITEMS.latte.Icon;

  // Venue from URL (supports demo + live)
  const venueId = params.get("venue") || "";
  const vname = params.get("vname") || "";
  const vtype = params.get("vtype") || "";
  const vlat  = params.get("vlat");
  const vlon  = params.get("vlon");
  const vaddr = params.get("vaddr") || "";

  let venue = VENUES.find(v => v.id === venueId) || null;
  if (!venue && (vname || vlat || vlon)) {
    const lat = vlat ? parseFloat(vlat) : undefined;
    const lon = vlon ? parseFloat(vlon) : undefined;
    if (!Number.isNaN(lat) && !Number.isNaN(lon)) {
      venue = {
        id: venueId || `link-${vname}-${lat},${lon}`,
        name: vname || "Selected Venue",
        type: vtype || "cafe",
        lat,
        lon,
        address: vaddr || "Nearby",
      };
    }
  }

  const storageKey = useMemo(() => `claim:${id}`, [id]);
  const [claimed, setClaimed] = useState(false);
  const [error, setError] = useState("");

  const [profile, setProfile] = useState(null);

  // 🔑 IMPORTANT CHANGE:
  // If this link requires signup, IGNORE any existing profile in localStorage.
  // Otherwise (signupRequired = false), we load the profile normally.
  useEffect(() => {
    if (signupRequired) {
      setProfile(null);
      return;
    }
    try {
      const raw = localStorage.getItem(PROFILE_KEY);
      setProfile(raw ? JSON.parse(raw) : null);
    } catch {
      setProfile(null);
    }
  }, [signupRequired]);

  // Gate: only show signup form + block claim when (signupRequired === true AND profile is still null)
  const needSignupGate = signupRequired && !profile;

  useEffect(() => {
    if (!id || !item) {
      setError("This claim link is missing details or is invalid.");
      return;
    }
    const existing = localStorage.getItem(storageKey);
    setClaimed(existing === "claimed");
  }, [id, item, storageKey]);

  const handleCreateProfile = (e) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const name = (form.get("name") || "").toString().trim();
    const email = (form.get("email") || "").toString().trim();
    const phone = (form.get("phone") || "").toString().trim();
    if (!name || (!email && !phone)) {
      alert("Please enter your name and at least an email or phone.");
      return;
    }
    const p = { id: `u-${Date.now()}`, name, email, phone, createdAt: Date.now() };
    localStorage.setItem(PROFILE_KEY, JSON.stringify(p));
    setProfile(p);
    setError("");
  };

  const qrValue = useMemo(() => {
    const payload = {
      type: "shout-redeem",
      id,
      venue: venue?.id || "",
      item: itemId,
      ts: Date.now(),
    };
    try {
      return `shout://${btoa(JSON.stringify(payload))}`;
    } catch {
      return JSON.stringify(payload);
    }
  }, [id, venue, itemId]);

  const shortCode = useMemo(() => (id || "").slice(-6).toUpperCase(), [id]);

  const handleClaim = () => {
    if (!id || !item || !venue) {
      setError("Invalid claim link.");
      return;
    }
    if (needSignupGate) {
      setError("Please create your Shout profile first.");
      return;
    }
    localStorage.setItem(storageKey, "claimed");
    setClaimed(true);
    setError("");
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-100 to-purple-200 flex flex-col items-center p-6">
      <div className="w-full max-w-xl">
        <div className="flex items-center gap-3 mb-6">
          <Button
            className="bg-white/70 hover:bg-white text-purple-700 flex items-center gap-2"
            onClick={() => navigate("/")}
          >
            <ArrowLeft size={18} /> Home
          </Button>
          <h1 className="text-3xl font-bold text-purple-700">Claim your Shout</h1>
        </div>

        {!item || !id ? (
          <Card className="text-center">
            <div className="flex justify-center mb-3 text-orange-600">
              <AlertTriangle />
            </div>
            <p className="text-gray-800 font-semibold mb-2">Invalid link</p>
            <p className="text-gray-600">Ask your friend to resend the shout.</p>
          </Card>
        ) : !venue ? (
          <Card className="text-center py-8">
            <div className="flex justify-center mb-3 text-orange-600">
              <AlertTriangle />
            </div>
            <h2 className="text-2xl font-bold text-purple-700 mb-2">
              This shout is missing a venue
            </h2>
            <p className="text-gray-700 mb-6">
              Ask your friend to resend with a selected venue.
            </p>
            <Link
              to="/"
              className="rounded-2xl px-4 py-3 bg-white hover:bg-purple-50 text-purple-700 shadow inline-block"
            >
              Back to Home
            </Link>
          </Card>
        ) : (
          <Card className="py-8 text-center">
            {/* Signup gate (only when signupRequired && no profile yet) */}
            {needSignupGate && (
              <div className="mb-6 text-left inline-block w-full max-w-md">
                <p className="text-sm text-gray-700 mb-3">
                  To claim this shout, please create your free Shout profile.
                </p>
                <form
                  onSubmit={handleCreateProfile}
                  className="bg-white/80 rounded-2xl p-4 shadow space-y-3"
                >
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">
                      Name
                    </label>
                    <input
                      name="name"
                      required
                      className="w-full rounded-xl border p-2"
                      placeholder="Your name"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">
                      Email
                    </label>
                    <input
                      name="email"
                      type="email"
                      defaultValue={remail}
                      className="w-full rounded-xl border p-2"
                      placeholder="you@example.com"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">
                      Phone
                    </label>
                    <input
                      name="phone"
                      defaultValue={rphone}
                      className="w-full rounded-xl border p-2"
                      placeholder="+61..."
                    />
                  </div>
                  <Button
                    type="submit"
                    className="bg-purple-600 hover:bg-purple-700 text-white w-full"
                  >
                    Create profile
                  </Button>
                </form>
              </div>
            )}

            <div className="flex justify-center mb-4">
              <div className="w-16 h-16 rounded-2xl bg-white/80 shadow flex items-center justify-center">
                <ItemIcon />
              </div>
            </div>

            <h2 className="text-2xl font-bold text-purple-700 mb-2">
              A friend shouted {toName} a {item.name} {item.emoji}
            </h2>

            <p className="text-gray-700 mb-4">Redeem only at:</p>
            <div className="text-left inline-block bg-white/80 rounded-2xl p-4 shadow mb-4">
              <p className="font-semibold text-gray-800">
                {venue.name}{" "}
                <span className="text-xs uppercase text-gray-400 ml-1">
                  {venue.type}
                </span>
              </p>
              <p className="text-sm text-gray-600">{venue.address}</p>
              <a
                href={mapLink(venue.lat, venue.lon, venue.name)}
                target="_blank"
                rel="noreferrer"
                className="mt-2 inline-flex items-center gap-2 rounded-xl px-3 py-2 bg-purple-600 hover:bg-purple-700 text-white text-sm"
              >
                <MapPin size={16} /> Open in Maps
              </a>
            </div>

            {error && <p className="text-red-600 mb-3">{error}</p>}

            {!claimed ? (
              <>
                <div className="flex gap-3 justify-center mb-2">
                  <Button
                    className={`text-white flex items-center gap-2 ${
                      needSignupGate ? "bg-gray-400 cursor-not-allowed" : "bg-purple-600 hover:bg-purple-700"
                    }`}
                    onClick={handleClaim}
                    aria-disabled={needSignupGate}
                  >
                    <Check size={18} /> Claim now
                  </Button>
                  <Link
                    to="/"
                    className="rounded-2xl px-4 py-3 bg-white hover:bg-purple-50 text-purple-700 shadow"
                  >
                    Maybe later
                  </Link>
                </div>
                <p className="text-xs text-gray-500">
                  {needSignupGate
                    ? "(Create a profile to enable claiming.)"
                    : "(Demo) Once claimed on this device, this link can’t be used again."}
                </p>
              </>
            ) : (
              <>
                <div className="mt-6 flex flex-col items-center">
                  <p className="text-sm text-gray-600 mb-2">
                    Show this QR to the merchant to redeem:
                  </p>
                  <div className="bg-white p-4 rounded-2xl shadow">
                    <QRCode
                      value={qrValue}
                      size={200}
                      style={{ height: "auto", maxWidth: "100%", width: "200px" }}
                    />
                  </div>
                  <p className="mt-2 text-xs text-gray-500 max-w-sm break-all">
                    Backup code: <span className="font-mono">{shortCode}</span>
                  </p>
                </div>
                <p className="text-xs text-gray-500 mt-3">
                  (Demo) Any QR scanner app can read this; in production the venue app would validate the token.
                </p>
              </>
            )}
                        {/* App download section */}
            <div className="mt-8 pt-4 border-t border-purple-100">
              <p className="text-xs text-gray-500 mb-3">
                Love this? Get the Shout app on your phone:
              </p>
              <div className="flex flex-wrap justify-center gap-3">
                {/* Fake App Store button */}
                <a
                  href="#"
                  onClick={(e) => e.preventDefault()}
                  className="flex items-center gap-2 rounded-xl border border-black/10 bg-black text-white px-4 py-2 text-xs shadow-sm hover:bg-black/90 transition"
                >
                  <div className="text-2xl leading-none"></div>
                  <div className="flex flex-col items-start leading-tight">
                    <span className="text-[10px] uppercase tracking-wide">Download on the</span>
                    <span className="text-sm font-semibold">App Store</span>
                  </div>
                </a>

                {/* Fake Google Play button */}
                <a
                  href="#"
                  onClick={(e) => e.preventDefault()}
                  className="flex items-center gap-2 rounded-xl border border-black/10 bg-white text-black px-4 py-2 text-xs shadow-sm hover:bg-gray-50 transition"
                >
                  <div className="w-4 h-4 rounded-[4px] bg-gradient-to-br from-green-400 via-yellow-400 to-blue-500" />
                  <div className="flex flex-col items-start leading-tight">
                    <span className="text-[10px] uppercase tracking-wide">Get it on</span>
                    <span className="text-sm font-semibold">Google Play</span>
                  </div>
                </a>
              </div>
              <p className="mt-2 text-[10px] text-gray-400 text-center">
                (Demo only — wire these buttons to the real stores later.)
              </p>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
