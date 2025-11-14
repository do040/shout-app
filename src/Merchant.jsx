import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Save, Plus, Trash2, ArrowLeft, Coffee, Beer, Info } from "lucide-react";

/** Canonical visuals used elsewhere (ids are important for Claim visuals) */
const ITEM_VISUALS = {
  latte:      { name: "Latte",       icon: Coffee },
  flatwhite:  { name: "Flat White",  icon: Coffee },
  beer:       { name: "Beer",         icon: Beer },
  craft:      { name: "Craft Beer",   icon: Beer },
};

// Tiny UI
const Button = ({ className = "", children, ...props }) => (
  <button className={`rounded-2xl px-4 py-3 font-medium shadow transition active:scale-[0.98] ${className}`} {...props}>
    {children}
  </button>
);
const Card = ({ className = "", children }) => (
  <div className={`rounded-2xl bg-white/90 backdrop-blur shadow p-4 ${className}`}>{children}</div>
);
const CardHeader = ({ children }) => <div className="mb-1 font-semibold">{children}</div>;

function dollarsToCents(v) {
  const n = Number(v);
  if (Number.isNaN(n)) return 0;
  return Math.round(n * 100);
}
function centsToDollars(c) {
  if (c == null) return "";
  return (Number(c) / 100).toFixed(2);
}

