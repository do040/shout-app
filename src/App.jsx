import QRCode from "react-qr-code";
import { useEffect, useMemo, useState } from "react";
import {
  Gift,
  Trophy,
  Smile,
  ArrowLeft,
  Coffee,
  Beer,
  Send,
  Share2,
  Check,
  MapPin,
  Search,
  Map,
  UserSearch,
  UserPlus,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Link, useNavigate } from "react-router-dom";

/* ---------------- Geo helpers ---------------- */
function kmBetween(aLat, aLon, bLat, bLon) {
  const toRad = (d) => (d * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(bLat - aLat);
  const dLon = toRad(bLon - aLon);
  const lat1 = toRad(aLat);
  const lat2 = toRad(bLat);
  const x =
    Math.sin(dLat / 2) ** 2 +
    Math.sin(dLon / 2) ** 2 * Math.cos(lat1) * Math.cos(lat2);
  return 2 * R * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
}

/* ---------------- Live data (Overpass / OpenStreetMap) ---------------- */
async function fetchNearbyRealVenues(center, itemId, radiusKm) {
  const wantsCafe = itemId === "latte" || itemId === "flatwhite";
  const wantsBar = itemId === "beer" || itemId === "craft";
  const amenity = wantsCafe
    ? "cafe|coffee_shop"
    : wantsBar
    ? "bar|pub"
    : "cafe|coffee_shop|bar|pub";

  const radiusM = Math.round(radiusKm * 1000);
  const q = `
    [out:json][timeout:25];
    ( node["amenity"~"${amenity}"](around:${radiusM},${center.lat},${center.lon}); );
    out body 100;
  `;
  const res = await fetch("https://overpass-api.de/api/interpreter", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" },
    body: "data=" + encodeURIComponent(q),
  });
  const data = await res.json();
  const els = Array.isArray(data.elements) ? data.elements : [];

  const mapped = els
    .map((e) => {
      const t = e.tags || {};
      const name = t.name || "Unnamed";
      const type =
        t.amenity === "pub"
          ? "bar"
          : t.amenity === "bar"
          ? "bar"
          : "cafe";
      const lat = e.lat,
        lon = e.lon;
      if (lat == null || lon == null) return null;
      return {
        id: `osmid-${e.id}`,
        name,
        type,
        lat,
        lon,
        address:
          t["addr:full"] ||
          [t["addr:housenumber"], t["addr:street"], t["addr:suburb"]]
            .filter(Boolean)
            .join(" ") ||
          "Nearby",
      };
    })
    .filter(Boolean)
    .map((v) => ({
      ...v,
      km: kmBetween(center.lat, center.lon, v.lat, v.lon),
    }))
    .filter((v) => v.km <= radiusKm)
    .sort((a, b) => a.km - b.km)
    .slice(0, 30);

  return mapped;
}

/* ---------------- Tiny UI helpers ---------------- */
const Button = ({ className = "", children, ...props }) => (
  <button
    className={`rounded-2xl px-4 py-3 font-medium shadow transition active:scale-[0.98] ${className}`}
    {...props}
  >
    {children}
  </button>
);
const Card = ({ className = "", children }) => (
  <div className={`rounded-2xl bg-white/90 backdrop-blur shadow p-4 ${className}`}>
    {children}
  </div>
);
const CardHeader = ({ children }) => (
  <div className="mb-1 font-semibold">{children}</div>
);
const CardContent = ({ children }) => <div>{children}</div>;

/* ---------------- Demo venues (fallback) ---------------- */
const VENUES = [
  {
    id: "v1",
    name: "Daily Grind Café",
    type: "cafe",
    lat: -27.4698,
    lon: 153.0251,
    address: "123 Queen St, Brisbane",
  },
  {
    id: "v2",
    name: "Riverside Roasters",
    type: "cafe",
    lat: -27.4689,
    lon: 153.0225,
    address: "5 Eagle St, Brisbane",
  },
  {
    id: "v3",
    name: "Laneway Brews",
    type: "bar",
    lat: -27.4712,
    lon: 153.0237,
    address: "74 Albert St, Brisbane",
  },
  {
    id: "v4",
    name: "The Hoppy Kangaroo",
    type: "bar",
    lat: -27.4731,
    lon: 153.028,
    address: "200 George St, Brisbane",
  },
  {
    id: "v5",
    name: "City Central Coffee",
    type: "cafe",
    lat: -27.4667,
    lon: 153.0287,
    address: "Ann St, Brisbane",
  },
];

/* ---------------- Canonical item visuals ---------------- */
const ITEM_VISUALS = {
  latte: { name: "Latte", emoji: "☕", icon: Coffee },
  flatwhite: { name: "Flat White", emoji: "☕", icon: Coffee },
  beer: { name: "Beer", emoji: "🍺", icon: Beer },
  craft: { name: "Craft Beer", emoji: "🍺", icon: Beer },
};