export default function Merchant() {
  const navigate = useNavigate();

  const [venueId, setVenueId] = useState("");          // e.g. "v1" or "osmid-12345"
  const [venueName, setVenueName] = useState("");      // purely for your own reference
  const [menu, setMenu] = useState([]);                // [{id, name, priceCents}]
  const [status, setStatus] = useState("");

  // load existing menu if venueId changes
  useEffect(() => {
    setStatus("");
    if (!venueId.trim()) { setMenu([]); return; }
    try {
      const raw = localStorage.getItem(`merchant:menu:${venueId.trim()}`);
      setMenu(raw ? JSON.parse(raw) : []);
    } catch {
      setMenu([]);
    }
  }, [venueId]);

  const unknownIds = useMemo(
    () => menu.filter(m => !ITEM_VISUALS[m.id]).map(m => m.id),
    [menu]
  );

  function addPreset(id) {
    const preset = ITEM_VISUALS[id];
    if (!preset) return;
    setMenu(prev => [...prev, { id, name: preset.name, priceCents: 0 }]);
  }

  function addCustom() {
    setMenu(prev => [...prev, { id: "", name: "", priceCents: 0 }]);
  }

  function updateRow(i, patch) {
    setMenu(prev => prev.map((row, idx) => idx === i ? { ...row, ...patch } : row));
  }

  function removeRow(i) {
    setMenu(prev => prev.filter((_, idx) => idx !== i));
  }

  function saveMenu() {
    const id = venueId.trim();
    if (!id) { setStatus("Please enter a Venue ID first."); return; }
    // Minimal validation
    const cleaned = menu
      .map(m => ({
        id: (m.id || "").trim(),
        name: (m.name || "").trim(),
        priceCents: Number.isFinite(+m.priceCents) ? Number(m.priceCents) : 0,
      }))
      .filter(m => m.id && m.name);

    try {
      localStorage.setItem(`merchant:menu:${id}`, JSON.stringify(cleaned));
      setStatus("Saved ✅");
    } catch (e) {
      setStatus("Failed to save (localStorage).");
    }
  }

  function clearMenu() {
    const id = venueId.trim();
    if (!id) return;
    if (!confirm("Delete this venue's saved menu?")) return;
    localStorage.removeItem(`merchant:menu:${id}`);
    setMenu([]);
    setStatus("Deleted 🗑️");
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-100 to-purple-200 flex flex-col items-center p-6">
      <div className="w-full max-w-3xl">
        <div className="flex items-center gap-3 mb-6">
          <Button className="bg-white/70 hover:bg-white text-purple-700 flex items-center gap-2" onClick={() => navigate("/")}>
            <ArrowLeft size={18} /> Home
          </Button>
          <h1 className="text-3xl font-bold text-purple-700">Merchant — Manage Menu</h1>
        </div>

        <Card className="mb-4">
          <CardHeader>Venue</CardHeader>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs text-gray-500 mb-1">Venue ID *</label>
              <input
                value={venueId}
                onChange={(e) => setVenueId(e.target.value)}
                placeholder='e.g. "v1" or "osmid-123456789"'
                className="w-full rounded-xl border border-purple-200 p-3 bg-white/80"
              />
              <p className="text-[11px] text-gray-500 mt-1">
                This must match the venue ID used by senders (demo IDs or live OSM IDs).
              </p>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs text-gray-500 mb-1">Venue name (optional)</label>
              <input
                value={venueName}
                onChange={(e) => setVenueName(e.target.value)}
                placeholder="e.g. Daily Grind Café"
                className="w-full rounded-xl border border-purple-200 p-3 bg-white/80"
              />
            </div>
          </div>
        </Card>

        <Card className="mb-4">
          <CardHeader>Menu Items</CardHeader>

          {/* Presets */}
          <div className="flex flex-wrap gap-2 mb-3">
            <Button className="bg-white hover:bg-purple-50 text-purple-700 flex items-center gap-2" onClick={() => addPreset("latte")}><Coffee size={16}/> Latte</Button>
            <Button className="bg-white hover:bg-purple-50 text-purple-700 flex items-center gap-2" onClick={() => addPreset("flatwhite")}><Coffee size={16}/> Flat White</Button>
            <Button className="bg-white hover:bg-purple-50 text-purple-700 flex items-center gap-2" onClick={() => addPreset("beer")}><Beer size={16}/> Beer</Button>
            <Button className="bg-white hover:bg-purple-50 text-purple-700 flex items-center gap-2" onClick={() => addPreset("craft")}><Beer size={16}/> Craft Beer</Button>
            <Button className="bg-orange-500 hover:bg-orange-600 text-white flex items-center gap-2" onClick={addCustom}><Plus size={16}/> Custom</Button>
          </div>

          {/* Editor */}
          <div className="space-y-2">
            {menu.length === 0 ? (
              <p className="text-sm text-gray-600">No items yet. Add some via the buttons above.</p>
            ) : (
              menu.map((row, i) => (
                <div key={i} className="grid grid-cols-12 gap-2 items-center">
                  <input
                    value={row.id}
                    onChange={(e) => updateRow(i, { id: e.target.value })}
                    placeholder="id (e.g. latte)"
                    className="col-span-3 rounded-xl border border-purple-200 p-2"
                  />
                  <input
                    value={row.name}
                    onChange={(e) => updateRow(i, { name: e.target.value })}
                    placeholder="Name (e.g. Latte)"
                    className="col-span-5 rounded-xl border border-purple-200 p-2"
                  />
                  <div className="col-span-3 flex items-center gap-2">
                    <span className="text-sm text-gray-500">$</span>
                    <input
                      inputMode="decimal"
                      value={centsToDollars(row.priceCents)}
                      onChange={(e) => updateRow(i, { priceCents: dollarsToCents(e.target.value) })}
                      placeholder="0.00"
                      className="w-full rounded-xl border border-purple-200 p-2"
                    />
                  </div>
                  <button className="col-span-1 rounded-xl p-2 border border-red-200 text-red-700 hover:bg-red-50" onClick={() => removeRow(i)} title="Remove">
                    <Trash2 size={16}/>
                  </button>
                </div>
              ))
            )}
          </div>

          {/* Hints / warnings */}
          {unknownIds.length > 0 && (
            <div className="mt-3 text-xs text-amber-700 flex items-start gap-2">
              <Info size={14}/>
              <span>
                Heads up: item id(s) <strong>{unknownIds.join(", ")}</strong> aren’t in the default visuals. The Claim page will still work,
                but it may default to a generic icon. To get icons/emoji, use ids:
                <code className="ml-1">latte</code>, <code>flatwhite</code>, <code>beer</code>, <code>craft</code> (or extend visuals later).
              </span>
            </div>
          )}
        </Card>

        <div className="flex gap-3">
          <Button className="bg-purple-600 hover:bg-purple-700 text-white flex items-center gap-2" onClick={saveMenu}>
            <Save size={18}/> Save menu
          </Button>
          <Button className="bg-white hover:bg-purple-50 text-purple-700" onClick={clearMenu}>
            Delete this menu
          </Button>
          <Link to="/" className="rounded-2xl px-4 py-3 bg-white hover:bg-purple-50 text-purple-700 shadow">Back to Home</Link>
        </div>

        {status && <p className="mt-3 text-sm text-gray-700">{status}</p>}
      </div>
    </div>
  );
}