/* ---------------- Simulated MENUS (default) ---------------- */
const DEFAULT_MENUS = {
  cafe: [
    { id: "latte", name: "Latte", priceCents: 550 },
    { id: "flatwhite", name: "Flat White", priceCents: 550 },
  ],
  bar: [
    { id: "beer", name: "Beer (Schooner)", priceCents: 900 },
    { id: "craft", name: "Craft Pint", priceCents: 1200 },
  ],
};

function loadMerchantMenu(venue) {
  if (!venue) return [];
  try {
    const raw = localStorage.getItem(`merchant:menu:${venue.id}`);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (
        Array.isArray(parsed) &&
        parsed.every((m) => m && typeof m.id === "string")
      ) {
        return parsed;
      }
    }
  } catch {}
  return venue.type === "bar" ? DEFAULT_MENUS.bar : DEFAULT_MENUS.cafe;
}

/* ---------------- Demo “directory” of Shout users ---------------- */
const DEMO_USERS = [
  {
    id: "u-amy",
    name: "Amy",
    email: "amy@example.com",
    phone: "+61400000001",
  },
  {
    id: "u-troy",
    name: "Troy",
    email: "troy@example.com",
    phone: "+61400000002",
  },
];

function findUserByContact(query) {
  const q = (query || "").trim().toLowerCase();
  if (!q) return null;
  return (
    DEMO_USERS.find(
      (u) =>
        u.email.toLowerCase() === q || u.phone.toLowerCase() === q
    ) || null
  );
}

/* ---------------- XP / Level etc. ---------------- */
const LEVELS = [
  { name: "Mate", threshold: 0 },
  { name: "Top Mate", threshold: 50 },
  { name: "Legend", threshold: 150 },
  { name: "MVP", threshold: 300 },
  { name: "Icon", threshold: 600 },
];

function getLevel(xp) {
  let current = LEVELS[0],
    next = null;
  for (let i = 0; i < LEVELS.length; i++) {
    const l = LEVELS[i],
      n = LEVELS[i + 1] || null;
    if (xp >= l.threshold) {
      current = l;
      next = n;
    }
  }
  return { current, next };
}

function getProgress(xp) {
  const { current, next } = getLevel(xp);
  if (!next)
    return {
      percent: 100,
      current,
      next,
      inLevelXp: xp - current.threshold,
      toNext: 0,
    };
  const span = next.threshold - current.threshold;
  const inLevelXp = xp - current.threshold;
  return {
    percent: Math.round((inLevelXp / span) * 100),
    current,
    next,
    inLevelXp,
    toNext: next.threshold - xp,
  };
}

const ProgressBar = ({ value }) => (
  <div className="w-full h-3 bg-purple-100 rounded-full overflow-hidden">
    <div className="h-full bg-purple-600" style={{ width: `${value}%` }} />
  </div>
);

/* ---------------- Persistence ---------------- */
const STORE_KEY = "shoutapp:v1";
const PROFILE_KEY = "shout:profile";

function loadState() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}
function saveState(partial) {
  try {
    const cur = loadState() || {};
    localStorage.setItem(
      STORE_KEY,
      JSON.stringify({ ...cur, ...partial })
    );
  } catch {}
}

/* ---------------- Favourites (your personal combos) ---------------- */
const FAVOURITES_KEY = "shout:favourites";

function loadFavourites() {
  try {
    const raw = localStorage.getItem(FAVOURITES_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveFavourites(list) {
  try {
    localStorage.setItem(FAVOURITES_KEY, JSON.stringify(list));
  } catch {}
}


/* ---------------- Suburb lookup & map link ---------------- */
const LOCAL_SUBURB_LOOKUP = {
  "brisbane city": { lat: -27.4698, lon: 153.0251 },
  "new farm": { lat: -27.4677, lon: 153.0486 },
  "fortitude valley": { lat: -27.455, lon: 153.0348 },
  "west end": { lat: -27.4822, lon: 153.0129 },
  "south brisbane": { lat: -27.4811, lon: 153.018 },
  "spring hill": { lat: -27.4585, lon: 153.0247 },
  milton: { lat: -27.4704, lon: 152.9938 },
  newstead: { lat: -27.4442, lon: 153.0465 },
};

function mapLink(lat, lon, label) {
  const q = encodeURIComponent(label || `${lat},${lon}`);
  return `https://www.google.com/maps?q=${q}&ll=${lat},${lon}&z=17`;
}

/* ---------------- Share helpers ---------------- */
function makeId(len = 8) {
  const chars =
    "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let out = "";
  for (let i = 0; i < len; i++)
    out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

/* Build link, include venue + menu item details; keep item id for Claim visuals */
function buildClaimLink({ recipient, menuItem, venue, requireSignup }) {
  const id = makeId(10);
  const base = window.location.origin;
  const path = `/#/claim`;

  const visuals = ITEM_VISUALS[menuItem?.id] || ITEM_VISUALS.latte;

  const params = new URLSearchParams({
    to: recipient?.name || "",
    item: menuItem?.id || "",
    id,
    venue: venue?.id || "",
    vname: venue?.name || "",
    vtype: venue?.type || "",
    vlat: venue?.lat?.toString() || "",
    vlon: venue?.lon?.toString() || "",
    vaddr: venue?.address || "",
    remail: recipient?.email || "",
    rphone: recipient?.phone || "",
    mname: visuals.name || "",
    mprice: (menuItem?.priceCents ?? 0).toString(),
    signup: requireSignup ? "1" : "0",
  });

  return `${base}${path}?${params.toString()}`;
}

async function shareOrCopy({ title, text, url, onCopied }) {
  try {
    if (navigator.share) {
      await navigator.share({ title, text, url });
      onCopied?.();
      return true;
    }
    await navigator.clipboard.writeText(url);
    onCopied?.();
    return true;
  } catch {
    try {
      await navigator.clipboard.writeText(url);
      onCopied?.();
      return true;
    } catch {
      alert(`Here’s your link:\n\n${url}`);
      return false;
    }
  }
}

const pageVariants = {
  initial: { opacity: 0, y: 16 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -16 },
};

export default function App() {
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);

    // your favourites: venue + item combos
  const [favourites, setFavourites] = useState(loadFavourites());

    useEffect(() => {
    saveFavourites(favourites);
  }, [favourites]);

  function addCurrentToFavourites() {
    if (!selectedVenue || !menuItem) return;

    const already = favourites.some(
      (f) =>
        f.venueId === selectedVenue.id &&
        f.itemId === menuItem.id
    );
    if (already) return; // don’t duplicate

    const fav = {
      id: `fav-${Date.now()}`,
      venueId: selectedVenue.id,
      venueName: selectedVenue.name,
      venueType: selectedVenue.type,
      venueAddress: selectedVenue.address,
      venueLat: selectedVenue.lat,
      venueLon: selectedVenue.lon,
      itemId: menuItem.id,
      itemName: menuItem.name,
      priceCents: menuItem.priceCents ?? null,
    };

    setFavourites((prev) => [...prev, fav]);
  }


  // Auth guard
  useEffect(() => {
    try {
      const raw = localStorage.getItem(PROFILE_KEY);
      if (!raw) {
        navigate("/", { replace: true });
        return;
      }
      const p = JSON.parse(raw);
      if (!p || !p.id) {
        navigate("/", { replace: true });
        return;
      }
      setProfile(p);
    } catch {
      navigate("/", { replace: true });
    }
  }, [navigate]);

  const persisted = loadState() || {};
  const [page, setPage] = useState("home"); // 'home' | 'send' | 'confirm'
  const [xp, setXp] = useState(persisted.xp ?? 120);
  const [streak, setStreak] = useState(persisted.streak ?? 5);
  const [lastShoutDate, setLastShoutDate] = useState(
    persisted.lastShoutDate ?? null
  );
  const [shouts, setShouts] = useState(
    persisted.shouts ?? [
      { name: "Amy", item: "Latte", emoji: "☕" },
      { name: "Troy", item: "Beer", emoji: "🍺" },
    ]
  );

  // recipient state
  const [recipientQuery, setRecipientQuery] = useState("");
  const [recipient, setRecipient] = useState(null); // {id,name,email,phone}

  // selection state
  const [selectedVenue, setSelectedVenue] = useState(null);
  const [menu, setMenu] = useState([]); // venue menu
  const [menuItem, setMenuItem] = useState(null);

  // note
  const [note, setNote] = useState("");

  // venue search state
  const [suburbQuery, setSuburbQuery] = useState("");
  const [radiusKm, setRadiusKm] = useState(15);
  const [loc, setLoc] = useState(null);
  const [nearest, setNearest] = useState([]);
  const [locErr, setLocErr] = useState("");
  const [searching, setSearching] = useState(false);

  // name search + filter
  const [venueNameQuery, setVenueNameQuery] = useState("");
  const [venueFilter, setVenueFilter] = useState("");
  const [findingByName, setFindingByName] = useState(false);

  // confirm state
  const [lastClaimLink, setLastClaimLink] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    saveState({ xp, shouts, streak, lastShoutDate });
  }, [xp, shouts, streak, lastShoutDate]);

    useEffect(() => { saveState({ xp, shouts, streak, lastShoutDate }); }, [xp, shouts, streak, lastShoutDate]);
  useEffect(() => { saveFavourites(favourites); }, [favourites]);


  const canSend = useMemo(
    () => recipient && selectedVenue && menuItem,
    [recipient, selectedVenue, menuItem]
  );

  const resetForm = () => {
    setRecipientQuery("");
    setRecipient(null);
    setSelectedVenue(null);
    setMenu([]);
    setMenuItem(null);
    setNote("");
    setLoc(null);
    setNearest([]);
    setSuburbQuery("");
    setLocErr("");
    setCopied(false);
    setLastClaimLink("");
    setRadiusKm(15);
    setVenueNameQuery("");
    setVenueFilter("");
  };

  /* --- Local fallback (demo list) if live fetch fails ---------------- */
  function filterByItemAndRadius(center) {
    return VENUES.map((v) => ({
      ...v,
      km: kmBetween(center.lat, center.lon, v.lat, v.lon),
    }))
      .filter((v) => v.km <= radiusKm)
      .sort((a, b) => a.km - b.km);
  }

  /* Suburb search */
  async function handleSuburbSearch() {
    const q = suburbQuery.trim();
    if (!q) return;
    setLocErr("");
    setSearching(true);
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&countrycodes=au&q=${encodeURIComponent(
        q
      )}`;
      const res = await fetch(url, { headers: { Accept: "application/json" } });
      const data = await res.json();
      let center = null;
      if (Array.isArray(data) && data.length > 0) {
        const top = data[0];
        center = { lat: parseFloat(top.lat), lon: parseFloat(top.lon) };
      } else {
        const key = q.toLowerCase();
        if (LOCAL_SUBURB_LOOKUP[key]) center = LOCAL_SUBURB_LOOKUP[key];
      }
      if (!center) {
        setLoc(null);
        setNearest([]);
        setLocErr("Couldn’t find that suburb.");
        return;
      }
      setLoc(center);
      fetchNearbyRealVenues(center, null, radiusKm)
        .then((live) =>
          setNearest(live.length ? live : filterByItemAndRadius(center))
        )
        .catch(() => setNearest(filterByItemAndRadius(center)));
    } catch {
      const key = suburbQuery.trim().toLowerCase();
      if (LOCAL_SUBURB_LOOKUP[key]) {
        const center = LOCAL_SUBURB_LOOKUP[key];
        setLoc(center);
        fetchNearbyRealVenues(center, null, radiusKm)
          .then((live) =>
            setNearest(live.length ? live : filterByItemAndRadius(center))
          )
          .catch(() => setNearest(filterByItemAndRadius(center)));
      } else {
        setLocErr("Search failed. Try a different suburb.");
      }
    } finally {
      setSearching(false);
    }
  }

  /* Use my location */
  function requestLocation() {
    setLocErr("");
    if (!("geolocation" in navigator)) {
      setLocErr("Geolocation not supported.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const center = {
          lat: pos.coords.latitude,
          lon: pos.coords.longitude,
        };
        setLoc(center);
        fetchNearbyRealVenues(center, null, radiusKm)
          .then((live) =>
            setNearest(live.length ? live : filterByItemAndRadius(center))
          )
          .catch(() => setNearest(filterByItemAndRadius(center)));
      },
      (err) => setLocErr(err.message || "Could not get location."),
      { enableHighAccuracy: true, timeout: 8000 }
    );
  }

  /* AU-wide venue name search */
  async function findVenueByName() {
    const q = venueNameQuery.trim();
    if (!q) return;
    setLocErr("");
    setFindingByName(true);
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&countrycodes=au&q=${encodeURIComponent(
        q
      )}`;
      const res = await fetch(url, { headers: { Accept: "application/json" } });
      const data = await res.json();
      if (!Array.isArray(data) || data.length === 0) {
        setLocErr("Couldn’t find that venue name.");
        return;
      }
      const top = data[0];
      const center = {
        lat: parseFloat(top.lat),
        lon: parseFloat(top.lon),
      };
      if (Number.isNaN(center.lat) || Number.isNaN(center.lon)) {
        setLocErr("Location for that name wasn’t usable.");
        return;
      }
      setLoc(center);
      const live = await fetchNearbyRealVenues(center, null, radiusKm);
      const list = live.length ? live : filterByItemAndRadius(center);
      setNearest(list);
      const lower = q.toLowerCase();
      const best = list.find((v) => v.name.toLowerCase().includes(lower));
      if (best) setSelectedVenue(best);
    } catch {
      setLocErr("Search by name failed. Try again.");
    } finally {
      setFindingByName(false);
    }
  }

  /* Keep venue list fresh when radius/center changes */
  useEffect(() => {
    if (!loc) return;
    fetchNearbyRealVenues(loc, null, radiusKm)
      .then((live) => setNearest(live.length ? live : filterByItemAndRadius(loc)))
      .catch(() => setNearest(filterByItemAndRadius(loc)));
  }, [radiusKm, loc]);

  /* When a venue is selected, load its menu */
  useEffect(() => {
    if (!selectedVenue) {
      setMenu([]);
      setMenuItem(null);
      return;
    }
    const m = loadMerchantMenu(selectedVenue);
    setMenu(m);
    setMenuItem(null);
  }, [selectedVenue]);

  function handleSend() {
    if (!canSend) return;

    // For feed display
    const label = menuItem?.name || "Shout";
    const visuals = ITEM_VISUALS[menuItem?.id] || ITEM_VISUALS.latte;
    const emoji = visuals.emoji || "🎁";
    const recipientLabel =
      recipient?.name || recipient?.email || recipient?.phone || "Your mate";

    // Feed + XP + streak
    setShouts((prev) =>
      [
        { name: recipientLabel, item: label, emoji },
        ...prev,
      ].slice(0, 5)
    );

    setXp((p) => p + 10);
    const today = new Date().toDateString();
    if (lastShoutDate !== today) {
      setStreak((s) => s + 1);
      setLastShoutDate(today);
    }

    // Require signup if we only have a raw email/phone (no id)
    const requireSignup = !recipient?.id;

    const link = buildClaimLink({
      recipient,
      menuItem,
      venue: selectedVenue,
      requireSignup,
    });

    setLastClaimLink(link);
    setPage("confirm");

    // Auto-open share popup / copy link
    shareOrCopy({
      title: "You’ve been shouted! 🎉",
      text: `I shouted you a ${menuItem?.name} at ${selectedVenue?.name}.`,
      url: link,
      onCopied: () => setCopied(true),
    });
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-100 to-purple-200 flex flex-col items-center p-6">
      {/* Top bar: welcome + settings + sign out */}
      <div className="w-full max-w-xl flex items-center justify-between mb-4">
        <div className="min-w-0">
          <p className="text-xs text-gray-600">
            Welcome{profile?.name ? "," : ""}
          </p>
          {profile?.name && (
            <p className="text-sm font-semibold text-purple-700 truncate">
              {profile.name}
            </p>
          )}
        </div>
        <div className="flex items-center gap-3 text-sm">
          <Link to="/settings" className="text-purple-700 underline">
            Settings
          </Link>
          <button
            onClick={() => {
              localStorage.removeItem(PROFILE_KEY);
              window.location.hash = "#/"; // back to Auth
            }}
            className="text-purple-700 underline"
          >
            Sign out
          </button>
        </div>
      </div>

      <motion.h1
        className="text-4xl font-bold mb-6 text-purple-700"
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.5 }}
      >
        🎉 Shout — Share the Good Vibes
      </motion.h1>

      <AnimatePresence mode="wait">
        {page === "home" && (
          <motion.div
            key="home"
            variants={pageVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="w-full max-w-xl"
          >
            {/* Level / XP / Streak */}
            <div className="flex flex-col sm:flex-row gap-4 mb-8">
              <Card className="sm:w-72 w-full">
                <CardHeader>Level</CardHeader>
                <CardContent>
                  {(() => {
                    const p = getProgress(xp);
                    return (
                      <div className="space-y-2">
                        <div className="flex items-baseline justify-between">
                          <div className="text-xl font-bold text-purple-700">
                            {p.current.name}
                          </div>
                          <div className="text-sm text-gray-500">
                            {p.next ? `Next: ${p.next.name}` : "Max level"}
                          </div>
                        </div>
                        <ProgressBar value={p.percent} />
                        <div className="text-xs text-gray-500">
                          {p.next
                            ? `${p.inLevelXp} / ${
                                p.next.threshold - p.current.threshold
                              } XP in level • ${p.toNext} XP to next`
                            : `${p.inLevelXp} XP into ${p.current.name}`}
                        </div>
                      </div>
                    );
                  })()}
                </CardContent>
              </Card>

              <Card className="sm:w-40 w-full text-center">
                <CardHeader>Total XP</CardHeader>
                <CardContent className="text-2xl text-purple-600">
                  {xp}
                </CardContent>
              </Card>

              <Card className="sm:w-40 w-full text-center">
                <CardHeader>Streak</CardHeader>
                <CardContent className="text-2xl text-orange-500">
                  🔥 {streak} days
                </CardContent>
              </Card>
            </div>

            <motion.div
              className="grid grid-cols-2 gap-4 mb-8"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
            >
              <Button
                className="bg-purple-600 hover:bg-purple-700 text-white flex flex-col items-center"
                onClick={() => setPage("send")}
              >
                <Gift className="mb-1" /> Shout a Mate
              </Button>
              <Button className="bg-orange-500 hover:bg-orange-600 text-white flex flex-col items-center">
                <Trophy className="mb-1" /> Weekly Challenge
              </Button>
            </motion.div>

            <h2 className="text-2xl font-semibold text-purple-700 mb-4">
              Recent Shouts
            </h2>
            <div className="w-full max-w-xl space-y-3">
              {shouts.map((s, i) => (
                <motion.div
                  key={i}
                  className="bg-white/90 shadow-md p-4 rounded-2xl flex justify-between items-center"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.05 * i }}
                >
                  <div className="flex items-center gap-3">
                    <span className="text-3xl">{s.emoji}</span>
                    <div>
                      <p className="font-semibold text-gray-800">
                        You shouted {s.name}
                      </p>
                      <p className="text-gray-500 text-sm">{s.item}</p>
                    </div>
                  </div>
                  <Smile className="text-yellow-500" />
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}

        {page === "send" && (
          <motion.div
            key="send"
            variants={pageVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="w-full max-w-xl"
          >
            <div className="flex items-center gap-3 mb-4">
              <Button
                className="bg-white/70 hover:bg-white text-purple-700 flex items-center gap-2"
                onClick={() => {
                  resetForm();
                  setPage("home");
                }}
              >
                <ArrowLeft size={18} /> Back
              </Button>
              <h2 className="text-2xl font-semibold text-purple-700">
                Send a Shout
              </h2>
            </div>

            {/* 0. Recipient lookup */}
            <Card className="mb-4">
              <CardHeader>0. Find recipient (email or phone)</CardHeader>
              <div className="flex gap-2">
                <input
                  value={recipientQuery}
                  onChange={(e) => setRecipientQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      const u = findUserByContact(recipientQuery);
                      setRecipient(
                        u || {
                          name: "",
                          email: /@/.test(recipientQuery)
                            ? recipientQuery
                            : "",
                          phone: /\d/.test(recipientQuery)
                            ? recipientQuery
                            : "",
                        }
                      );
                    }
                  }}
                  placeholder="e.g. amy@example.com or +61400..."
                  className="flex-1 rounded-xl border border-purple-200 p-3 bg-white/80"
                />
                <Button
                  className="bg-purple-600 hover:bg-purple-700 text-white flex items-center gap-2"
                  onClick={() => {
                    const u = findUserByContact(recipientQuery);
                    setRecipient(
                      u || {
                        name: "",
                        email: /@/.test(recipientQuery)
                          ? recipientQuery
                          : "",
                        phone: /\d/.test(recipientQuery)
                          ? recipientQuery
                          : "",
                      }
                    );
                  }}
                >
                  <UserSearch size={18} /> Search
                </Button>
              </div>

              {recipient ? (
                <div className="mt-3 text-sm">
                  {recipient.id ? (
                    <div className="flex items-center gap-2 text-green-700">
                      <span className="font-semibold">{recipient.name}</span>{" "}
                      has a Shout profile.
                      {recipient.email && (
                        <span> ({recipient.email})</span>
                      )}
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 text-amber-700">
                      <UserPlus size={16} />
                      No account found. We’ll ask them to sign up when they
                      claim.
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-xs text-gray-500 mt-2">
                  We’ll use this contact to send the claim link.
                </p>
              )}
            </Card>

                        {/* Quick pick from your favourites */}
            <Card className="mb-4">
              <CardHeader>Quick pick from your favourites</CardHeader>
              {favourites.length === 0 ? (
                <p className="text-sm text-gray-500">
                  Save a venue + item combo and it will show up here.
                </p>
              ) : (
                <div className="space-y-2">
                  {favourites.map((fav) => (
                    <button
                      key={fav.id}
                      type="button"
                      onClick={() => {
                        // restore venue
                        const v = {
                          id: fav.venueId,
                          name: fav.venueName,
                          type: fav.venueType,
                          address: fav.venueAddress,
                          lat: fav.venueLat,
                          lon: fav.venueLon,
                        };
                        setSelectedVenue(v);

                        // restore a minimal menu with this item selected
                        const mi = {
                          id: fav.itemId,
                          name: fav.itemName,
                          priceCents: fav.priceCents,
                        };
                        setMenu([mi]);
                        setMenuItem(mi);
                      }}
                      className="w-full text-left rounded-xl border border-purple-200 bg-white hover:bg-purple-50 p-3 flex justify-between items-center transition"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-gray-800 truncate">
                          {fav.itemName} @ {fav.venueName}
                        </p>
                        <p className="text-xs text-gray-500 truncate">
                          {fav.venueAddress}
                        </p>
                      </div>
                      <span className="text-xs text-purple-600 font-medium">
                        Favourite
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </Card>

            {/* 1. Venue selection */}
            <Card className="mb-4">
              <CardHeader>1. Choose a venue (required)</CardHeader>
              <p className="text-xs text-gray-500 mb-3">
                The recipient must redeem at the selected venue.
              </p>

              {/* Search controls */}
              <div className="flex flex-col gap-3 mb-3">
                {/* A) suburb + radius + geolocation */}
                <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-end">
                  <div className="flex-1">
                    <label className="block text-xs text-gray-500 mb-1">
                      Search by suburb (Australia)
                    </label>
                    <input
                      value={suburbQuery}
                      onChange={(e) => setSuburbQuery(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") handleSuburbSearch();
                      }}
                      placeholder="e.g. New Farm"
                      className="w-full rounded-xl border border-purple-200 p-3 bg-white/80"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">
                      Radius
                    </label>
                    <select
                      value={radiusKm}
                      onChange={(e) =>
                        setRadiusKm(Number(e.target.value))
                      }
                      className="rounded-xl border border-purple-200 p-3 bg-white/80"
                    >
                      <option value={5}>5 km</option>
                      <option value={10}>10 km</option>
                      <option value={15}>15 km</option>
                      <option value={25}>25 km</option>
                    </select>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      onClick={handleSuburbSearch}
                      disabled={searching || !suburbQuery.trim()}
                      className={`flex items-center gap-2 ${
                        searching
                          ? "bg-gray-300 text-gray-600"
                          : "bg-purple-600 hover:bg-purple-700 text-white"
                      }`}
                    >
                      <Search size={18} />{" "}
                      {searching ? "Searching..." : "Search"}
                    </Button>
                    <Button
                      onClick={requestLocation}
                      className="bg-orange-500 hover:bg-orange-600 text-white flex items-center gap-2"
                    >
                      <MapPin size={18} /> Use my location
                    </Button>
                  </div>
                </div>

                {/* B) venue name search */}
                <div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-end">
                  <div className="flex-1">
                    <label className="block text-xs text-gray-500 mb-1">
                      Find venue by name (AU wide)
                    </label>
                    <input
                      value={venueNameQuery}
                      onChange={(e) =>
                        setVenueNameQuery(e.target.value)
                      }
                      onKeyDown={(e) => {
                        if (e.key === "Enter") findVenueByName();
                      }}
                      placeholder="e.g. Oxley Tavern"
                      className="w-full rounded-xl border border-purple-200 p-3 bg-white/80"
                    />
                  </div>
                  <Button
                    onClick={findVenueByName}
                    disabled={findingByName || !venueNameQuery.trim()}
                    className={`h-[44px] ${
                      findingByName
                        ? "bg-gray-300 text-gray-600"
                        : "bg-purple-600 hover:bg-purple-700 text-white"
                    } rounded-2xl px-4 py-3 font-medium shadow`}
                  >
                    {findingByName ? "Finding..." : "Find"}
                  </Button>
                </div>

                {/* C) filter shown venues */}
                <div>
                  <label className="block text-xs text-gray-500 mb-1">
                    Filter shown venues (by name)
                  </label>
                  <input
                    value={venueFilter}
                    onChange={(e) => setVenueFilter(e.target.value)}
                    placeholder="Type to filter the list below"
                    className="w-full rounded-xl border border-purple-200 p-3 bg-white/80"
                  />
                </div>
              </div>

              {locErr && (
                <p className="text-sm text-red-600 mb-2">{locErr}</p>
              )}
              {loc && (
                <p className="text-xs text-gray-500 mb-2">
                  Search center: {loc.lat.toFixed(4)},{" "}
                  {loc.lon.toFixed(4)} • Radius: {radiusKm} km
                </p>
              )}

              {/* Venue results */}
              <div className="space-y-2">
                {nearest.length === 0 ? (
                  <p className="text-gray-600">
                    No venues yet — search a suburb or use your location.
                  </p>
                ) : (
                  nearest
                    .filter((v) =>
                      v.name
                        .toLowerCase()
                        .includes(venueFilter.trim().toLowerCase())
                    )
                    .map((v) => {
                      const isSelected =
                        selectedVenue?.id === v.id;
                      const listCollapsed = !!selectedVenue;
                      return (
                        <button
                          key={v.id}
                          onClick={() =>
                            setSelectedVenue(
                              isSelected ? null : v
                            )
                          }
                          className={[
                            "w-full text-left rounded-xl border transition flex justify-between items-center",
                            "duration-200 ease-out",
                            isSelected
                              ? "p-3 bg-purple-600 text-white border-purple-700 shadow"
                              : "bg-white border-purple-200 text-purple-700",
                            !isSelected && listCollapsed
                              ? "max-h-10 overflow-hidden opacity-40 pointer-events-none scale-[0.99] p-2"
                              : "p-3 hover:bg-purple-50",
                          ].join(" ")}
                          aria-pressed={isSelected}
                        >
                          <div className="min-w-0">
                            <p className="font-semibold truncate">
                              {v.name}{" "}
                              <span className="text-xs uppercase opacity-70 ml-1">
                                {v.type}
                              </span>
                            </p>
                            {(!listCollapsed || isSelected) && (
                              <>
                                <p className="text-sm opacity-80 truncate">
                                  {v.address}
                                </p>
                                <p className="text-xs opacity-70 mt-1">
                                  {v.km.toFixed(2)} km away
                                </p>
                              </>
                            )}
                          </div>
                          <Map
                            className={
                              isSelected
                                ? "opacity-100"
                                : "opacity-70"
                            }
                          />
                        </button>
                      );
                    })
                )}
              </div>

              {selectedVenue && (
                <div className="mt-3 text-xs text-gray-600">
                  Selected venue:{" "}
                  <strong className="text-purple-700">
                    {selectedVenue.name}
                  </strong>
                  .{" "}
                  <a
                    className="underline text-purple-700"
                    href={mapLink(
                      selectedVenue.lat,
                      selectedVenue.lon,
                      selectedVenue.name
                    )}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Open in Maps
                  </a>
                </div>
              )}
            </Card>

            {/* 2. Menu selection */}
            <Card className="mb-4">
              <CardHeader>2. Pick a menu item</CardHeader>
              {!selectedVenue ? (
                <p className="text-sm text-gray-500">
                  Pick a venue first to load its menu.
                </p>
              ) : menu.length === 0 ? (
                <p className="text-sm text-gray-500">
                  No menu yet for this venue (ask the merchant to add
                  one).
                </p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {menu.map((mi) => {
                    const V =
                      ITEM_VISUALS[mi.id] || ITEM_VISUALS.latte;
                    const Icon = V.icon;
                    const selected = menuItem?.id === mi.id;
                    return (
                      <button
                        key={mi.id}
                        onClick={() =>
                          setMenuItem(selected ? null : mi)
                        }
                        className={`rounded-2xl p-3 border flex flex-col items-center gap-2 transition ${
                          selected
                            ? "bg-orange-500 text-white border-orange-600"
                            : "bg-white hover:bg-orange-50 border-orange-200 text-orange-700"
                        }`}
                      >
                        <Icon />
                        <span className="text-sm font-semibold">
                          {mi.name}
                        </span>
                        {"priceCents" in mi && (
                          <span className="text-xs opacity-80">
                            $
                            {(mi.priceCents / 100).toFixed(2)}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
                            {selectedVenue && menuItem && (
                <button
                  type="button"
                  onClick={addCurrentToFavourites}
                  className="mt-3 text-xs text-purple-700 underline"
                >
                  ⭐ Save this venue + item to my favourites
                </button>
              )}
            </Card>

            {/* 3. Note */}
            <Card className="mb-4">
              <CardHeader>3. Add a message (optional)</CardHeader>
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="e.g. You smashed your workout — coffee on me! 💪"
                className="w-full rounded-xl border border-purple-200 p-3 outline-none focus:ring-2 focus:ring-purple-300"
                rows={3}
              />
            </Card>

            {/* 4. Send */}
            <div className="flex justify-end">
              <Button
                disabled={!canSend || !recipient}
                onClick={handleSend}
                className={`flex items-center gap-2 ${
                  canSend
                    ? "bg-purple-600 hover:bg-purple-700 text-white"
                    : "bg-gray-300 text-gray-500 cursor-not-allowed"
                }`}
                aria-disabled={!canSend}
              >
                <Send size={18} />
                Send Shout
              </Button>
            </div>
          </motion.div>
        )}

        {page === "confirm" && (
          <motion.div
            key="confirm"
            variants={pageVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="w-full max-w-xl"
          >
            <Card className="text-center py-8">
              <div className="text-5xl mb-3">🎊</div>
              <h3 className="text-2xl font-bold text-purple-700 mb-2">
                Shout Sent!
              </h3>
              <p className="text-gray-700 mb-4">
                {(recipient?.name ||
                  recipient?.email ||
                  recipient?.phone ||
                  "Your mate")}{" "}
                will get your {menuItem?.name}
                {note ? " along with your message." : " — nice one!"}
              </p>

              {/* Share link UI */}
              <div className="mb-4">
                <p className="text-sm text-gray-500 mb-2">
                  Share this link so your friend can claim it:
                </p>
                <div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center">
                  <input
                    readOnly
                    value={lastClaimLink}
                    className="flex-1 rounded-xl border border-purple-200 p-3 text-sm bg-white/80"
                    onFocus={(e) => e.target.select()}
                  />
                  <Button
                    className={`flex items-center gap-2 ${
                      copied
                        ? "bg-green-600 hover:bg-green-700 text-white"
                        : "bg-purple-600 hover:bg-purple-700 text-white"
                    }`}
                    onClick={async () => {
                      setCopied(false);
                      try {
                        await navigator.clipboard.writeText(
                          lastClaimLink
                        );
                        setCopied(true);
                      } catch {
                        // ignore
                      }
                    }}
                  >
                    {copied ? <Check size={18} /> : <Share2 size={18} />}
                    {copied ? "Copied!" : "Copy link"}
                  </Button>
                </div>
              </div>

              {/* QR code for sender */}
              <div className="mb-6 flex flex-col items-center">
                <p className="text-sm text-gray-500 mb-2">
                  Or scan this QR on your phone:
                </p>
                <div className="bg-white p-4 rounded-2xl shadow">
                  <QRCode
                    value={lastClaimLink || window.location.origin}
                    size={180}
                    style={{
                      height: "auto",
                      maxWidth: "100%",
                      width: "180px",
                    }}
                  />
                </div>
                <p className="mt-2 text-xs text-gray-500 break-all text-center max-w-sm">
                  {lastClaimLink}
                </p>
              </div>

              <div className="flex gap-3 justify-center">
                <Button
                  className="bg-white hover:bg-purple-50 text-purple-700"
                  onClick={() => setPage("send")}
                >
                  Send Another
                </Button>
                <Button
                  className="bg-purple-600 hover:bg-purple-700 text-white"
                  onClick={() => {
                    setPage("home");
                    setTimeout(() => resetForm(), 0);
                  }}
                >
                  Back to Home
                </Button>
              </div>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      <footer className="mt-10 text-gray-600 text-sm text-center">
        Powered by kindness — earn points for every shout 💜
      </footer>
    </div>
  );
}