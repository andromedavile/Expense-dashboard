import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import {
  Search,
  Trash2,
  Download,
  AlertTriangle,
  Undo2,
  Moon,
  Sun,
  LogIn,
  LogOut,
  Lock,
  Eye,
  EyeOff,
  Plus,
  Pencil,
  Check,
  X,
  Settings,
  CloudRain,
  CloudSnow,
  Wind,
  Cloud,
  CloudLightning,
  MapPin,
  Sparkles,
  Repeat,
  CalendarRange,
} from "lucide-react";
import ThreeBackground from "./ThreeBackground.jsx";
import { PWAInstallButton, OfflineIndicator } from "./PWAInstallButton.jsx";

const CATEGORIES = ["Food", "Housing", "Transport", "Entertainment", "Shopping", "Other"];
const FREQUENCIES = ["One-time", "Fixed", "Daily", "Weekly", "Biweekly", "Monthly", "Quarterly", "Yearly"];

const CAT_COLORS_DARK = ["#dfc188", "#4ade80", "#60a5fa", "#c084fc", "#fb7185", "#94a3b8"];
const CAT_COLORS_LIGHT = ["#9a7437", "#15803d", "#1d4ed8", "#7c3aed", "#be123c", "#64748b"];

const CURRENCIES = [
  { code: "CAD", symbol: "C$", label: "Canadian Dollar" },
  { code: "USD", symbol: "$", label: "US Dollar" },
  { code: "EUR", symbol: "€", label: "Euro" },
  { code: "GBP", symbol: "£", label: "British Pound" },
  { code: "JPY", symbol: "¥", label: "Japanese Yen" },
  { code: "AUD", symbol: "A$", label: "Australian Dollar" },
];

const API_URL =
  typeof window !== "undefined" && window.location.hostname.endsWith(".workers.dev")
    ? "/api"
    : "https://expense-dashboard.andromedavile.workers.dev/api";

function computeSolarElevationDeg(date, lat, lon) {
  const rad = Math.PI / 180;
  const d = date.getTime() / 86400000 - 10957.5;
  const g = ((357.528 + 0.9856003 * d) % 360) * rad;
  const L = (280.46 + 0.9856474 * d) % 360;
  const lambda = (L + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * rad;
  const eps = (23.439 - 0.0000004 * d) * rad;
  const sinDec = Math.sin(eps) * Math.sin(lambda);
  const cosDec = Math.sqrt(Math.max(0, 1 - sinDec * sinDec));
  const ra = Math.atan2(Math.cos(eps) * Math.sin(lambda), Math.cos(lambda)) / rad;
  const gmst = 280.46061837 + 360.98564736629 * d;
  const ha = (gmst + lon - ra) * rad;
  const latRad = lat * rad;
  const sinAlt = Math.sin(latRad) * sinDec + Math.cos(latRad) * cosDec * Math.cos(ha);
  return Math.asin(Math.max(-1, Math.min(1, sinAlt))) / rad;
}

function readStoredCoords() {
  try {
    const raw = localStorage.getItem("user_coords");
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && Number.isFinite(parsed.lat) && Number.isFinite(parsed.lon) ? parsed : null;
  } catch {
    return null;
  }
}

function isNightAtLocation(date, coords) {
  if (coords && Number.isFinite(coords.lat) && Number.isFinite(coords.lon)) {
    return computeSolarElevationDeg(date, coords.lat, coords.lon) <= 0.5;
  }
  const h = date.getHours();
  return h >= 18 || h < 6;
}

const DEFAULT_LIVE_WEATHER = {
  code: 0,
  label: "Clear",
  tempC: null,
  windKmh: 8,
  rainIntensity: 0,
  snowIntensity: 0,
  windIntensity: 0.14,
  windDirDeg: 250,
  cloudIntensity: 0.15,
  sunIntensity: 0.45,
  fogIntensity: 0.1,
  stormIntensity: 0,
};

const WEATHER_PRESETS = {
  sun: {
    code: 0,
    label: "Sunny",
    tempC: 22,
    windKmh: 9,
    rainIntensity: 0,
    snowIntensity: 0,
    windIntensity: 0.12,
    windDirDeg: 230,
    cloudIntensity: 0.08,
    sunIntensity: 1.0,
    fogIntensity: 0.02,
    stormIntensity: 0,
  },
  rain: {
    code: 63,
    label: "Rain",
    tempC: 12,
    windKmh: 22,
    rainIntensity: 0.85,
    snowIntensity: 0,
    windIntensity: 0.5,
    windDirDeg: 250,
    cloudIntensity: 0.82,
    sunIntensity: 0.05,
    fogIntensity: 0.35,
    stormIntensity: 0.1,
  },
  snow: {
    code: 73,
    label: "Snow",
    tempC: -2,
    windKmh: 16,
    rainIntensity: 0,
    snowIntensity: 0.85,
    windIntensity: 0.35,
    windDirDeg: 310,
    cloudIntensity: 0.72,
    sunIntensity: 0.12,
    fogIntensity: 0.42,
    stormIntensity: 0,
  },
  wind: {
    code: 2,
    label: "Windy",
    tempC: 15,
    windKmh: 38,
    rainIntensity: 0,
    snowIntensity: 0,
    windIntensity: 0.9,
    windDirDeg: 265,
    cloudIntensity: 0.45,
    sunIntensity: 0.55,
    fogIntensity: 0.08,
    stormIntensity: 0,
  },
  storm: {
    code: 95,
    label: "Storm",
    tempC: 11,
    windKmh: 44,
    rainIntensity: 1.0,
    snowIntensity: 0,
    windIntensity: 1.0,
    windDirDeg: 245,
    cloudIntensity: 1.0,
    sunIntensity: 0,
    fogIntensity: 0.5,
    stormIntensity: 1.0,
  },
};

function isSnowCode(code) {
  return [71, 73, 75, 77, 85, 86].includes(code);
}

function mapWeatherState(cur) {
  if (!cur) return DEFAULT_LIVE_WEATHER;
  const code = Number(cur.weather_code ?? 0);
  const tempC = Number.isFinite(Number(cur.temperature_2m)) ? Number(cur.temperature_2m) : null;
  const windKmh = Math.max(0, Number(cur.wind_speed_10m ?? 0));
  const windDirDeg = Number.isFinite(Number(cur.wind_direction_10m)) ? Number(cur.wind_direction_10m) : 250;
  const cloudPct = Math.min(100, Math.max(0, Number(cur.cloud_cover ?? 15))) / 100;
  const rainMm = Math.max(0, Number(cur.rain ?? cur.precipitation ?? 0));
  const snowCm = Math.max(0, Number(cur.snowfall ?? 0));
  const isDay = Number(cur.is_day ?? 1) === 1;

  let rainIntensity = 0;
  let snowIntensity = 0;
  let stormIntensity = 0;
  let fogIntensity = 0.06;
  let label = "Clear";

  const windIntensity = Math.min(1, Math.max(0.08, (windKmh - 4) / 38));

  if (code >= 95) {
    stormIntensity = 1.0;
    rainIntensity = 1.0;
    fogIntensity = 0.45;
    label = "Thunderstorm";
  } else if (isSnowCode(code) || snowCm > 0.05) {
    snowIntensity = snowCm > 0.8 || code === 75 || code === 86 ? 0.95 : code === 71 || code === 85 ? 0.5 : 0.72;
    fogIntensity = 0.36;
    label = snowIntensity > 0.8 ? "Heavy Snow" : "Snow";
  } else if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(code) || rainMm > 0.08) {
    rainIntensity = code === 65 || code === 82 || rainMm > 3.5 ? 1.0 : [51, 53, 61, 80].includes(code) ? 0.55 : 0.82;
    fogIntensity = 0.28 + rainIntensity * 0.14;
    label = code <= 57 ? "Drizzle" : rainIntensity > 0.85 ? "Heavy Rain" : "Rain";
  } else if (code === 45 || code === 48) {
    fogIntensity = 0.75;
    label = "Foggy";
  } else if (windKmh >= 28) {
    label = "Windy";
  } else if (code === 3 || cloudPct > 0.75) {
    fogIntensity = 0.16;
    label = "Overcast";
  } else if (code === 2 || cloudPct > 0.35) {
    label = "Partly Cloudy";
  } else {
    label = isDay ? "Sunny" : "Clear Night";
  }

  const clearFactor = Math.max(0, 1 - cloudPct * 0.85 - rainIntensity * 0.7 - snowIntensity * 0.6);
  const sunIntensity = isDay ? clearFactor : 0;

  return {
    code,
    label,
    tempC,
    windKmh,
    rainIntensity,
    snowIntensity,
    windIntensity,
    windDirDeg,
    cloudIntensity: cloudPct,
    sunIntensity,
    fogIntensity,
    stormIntensity,
  };
}

function describeSwanWeatherEffect(w) {
  if (!w) return "Swans glide calmly across mirror-still water.";
  if (w.stormIntensity > 0.4) return "Swans huddle in sheltered water, tucking wings low against gusts and heavy rain.";
  if (w.rainIntensity > 0.2) return "Swans drift in closer pairs, preening raindrops while gentle ripples widen.";
  if (w.snowIntensity > 0.2) return "Swans tuck their necks lower and glide unhurriedly through drifting snow.";
  if (w.windIntensity > 0.55) return "Swans angle steadily into the wind, riding crisp lake chop and silver crests.";
  if (w.sunIntensity > 0.55) return "Swans fan out smoothly across sunbeams, basking in warm golden reflections.";
  return "Swans cruise smoothly across quiet silver water.";
}

function WeatherIcon({ weather, dark, size = 14 }) {
  if (!weather) return dark ? <Moon size={size} /> : <Sun size={size} />;
  if (weather.stormIntensity > 0.4) return <CloudLightning size={size} />;
  if (weather.snowIntensity > 0.2) return <CloudSnow size={size} />;
  if (weather.rainIntensity > 0.2) return <CloudRain size={size} />;
  if (weather.windIntensity > 0.55) return <Wind size={size} />;
  if (weather.cloudIntensity > 0.55) return <Cloud size={size} />;
  return dark && weather.sunIntensity < 0.2 ? <Moon size={size} /> : <Sun size={size} />;
}

function formatLocalDateStr(d) {
  const yr = d.getFullYear();
  const mo = String(d.getMonth() + 1).padStart(2, "0");
  const dy = String(d.getDate()).padStart(2, "0");
  return `${yr}-${mo}-${dy}`;
}

const SHORT_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function parseExpenseDate(dateStr) {
  const raw = String(dateStr || "").trim();
  if (!raw) return { start: "", end: "" };
  const idx = raw.indexOf("..");
  if (idx === -1) return { start: raw, end: "" };
  const a = raw.slice(0, idx).trim();
  const b = raw.slice(idx + 2).trim();
  if (!a) return { start: b, end: "" };
  if (!b || b === a) return { start: a, end: "" };
  return a <= b ? { start: a, end: b } : { start: b, end: a };
}

function encodeExpenseDate(start, end) {
  const a = String(start || "").trim();
  const b = String(end || "").trim();
  if (!a) return b;
  if (!b || b === a) return a;
  return a <= b ? `${a}..${b}` : `${b}..${a}`;
}

function formatShortDatePart(dateStr, includeYear = false) {
  const parts = String(dateStr || "").split("-");
  if (parts.length !== 3) return dateStr;
  const yr = parts[0];
  const moIdx = Number(parts[1]) - 1;
  const day = Number(parts[2]);
  if (!Number.isFinite(moIdx) || moIdx < 0 || moIdx > 11 || !Number.isFinite(day)) return dateStr;
  return includeYear ? `${day} ${SHORT_MONTHS[moIdx]} ${yr}` : `${day} ${SHORT_MONTHS[moIdx]}`;
}

function formatExpenseDateRange(dateStr) {
  const { start, end } = parseExpenseDate(dateStr);
  if (!start) return "";
  if (!end) return formatShortDatePart(start, true);
  const sameYear = start.slice(0, 4) === end.slice(0, 4);
  if (sameYear) {
    return `${formatShortDatePart(start, false)} – ${formatShortDatePart(end, true)}`;
  }
  return `${formatShortDatePart(start, true)} – ${formatShortDatePart(end, true)}`;
}

function expenseMatchesMonth(dateStr, ym) {
  const { start, end } = parseExpenseDate(dateStr);
  if (!start || start.length < 7) return false;
  const startYm = start.slice(0, 7);
  const endYm = end && end.length >= 7 ? end.slice(0, 7) : startYm;
  return startYm <= ym && ym <= endYm;
}

function getExpenseMonths(dateStr) {
  const { start, end } = parseExpenseDate(dateStr);
  if (!start || start.length < 7) return [];
  const startYm = start.slice(0, 7);
  const endYm = end && end.length >= 7 ? end.slice(0, 7) : startYm;
  if (startYm === endYm) return [startYm];
  const [sy, sm] = startYm.split("-").map(Number);
  const [ey, em] = endYm.split("-").map(Number);
  if (!sy || !sm || !ey || !em) return [startYm, endYm];
  const months = [];
  let y = sy;
  let m = sm;
  while ((y < ey || (y === ey && m <= em)) && months.length < 120) {
    months.push(`${y}-${String(m).padStart(2, "0")}`);
    m += 1;
    if (m > 12) {
      m = 1;
      y += 1;
    }
  }
  return months;
}

const CATEGORY_HINTS = [
  {
    category: "Food",
    words: ["food", "grocer", "grocery", "groceries", "coffee", "cafe", "lunch", "dinner", "breakfast", "restaurant", "pizza", "burger", "sushi", "bakery", "supermarket", "tim hortons", "starbucks", "mcdonald", "uber eats", "doordash", "skip"],
  },
  {
    category: "Housing",
    words: ["rent", "lease", "mortgage", "condo", "apartment", "hydro", "electric", "electricity", "water", "utility", "utilities", "internet", "wifi", "fibre", "fiber", "enbridge", "rogers", "bell", "telus", "phone", "insurance", "furnish"],
  },
  {
    category: "Transport",
    words: ["transport", "transportation", "transit", "presto", "ttc", "subway", "bus", "train", "uber", "lyft", "taxi", "cab", "gas", "fuel", "petro", "shell", "esso", "parking", "flight", "airline", "toll", "car", "auto"],
  },
  {
    category: "Entertainment",
    words: ["entertain", "entertainment", "movie", "cinema", "netflix", "spotify", "disney", "hulu", "steam", "game", "gaming", "concert", "theatre", "theater", "ticket", "gym", "fitness", "club", "bar"],
  },
  {
    category: "Shopping",
    words: ["shop", "shopping", "amazon", "walmart", "costco", "target", "ikea", "clothing", "clothes", "shoes", "shirt", "jacket", "gift", "electronics", "apple", "best buy", "sephora", "pharmacy"],
  },
];

function suggestCategoryFromTitle(title) {
  const lower = String(title || "").toLowerCase().trim();
  if (!lower) return null;
  for (const group of CATEGORY_HINTS) {
    if (group.words.some((w) => lower.includes(w))) {
      return group.category;
    }
  }
  return null;
}

function formatShortMonth(ym) {
  const [y, m] = ym.split("-").map(Number);
  if (!y || !m) return ym;
  return new Date(y, m - 1, 1).toLocaleDateString("en-US", { month: "short", year: "numeric" });
}

function formatMoneyAmount(v, currencySymbol, signed) {
  const abs = Math.abs(v).toFixed(2);
  return signed && v < 0 ? `-${currencySymbol}${abs}` : `${currencySymbol}${abs}`;
}

function AnimatedAmount({ value, currencySymbol, signed = false }) {
  const spanRef = useRef(null);
  const shownRef = useRef(value);

  useEffect(() => {
    const el = spanRef.current;
    if (!el) return;
    const reduceMotion =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const from = shownRef.current;
    if (reduceMotion || from === value) {
      shownRef.current = value;
      el.textContent = formatMoneyAmount(value, currencySymbol, signed);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const duration = 500;
    const tick = (now) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      const v = from + (value - from) * eased;
      shownRef.current = v;
      el.textContent = formatMoneyAmount(v, currencySymbol, signed);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, currencySymbol, signed]);

  return <span ref={spanRef}>{formatMoneyAmount(value, currencySymbol, signed)}</span>;
}

function ChartTooltip({ active, payload, label, currencySymbol }) {
  if (!active || !payload || !payload.length) return null;
  return (
    <div
      style={{
        background: "var(--surface-elevated)",
        border: "1px solid var(--stroke-strong)",
        borderRadius: 10,
        padding: "8px 12px",
        fontSize: 12,
        boxShadow: "var(--shadow)",
      }}
    >
      {label && <div style={{ fontWeight: 700, marginBottom: 4, color: "var(--ink)" }}>{label}</div>}
      {payload.map((entry) => (
        <div
          key={entry.name}
          style={{
            display: "flex",
            justifyContent: "space-between",
            gap: 14,
            color: entry.color || "var(--ink-dim)",
            fontFamily: "var(--font-mono)",
            fontVariantNumeric: "tabular-nums",
          }}
        >
          <span>{entry.name}</span>
          <strong>
            {currencySymbol}
            {Number(entry.value || 0).toFixed(2)}
          </strong>
        </div>
      ))}
    </div>
  );
}

function readCache(userId) {
  if (!userId) return {};
  try {
    return JSON.parse(localStorage.getItem(`cf_cache_${userId}`) || "{}");
  } catch {
    return {};
  }
}

function writeCache(userId, patch) {
  if (!userId) return;
  try {
    const key = `cf_cache_${userId}`;
    const existing = JSON.parse(localStorage.getItem(key) || "{}");
    localStorage.setItem(key, JSON.stringify({ ...existing, ...patch }));
  } catch {
    // ignore storage quota errors
  }
}

function readStoredUser() {
  try {
    const saved = localStorage.getItem("cf_user");
    return saved ? JSON.parse(saved) : null;
  } catch {
    return null;
  }
}

export default function App() {
  // Clock & Auth State
  const [nowTs, setNowTs] = useState(() => Date.now());
  const todayStr = useMemo(() => formatLocalDateStr(new Date(nowTs)), [nowTs]);
  const currentMonthStr = todayStr.slice(0, 7);
  const currentDayNum = useMemo(() => new Date(nowTs).getDate(), [nowTs]);

  const [user, setUser] = useState(() => readStoredUser());
  const [authToken, setAuthToken] = useState(() => localStorage.getItem("cf_jwt") || null);
  const [dataLoading, setDataLoading] = useState(false);

  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [showAuthPassword, setShowAuthPassword] = useState(false);
  const [authMode, setAuthMode] = useState("signin");
  const [authMsg, setAuthMsg] = useState("");
  const [authBusy, setAuthBusy] = useState(false);

  // Appearance, Currency, Solar & Weather
  const [currency, setCurrency] = useState(() => localStorage.getItem("app_currency") || "CAD");
  const currencySymbol = CURRENCIES.find((c) => c.code === currency)?.symbol || "C$";
  const [showCurrencyDropdown, setShowCurrencyDropdown] = useState(false);
  const currencyDropdownRef = useRef(null);
  const [showSettingsModal, setShowSettingsModal] = useState(false);

  const [coords, setCoords] = useState(() => readStoredCoords());
  const coordsRef = useRef(coords);
  useEffect(() => {
    coordsRef.current = coords;
  }, [coords]);
  const [locationName, setLocationName] = useState(() => localStorage.getItem("user_location_name") || "");
  const [liveWeather, setLiveWeather] = useState(DEFAULT_LIVE_WEATHER);
  const [weatherMode, setWeatherMode] = useState(() => localStorage.getItem("weather_mode") || "live");

  const [themeMode, setThemeMode] = useState(() => localStorage.getItem("theme_mode") || "auto");
  const solarNight = useMemo(() => isNightAtLocation(new Date(nowTs), coords), [nowTs, coords]);
  const darkMode = themeMode === "auto" ? solarNight : themeMode === "dark";

  const activeWeather = useMemo(() => {
    if (weatherMode !== "live" && WEATHER_PRESETS[weatherMode]) {
      return WEATHER_PRESETS[weatherMode];
    }
    return liveWeather;
  }, [weatherMode, liveWeather]);

  useEffect(() => {
    localStorage.setItem("theme_mode", themeMode);
  }, [themeMode]);

  useEffect(() => {
    localStorage.setItem("weather_mode", weatherMode);
  }, [weatherMode]);

  useEffect(() => {
    localStorage.setItem("app_currency", currency);
  }, [currency]);

  // Solar recalculation every 60s
  useEffect(() => {
    const timer = setInterval(() => {
      setNowTs(Date.now());
    }, 60000);
    return () => clearInterval(timer);
  }, []);

  // Resolve location & Open-Meteo local weather
  useEffect(() => {
    let cancelled = false;
    async function loadLocationAndWeather(targetCoords) {
      let resolved = targetCoords;
      let place = localStorage.getItem("user_location_name") || "";

      if (!resolved) {
        try {
          const geoRes = await fetch("https://get.geojs.io/v1/ip/geo.json");
          if (geoRes.ok) {
            const g = await geoRes.json();
            const lat = Number(g.latitude);
            const lon = Number(g.longitude);
            if (Number.isFinite(lat) && Number.isFinite(lon)) {
              resolved = { lat, lon };
              place = g.city || g.region || g.country || "";
            }
          }
        } catch {
          // ignore offline IP geo failure
        }
      } else if (!place) {
        try {
          const revRes = await fetch(
            `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${resolved.lat}&longitude=${resolved.lon}&localityLanguage=en`
          );
          if (revRes.ok) {
            const r = await revRes.json();
            place = r.city || r.locality || r.principalSubdivision || "";
          }
        } catch {
          // ignore
        }
      }

      if (cancelled || !resolved) return;
      localStorage.setItem("user_coords", JSON.stringify(resolved));
      setCoords(resolved);
      if (place) {
        localStorage.setItem("user_location_name", place);
        setLocationName(place);
      }

      try {
        const wRes = await fetch(
          `https://api.open-meteo.com/v1/forecast?latitude=${resolved.lat}&longitude=${resolved.lon}&current=temperature_2m,weather_code,wind_speed_10m,wind_direction_10m,cloud_cover,rain,precipitation,snowfall,is_day`
        );
        if (wRes.ok) {
          const wData = await wRes.json();
          if (!cancelled && wData.current) {
            setLiveWeather(mapWeatherState(wData.current));
          }
        }
      } catch {
        // fallback to default clear weather
      }
    }

    loadLocationAndWeather(coordsRef.current);
    if (typeof navigator !== "undefined" && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          if (!cancelled) {
            loadLocationAndWeather({ lat: pos.coords.latitude, lon: pos.coords.longitude });
          }
        },
        () => {},
        { timeout: 6000, maximumAge: 600000 }
      );
    }

    const weatherPoll = setInterval(() => {
      if (coordsRef.current) loadLocationAndWeather(coordsRef.current);
    }, 600000);

    return () => {
      cancelled = true;
      clearInterval(weatherPoll);
    };
  }, []);

  const toggleTheme = () => {
    setThemeMode(darkMode ? "light" : "dark");
  };

  // Financial State (lazily seeded from local cache)
  const [expenses, setExpenses] = useState(() => {
    const c = readCache(readStoredUser()?.id);
    return Array.isArray(c.expenses) ? c.expenses : [];
  });
  const [fixedExpenses, setFixedExpenses] = useState(() => {
    const c = readCache(readStoredUser()?.id);
    return Array.isArray(c.bills) ? c.bills : [];
  });
  const [monthlyIncome, setMonthlyIncome] = useState(() => {
    const c = readCache(readStoredUser()?.id);
    return typeof c.monthlyIncome === "number" ? c.monthlyIncome : 0;
  });
  const [extraIncomes, setExtraIncomes] = useState(() => {
    const c = readCache(readStoredUser()?.id);
    if (Array.isArray(c.extraIncomes)) {
      return c.extraIncomes.map((v) => Math.max(0, Number(v) || 0));
    }
    return [typeof c.extraIncome === "number" && c.extraIncome > 0 ? c.extraIncome : 0];
  });
  const extraIncome = useMemo(
    () => extraIncomes.reduce((s, v) => s + (Number(v) || 0), 0),
    [extraIncomes]
  );
  const extraInputRefs = useRef([]);
  const pendingFocusExtraIdx = useRef(null);
  const [savingsGoal, setSavingsGoal] = useState(() => {
    const c = readCache(readStoredUser()?.id);
    return typeof c.savingsGoal === "number" ? c.savingsGoal : 0;
  });

  // Filters & Form Controls
  const [monthFilter, setMonthFilter] = useState(currentMonthStr);
  const [chartView, setChartView] = useState("daily");
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [typeFilter, setTypeFilter] = useState("All");
  const [sortBy, setSortBy] = useState("newest");

  // Unified Inline Ledger Expense Form
  const ledgerAmountInputRef = useRef(null);
  const [ledgerAmount, setLedgerAmount] = useState("");
  const [ledgerTitle, setLedgerTitle] = useState("");
  const [ledgerCategory, setLedgerCategory] = useState("Food");
  const [ledgerCatTouched, setLedgerCatTouched] = useState(false);
  const [ledgerAutoSuggested, setLedgerAutoSuggested] = useState(false);
  const [ledgerDate, setLedgerDate] = useState(todayStr);
  const [ledgerIsRange, setLedgerIsRange] = useState(false);
  const [ledgerEndDate, setLedgerEndDate] = useState("");
  const [ledgerIsFixed, setLedgerIsFixed] = useState(false);
  const [ledgerFormError, setLedgerFormError] = useState("");
  const [ledgerAddNotice, setLedgerAddNotice] = useState("");
  const ledgerNoticeTimerRef = useRef(null);
  const tempIdRef = useRef(-1);

  // Inline Edit
  const [editingId, setEditingId] = useState(null);
  const [editTitle, setEditTitle] = useState("");
  const [editAmount, setEditAmount] = useState("");
  const [editCategory, setEditCategory] = useState("Food");
  const [editDate, setEditDate] = useState("");
  const [editIsRange, setEditIsRange] = useState(false);
  const [editEndDate, setEditEndDate] = useState("");
  const [editFreq, setEditFreq] = useState("One-time");

  // Monthly Fixed Expense Form
  const [fixedTitle, setFixedTitle] = useState("");
  const [fixedAmount, setFixedAmount] = useState("");

  // Month-End Wrapped
  const [showWrappedModal, setShowWrappedModal] = useState(false);
  const [wrappedMonth, setWrappedMonth] = useState(currentMonthStr);

  // Notifications & Undo
  const [error, setError] = useState("");
  const [lastDeleted, setLastDeleted] = useState(null);
  const undoTimerRef = useRef(null);

  const hydrateCacheForUser = (userId) => {
    const c = readCache(userId);
    const nextExtras = Array.isArray(c.extraIncomes)
      ? c.extraIncomes.map((v) => Math.max(0, Number(v) || 0))
      : [typeof c.extraIncome === "number" && c.extraIncome > 0 ? c.extraIncome : 0];
    setExpenses(Array.isArray(c.expenses) ? c.expenses : []);
    setFixedExpenses(Array.isArray(c.bills) ? c.bills : []);
    setMonthlyIncome(typeof c.monthlyIncome === "number" ? c.monthlyIncome : 0);
    setExtraIncomes(nextExtras);
    setSavingsGoal(typeof c.savingsGoal === "number" ? c.savingsGoal : 0);
  };

  // Sync remote Cloudflare D1 data
  useEffect(() => {
    if (!user || !authToken || user.id === "guest") return;
    let cancelled = false;

    (async () => {
      setDataLoading(true);
      try {
        const res = await fetch(`${API_URL}/data`, {
          headers: { Authorization: `Bearer ${authToken}` },
        });
        if (res.status === 401) {
          if (!cancelled) {
            localStorage.removeItem("cf_jwt");
            localStorage.removeItem("cf_user");
            setAuthToken(null);
            setUser(null);
          }
          return;
        }
        if (!res.ok) throw new Error("Failed to sync workspace");
        const data = await res.json();
        if (cancelled) return;

        const nextExpenses = data.expenses || [];
        const nextFixed = (data.bills || []).map((b) => ({
          ...b,
          dueDate: b.dueDate || b.due_date || todayStr,
          paid: Boolean(b.paid),
        }));
        const nextIncome = Number(data.settings?.monthly_income || 0);
        const nextExtra = Math.max(0, Number(data.settings?.opening_balance || 0));
        const nextGoal = Number(data.settings?.savings_goal || 0);

        const localCache = readCache(user.id);
        const cachedArr = Array.isArray(localCache.extraIncomes)
          ? localCache.extraIncomes.map((v) => Math.max(0, Number(v) || 0))
          : null;
        const cachedSum = cachedArr ? cachedArr.reduce((s, v) => s + v, 0) : null;
        let nextExtras;
        if (cachedArr && Math.abs(cachedSum - nextExtra) < 0.001) {
          nextExtras = cachedArr;
        } else if (nextExtra > 0) {
          nextExtras = [nextExtra];
        } else {
          nextExtras = [0];
        }

        setExpenses(nextExpenses);
        setFixedExpenses(nextFixed);
        setMonthlyIncome(nextIncome);
        setExtraIncomes(nextExtras);
        setSavingsGoal(nextGoal);

        writeCache(user.id, {
          expenses: nextExpenses,
          bills: nextFixed,
          monthlyIncome: nextIncome,
          extraIncome: nextExtra,
          extraIncomes: nextExtras,
          savingsGoal: nextGoal,
        });
      } catch {
        if (!cancelled) setError("Offline or unable to reach cloud database; showing cached entries.");
      } finally {
        if (!cancelled) setDataLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [user, authToken, todayStr]);

  // Persist local cache whenever financial state updates
  useEffect(() => {
    if (!user) return;
    writeCache(user.id, { expenses, bills: fixedExpenses, monthlyIncome, extraIncome, extraIncomes, savingsGoal });
  }, [user, expenses, fixedExpenses, monthlyIncome, extraIncome, extraIncomes, savingsGoal]);

  // Focus newly added extra income box
  useEffect(() => {
    if (pendingFocusExtraIdx.current === null) return;
    const idx = pendingFocusExtraIdx.current;
    pendingFocusExtraIdx.current = null;
    extraInputRefs.current[idx]?.focus();
  }, [extraIncomes]);

  // Cleanup pending timers on unmount
  const settingsSyncTimer = useRef(null);
  useEffect(() => {
    return () => {
      clearTimeout(settingsSyncTimer.current);
      clearTimeout(undoTimerRef.current);
      clearTimeout(ledgerNoticeTimerRef.current);
    };
  }, []);

  // Keyboard shortcuts (Escape closes open modals, dropdown, or inline edit)
  useEffect(() => {
    const onKeyDown = (ev) => {
      if (ev.key !== "Escape") return;
      if (showCurrencyDropdown) {
        setShowCurrencyDropdown(false);
        return;
      }
      if (showSettingsModal) {
        setShowSettingsModal(false);
        return;
      }
      if (showWrappedModal) {
        setShowWrappedModal(false);
        return;
      }
      if (editingId !== null) {
        setEditingId(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showCurrencyDropdown, showSettingsModal, showWrappedModal, editingId]);

  // Close currency dropdown when clicking outside
  useEffect(() => {
    if (!showCurrencyDropdown) return;
    const onPointerDown = (ev) => {
      if (currencyDropdownRef.current && !currencyDropdownRef.current.contains(ev.target)) {
        setShowCurrencyDropdown(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [showCurrencyDropdown]);

  // Debounced sync of monthlyIncome & savingsGoal to D1
  const handleUnauthorized = useCallback(() => {
    localStorage.removeItem("cf_jwt");
    localStorage.removeItem("cf_user");
    setAuthToken(null);
    setUser(null);
    setAuthMsg("Session expired. Please sign in again.");
  }, []);

  const syncSettingsRemote = useCallback(
    (incomeVal, goalVal, extraVal = 0) => {
      if (!authToken || !user || user.id === "guest") return;
      clearTimeout(settingsSyncTimer.current);
      settingsSyncTimer.current = setTimeout(async () => {
        try {
          const res = await fetch(`${API_URL}/settings`, {
            method: "PUT",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${authToken}`,
            },
            body: JSON.stringify({ monthly_income: incomeVal, savings_goal: goalVal, opening_balance: extraVal }),
          });
          if (res.status === 401) handleUnauthorized();
        } catch {
          // cached locally
        }
      }, 450);
    },
    [authToken, user, handleUnauthorized]
  );

  // Auth Actions
  const signInOrUp = async (e) => {
    e.preventDefault();
    setAuthMsg("");
    setAuthBusy(true);
    const endpoint = authMode === "signin" ? `${API_URL}/login` : `${API_URL}/signup`;
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: authEmail.trim(), password: authPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthMsg(data.error || "Authentication failed.");
        return;
      }
      if (authMode === "signup") {
        setAuthMode("signin");
        setAuthMsg("Account created. Sign in with your email and password.");
      } else {
        localStorage.setItem("cf_jwt", data.token);
        localStorage.setItem("cf_user", JSON.stringify(data.user));
        hydrateCacheForUser(data.user.id);
        setAuthToken(data.token);
        setUser(data.user);
        setError("");
      }
    } catch {
      setAuthMsg("Network error connecting to server.");
    } finally {
      setAuthBusy(false);
    }
  };

  const continueAsGuest = () => {
    const guestUser = { id: "guest", email: "Local Workspace" };
    localStorage.setItem("cf_user", JSON.stringify(guestUser));
    localStorage.removeItem("cf_jwt");
    hydrateCacheForUser("guest");
    setAuthToken(null);
    setUser(guestUser);
    setError("");
  };

  const signOut = () => {
    clearTimeout(settingsSyncTimer.current);
    clearTimeout(undoTimerRef.current);
    localStorage.removeItem("cf_jwt");
    localStorage.removeItem("cf_user");
    setAuthToken(null);
    setUser(null);
    setExpenses([]);
    setFixedExpenses([]);
    setMonthlyIncome(0);
    setExtraIncomes([0]);
    setSavingsGoal(0);
    setLastDeleted(null);
    setMonthFilter(currentMonthStr);
    setCategoryFilter("All");
    setTypeFilter("All");
    setSearch("");
    setEditingId(null);
    setError("");
    setShowSettingsModal(false);
    setShowWrappedModal(false);
  };

  const focusLedgerAdd = () => {
    setError("");
    setLedgerFormError("");
    document.getElementById("ledger-section")?.scrollIntoView({ behavior: "smooth", block: "start" });
    setTimeout(() => {
      ledgerAmountInputRef.current?.focus();
    }, 220);
  };

  // CRUD: Expenses
  const doAddExpense = async (cleanTitle, num, cat, d, freq) => {
    const tempId = tempIdRef.current--;
    const newExp = { id: tempId, title: cleanTitle, amount: num, category: cat, date: d, frequency: freq || "One-time" };
    setExpenses((prev) => [newExp, ...prev]);

    if (!authToken || user?.id === "guest") return true;
    try {
      const res = await fetch(`${API_URL}/expenses`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          title: cleanTitle,
          amount: num,
          category: cat,
          date: d,
          frequency: freq || "One-time",
        }),
      });
      if (res.status === 401) {
        handleUnauthorized();
        return false;
      }
      if (res.ok) {
        const data = await res.json();
        if (data.id) {
          setExpenses((prev) => prev.map((e) => (e.id === tempId ? { ...e, id: data.id } : e)));
        }
        return true;
      }
      let serverMsg = "";
      try {
        const errData = await res.json();
        if (errData?.error) serverMsg = ` (${errData.error})`;
      } catch {
        // ignore non-JSON error bodies
      }
      setLedgerFormError(`Saved locally; cloud sync failed${serverMsg}.`);
      return false;
    } catch {
      setLedgerFormError("Saved locally; cloud sync will retry when online.");
      return false;
    }
  };

  const handleLedgerAddSubmit = (e) => {
    e.preventDefault();
    const cleanedAmt = String(ledgerAmount ?? "").trim().replace(/,/g, "");
    const num = Number(cleanedAmt);
    const cleanTitle = ledgerTitle.trim() || `${ledgerCategory} expense`;
    if (!cleanedAmt || !Number.isFinite(num) || num <= 0) {
      setLedgerFormError("Enter a positive amount to add an expense.");
      ledgerAmountInputRef.current?.focus();
      return;
    }
    const nextFreq = ledgerIsFixed ? "Fixed" : "One-time";
    const encodedDate = encodeExpenseDate(ledgerDate || todayStr, ledgerIsRange ? ledgerEndDate : "");
    const startYm = parseExpenseDate(encodedDate).start.slice(0, 7);

    setError("");
    setLedgerFormError("");

    // Keep the newly added expense visible instead of letting active filters hide it
    if (monthFilter !== "All" && startYm && !expenseMatchesMonth(encodedDate, monthFilter)) {
      setMonthFilter(startYm);
    }
    if (categoryFilter !== "All" && categoryFilter !== ledgerCategory) {
      setCategoryFilter("All");
    }
    if (typeFilter === "Fixed" && nextFreq === "One-time") {
      setTypeFilter("All");
    } else if (typeFilter === "Flexible" && nextFreq !== "One-time") {
      setTypeFilter("All");
    }
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      if (!cleanTitle.toLowerCase().includes(q) && !ledgerCategory.toLowerCase().includes(q)) {
        setSearch("");
      }
    }

    doAddExpense(cleanTitle, num, ledgerCategory, encodedDate, nextFreq);

    setLedgerAddNotice(`Added ${cleanTitle} (${currencySymbol}${num.toFixed(2)})`);
    clearTimeout(ledgerNoticeTimerRef.current);
    ledgerNoticeTimerRef.current = setTimeout(() => setLedgerAddNotice(""), 3200);

    setLedgerAmount("");
    setLedgerTitle("");
    setLedgerCatTouched(false);
    setLedgerAutoSuggested(false);
    setLedgerDate(todayStr);
    setLedgerIsRange(false);
    setLedgerEndDate("");
    setLedgerIsFixed(false);
  };

  const deleteExpense = async (id) => {
    const found = expenses.find((e) => e.id === id);
    if (!found) return;
    if (editingId === id) setEditingId(null);
    setExpenses((prev) => prev.filter((e) => e.id !== id));
    setLastDeleted(found);
    clearTimeout(undoTimerRef.current);
    undoTimerRef.current = setTimeout(() => setLastDeleted(null), 6500);

    if (!authToken || user?.id === "guest" || !Number.isInteger(id) || id <= 0) return;
    try {
      const res = await fetch(`${API_URL}/expenses/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (res.status === 401) handleUnauthorized();
    } catch {
      // already removed optimistically
    }
  };

  const undoDelete = () => {
    if (!lastDeleted) return;
    const item = lastDeleted;
    setLastDeleted(null);
    clearTimeout(undoTimerRef.current);
    doAddExpense(item.title, item.amount, item.category, item.date, item.frequency);
  };

  const startEdit = (e) => {
    const parsed = parseExpenseDate(e.date);
    setEditingId(e.id);
    setEditTitle(e.title || "");
    setEditAmount(String(e.amount ?? ""));
    setEditCategory(e.category || "Other");
    setEditDate(parsed.start || todayStr);
    setEditIsRange(Boolean(parsed.end));
    setEditEndDate(parsed.end || "");
    setEditFreq(e.frequency || "One-time");
  };

  const saveEdit = async (id) => {
    const cleanTitle = editTitle.trim();
    const num = Number(editAmount);
    if (!cleanTitle || !Number.isFinite(num) || num <= 0) {
      setError("Description and positive amount are required.");
      return;
    }
    const nextDate = encodeExpenseDate(editDate || todayStr, editIsRange ? editEndDate : "");
    setError("");
    setExpenses((prev) =>
      prev.map((row) =>
        row.id === id
          ? { ...row, title: cleanTitle, amount: num, category: editCategory, date: nextDate, frequency: editFreq }
          : row
      )
    );
    setEditingId(null);

    if (!authToken || user?.id === "guest" || !Number.isInteger(id) || id <= 0) return;
    try {
      const res = await fetch(`${API_URL}/expenses/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          title: cleanTitle,
          amount: num,
          category: editCategory,
          date: nextDate,
          frequency: editFreq,
        }),
      });
      if (res.status === 401) handleUnauthorized();
      else if (!res.ok) setError("Updated locally; cloud sync pending.");
    } catch {
      setError("Updated locally; cloud sync pending.");
    }
  };

  // Monthly Fixed Expenses

  const addFixedExpense = async (e) => {
    e.preventDefault();
    const clean = fixedTitle.trim();
    const num = Number(fixedAmount);
    if (!clean || !Number.isFinite(num) || num <= 0) return;

    const tempId = -(Date.now() * 1000 + Math.floor(Math.random() * 1000));
    const nextItem = { id: tempId, title: clean, amount: num, dueDate: todayStr, paid: false };
    setFixedExpenses((prev) => [...prev, nextItem]);
    setFixedTitle("");
    setFixedAmount("");

    if (!authToken || user?.id === "guest") return;
    try {
      const res = await fetch(`${API_URL}/bills`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ title: clean, amount: num, due_date: todayStr, paid: false }),
      });
      if (res.status === 401) {
        handleUnauthorized();
        return;
      }
      if (res.ok) {
        const data = await res.json();
        if (data.id) {
          setFixedExpenses((prev) => prev.map((b) => (b.id === tempId ? { ...b, id: data.id } : b)));
        }
      }
    } catch {
      // cached
    }
  };

  const deleteFixedExpense = async (id) => {
    setFixedExpenses((prev) => prev.filter((b) => b.id !== id));
    if (!authToken || user?.id === "guest" || !Number.isInteger(id) || id <= 0) return;
    try {
      const res = await fetch(`${API_URL}/bills/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (res.status === 401) handleUnauthorized();
    } catch {
      // cached
    }
  };

  const backupJSON = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      currency,
      monthlyIncome,
      extraIncome,
      extraIncomes,
      savingsGoal,
      fixedExpenses,
      expenses,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `money-dashboard-backup-${todayStr}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Period Calculations
  const availableMonths = useMemo(() => {
    const set = new Set([currentMonthStr]);
    expenses.forEach((e) => {
      getExpenseMonths(e.date).forEach((ym) => set.add(ym));
    });
    return Array.from(set).sort().reverse();
  }, [expenses, currentMonthStr]);

  const activeMonth = monthFilter === "All" ? currentMonthStr : monthFilter;
  const [yrNum, moNum] = activeMonth.split("-").map(Number);
  const daysInMonth = yrNum && moNum ? new Date(yrNum, moNum, 0).getDate() : 30;
  const daysPassed = activeMonth === currentMonthStr ? Math.min(currentDayNum, daysInMonth) : daysInMonth;
  const daysLeft = Math.max(0, daysInMonth - daysPassed);

  const monthExpenses = useMemo(() => {
    if (monthFilter === "All") return expenses;
    return expenses.filter((e) => expenseMatchesMonth(e.date, monthFilter));
  }, [expenses, monthFilter]);

  const activeMonthExpenses = useMemo(() => {
    return expenses.filter((e) => expenseMatchesMonth(e.date, activeMonth));
  }, [expenses, activeMonth]);

  const totalIncome = monthlyIncome + extraIncome;
  const total = useMemo(() => activeMonthExpenses.reduce((s, e) => s + Number(e.amount || 0), 0), [activeMonthExpenses]);
  const allTimeTotal = useMemo(() => expenses.reduce((s, e) => s + Number(e.amount || 0), 0), [expenses]);
  const monthTotal = useMemo(() => monthExpenses.reduce((s, e) => s + Number(e.amount || 0), 0), [monthExpenses]);
  const balance = totalIncome - total;
  const savings = Math.max(balance, 0);
  const dailyAvg = daysPassed > 0 ? total / daysPassed : total;
  const projected = Math.round(dailyAvg * daysInMonth);
  const savingsPct = savingsGoal > 0 ? Math.min(100, Math.round((savings / savingsGoal) * 100)) : 0;

  const byCategory = useMemo(() => {
    const map = {};
    monthExpenses.forEach((e) => {
      const cat = e.category || "Other";
      map[cat] = (map[cat] || 0) + Number(e.amount || 0);
    });
    return Object.entries(map)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [monthExpenses]);

  // Daily Cumulative Burn vs Pace
  const dailySeries = useMemo(() => {
    const targetMonth = activeMonth;
    const perDay = {};
    expenses
      .filter((e) => expenseMatchesMonth(e.date, targetMonth))
      .forEach((e) => {
        const { start } = parseExpenseDate(e.date);
        const day = start.startsWith(targetMonth) ? Number(start.slice(8, 10)) : 1;
        if (day >= 1 && day <= daysInMonth) {
          perDay[day] = (perDay[day] || 0) + Number(e.amount || 0);
        }
      });

    let running = 0;
    const list = [];
    const capDay = targetMonth === currentMonthStr ? daysPassed : daysInMonth;
    const dailyPace = totalIncome > 0 ? totalIncome / daysInMonth : 0;
    for (let d = 1; d <= capDay; d++) {
      running += perDay[d] || 0;
      list.push({
        label: `${targetMonth.slice(5)}/${d}`,
        Spent: Number(running.toFixed(2)),
        Pace: Number((dailyPace * d).toFixed(2)),
      });
    }
    return list;
  }, [expenses, activeMonth, daysInMonth, daysPassed, currentMonthStr, totalIncome]);

  // 6-Month Cashflow
  const sixMonthSeries = useMemo(() => {
    const [cy, cm] = currentMonthStr.split("-").map(Number);
    const rows = [];
    for (let offset = 5; offset >= 0; offset--) {
      const d = new Date(cy, cm - 1 - offset, 1);
      const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const spent = expenses
        .filter((e) => expenseMatchesMonth(e.date, ym))
        .reduce((s, e) => s + Number(e.amount || 0), 0);
      rows.push({
        label: d.toLocaleDateString("en-US", { month: "short" }),
        Spent: Number(spent.toFixed(2)),
        Income: totalIncome,
      });
    }
    return rows;
  }, [expenses, currentMonthStr, totalIncome]);

  const isFixedExpense = (e) => e.frequency && e.frequency !== "One-time";

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = monthExpenses.filter((e) => {
      if (q && !(e.title || "").toLowerCase().includes(q) && !(e.category || "").toLowerCase().includes(q)) return false;
      if (categoryFilter !== "All" && e.category !== categoryFilter) return false;
      if (typeFilter === "Fixed" && !isFixedExpense(e)) return false;
      if (typeFilter === "Flexible" && isFixedExpense(e)) return false;
      return true;
    });
    if (sortBy === "newest") {
      list = [...list].sort((a, b) => {
        const ap = parseExpenseDate(a.date);
        const bp = parseExpenseDate(b.date);
        const dateCmp = (bp.end || bp.start).localeCompare(ap.end || ap.start);
        if (dateCmp !== 0) return dateCmp;
        const aPending = a.id < 0;
        const bPending = b.id < 0;
        if (aPending !== bPending) return bPending ? 1 : -1;
        return aPending ? a.id - b.id : b.id - a.id;
      });
    }
    if (sortBy === "oldest") {
      list = [...list].sort((a, b) => {
        const ap = parseExpenseDate(a.date);
        const bp = parseExpenseDate(b.date);
        const dateCmp = ap.start.localeCompare(bp.start);
        if (dateCmp !== 0) return dateCmp;
        const aPending = a.id < 0;
        const bPending = b.id < 0;
        if (aPending !== bPending) return aPending ? 1 : -1;
        return aPending ? b.id - a.id : a.id - b.id;
      });
    }
    if (sortBy === "highest") list = [...list].sort((a, b) => b.amount - a.amount);
    if (sortBy === "lowest") list = [...list].sort((a, b) => a.amount - b.amount);
    return list;
  }, [monthExpenses, search, categoryFilter, typeFilter, sortBy]);

  const { fixedTotal, flexTotal, filteredTotal, ledgerRatio } = useMemo(() => {
    let fixedSum = 0;
    let flexSum = 0;
    filtered.forEach((e) => {
      const amt = Number(e.amount || 0);
      if (isFixedExpense(e)) fixedSum += amt;
      else flexSum += amt;
    });
    const sum = fixedSum + flexSum;
    const fixedPct = sum > 0 ? Math.round((fixedSum / sum) * 100) : 0;
    return {
      fixedTotal: fixedSum,
      flexTotal: flexSum,
      filteredTotal: sum,
      ledgerRatio: { fixedPct, flexPct: sum > 0 ? 100 - fixedPct : 0 },
    };
  }, [filtered]);

  const safePerDay = useMemo(() => {
    if (totalIncome <= 0) return 0;
    const divisor = Math.max(1, daysLeft || daysInMonth);
    return Math.max(0, balance / divisor);
  }, [totalIncome, balance, daysLeft, daysInMonth]);

  const spotlightCatName = categoryFilter !== "All" ? categoryFilter : byCategory[0]?.name || null;
  const spotlightStats = useMemo(() => {
    if (!spotlightCatName) return null;
    const rows = monthExpenses.filter((e) => (e.category || "Other") === spotlightCatName);
    const sum = rows.reduce((s, e) => s + Number(e.amount || 0), 0);
    return {
      name: spotlightCatName,
      count: rows.length,
      sum,
      avg: rows.length > 0 ? sum / rows.length : 0,
    };
  }, [spotlightCatName, monthExpenses]);

  const rawSpentPct = totalIncome > 0 ? Math.round((total / totalIncome) * 100) : 0;

  // Month-End Wrapped Calculations
  const activeWrappedMonth = wrappedMonth || activeMonth;

  const wrappedStats = useMemo(() => {
    const target = activeWrappedMonth;
    const [wy, wm] = target.split("-").map(Number);
    const prevY = wm === 1 ? wy - 1 : wy;
    const prevM = wm === 1 ? 12 : wm - 1;
    const prevYm = `${prevY}-${String(prevM).padStart(2, "0")}`;

    const currRows = expenses.filter((e) => expenseMatchesMonth(e.date, target));
    const prevRows = expenses.filter((e) => expenseMatchesMonth(e.date, prevYm));
    const currTotal = currRows.reduce((s, e) => s + Number(e.amount || 0), 0);
    const prevTotal = prevRows.reduce((s, e) => s + Number(e.amount || 0), 0);
    const deltaPct = prevTotal > 0 ? Math.round(((currTotal - prevTotal) / prevTotal) * 100) : null;

    const netSaved = totalIncome - currTotal;
    const savingsRate = totalIncome > 0 ? Math.round((netSaved / totalIncome) * 100) : null;

    const catMap = {};
    const prevCatMap = {};
    currRows.forEach((e) => {
      const c = e.category || "Other";
      catMap[c] = (catMap[c] || 0) + Number(e.amount || 0);
    });
    prevRows.forEach((e) => {
      const c = e.category || "Other";
      prevCatMap[c] = (prevCatMap[c] || 0) + Number(e.amount || 0);
    });

    const sortedCats = Object.entries(catMap).sort((a, b) => b[1] - a[1]);
    const topCat =
      sortedCats.length > 0
        ? {
            name: sortedCats[0][0],
            amount: sortedCats[0][1],
            pct: currTotal > 0 ? Math.round((sortedCats[0][1] / currTotal) * 100) : 0,
          }
        : null;

    let biggestDrop = null;
    if (prevRows.length > 0) {
      CATEGORIES.forEach((c) => {
        const saved = (prevCatMap[c] || 0) - (catMap[c] || 0);
        if (saved > 0 && (!biggestDrop || saved > biggestDrop.saved)) {
          biggestDrop = { name: c, saved };
        }
      });
    }

    const totalDays = wy && wm ? new Date(wy, wm, 0).getDate() : 30;
    const trackedDays = target === currentMonthStr ? Math.min(currentDayNum, totalDays) : totalDays;
    const dayTotals = {};
    currRows.forEach((e) => {
      const { start } = parseExpenseDate(e.date);
      if (start) dayTotals[start] = (dayTotals[start] || 0) + Number(e.amount || 0);
    });
    const spendDaysCount = Object.keys(dayTotals).length;
    const noSpendDays = Math.max(0, trackedDays - spendDaysCount);
    const peakEntry = Object.entries(dayTotals).sort((a, b) => b[1] - a[1])[0] || null;
    const peakDay = peakEntry ? { date: peakEntry[0], amount: peakEntry[1] } : null;

    const activeCatCount = Object.keys(catMap).length;

    let verdict = `You logged ${currRows.length} entries in ${formatShortMonth(target)}.`;
    if (currRows.length === 0) {
      verdict = `No expenses logged yet for ${formatShortMonth(target)}. Quick-add an entry to generate insights.`;
    } else if (totalIncome > 0 && netSaved >= 0) {
      verdict = `Strong discipline — you kept ${currencySymbol}${netSaved.toFixed(0)} (${savingsRate}%) unspent across ${currRows.length} entries.`;
    } else if (totalIncome > 0 && netSaved < 0) {
      verdict = `Spending exceeded monthly income by ${currencySymbol}${Math.abs(netSaved).toFixed(0)}. Review your ledger for next month.`;
    } else if (topCat) {
      verdict = `${topCat.name} led your ${formatShortMonth(target)} spending at ${topCat.pct}% across ${currRows.length} entries.`;
    }

    return {
      month: target,
      prevYm,
      entryCount: currRows.length,
      currTotal,
      deltaPct,
      netSaved,
      savingsRate,
      topCat,
      biggestDrop,
      noSpendDays,
      trackedDays,
      peakDay,
      activeCatCount,
      verdict,
    };
  }, [activeWrappedMonth, expenses, totalIncome, currentMonthStr, currentDayNum, currencySymbol]);

  const catColors = darkMode ? CAT_COLORS_DARK : CAT_COLORS_LIGHT;
  const fixedTotalMonthly = fixedExpenses.reduce((s, b) => s + Number(b.amount || 0), 0);
  const sortedFixedExpenses = useMemo(
    () => [...fixedExpenses].sort((a, b) => (a.title || "").localeCompare(b.title || "")),
    [fixedExpenses]
  );

  const scrollToSection = (sectionId) => {
    document.getElementById(sectionId)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const renderLedgerRow = (e) => {
    if (editingId === e.id) {
      return (
        <div key={e.id} className="ledger-row">
          <form
            className="edit-inline"
            onSubmit={(ev) => {
              ev.preventDefault();
              saveEdit(e.id);
            }}
          >
            <input value={editTitle} onChange={(ev) => setEditTitle(ev.target.value)} aria-label="Edit title" autoFocus />
            <input type="number" step="0.01" value={editAmount} onChange={(ev) => setEditAmount(ev.target.value)} aria-label="Edit amount" />
            <select value={editCategory} onChange={(ev) => setEditCategory(ev.target.value)} aria-label="Edit category">
              {CATEGORIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
            <select value={editFreq} onChange={(ev) => setEditFreq(ev.target.value)} aria-label="Edit frequency">
              {FREQUENCIES.map((f) => (
                <option key={f}>{f}</option>
              ))}
            </select>
            <div className="row-actions">
              <button type="submit" className="row-icon-btn" aria-label="Save changes">
                <Check size={14} />
              </button>
              <button type="button" className="row-icon-btn" onClick={() => setEditingId(null)} aria-label="Cancel edit">
                <X size={14} />
              </button>
            </div>
            <div className="edit-date-group">
              <input
                type="date"
                value={editDate}
                onChange={(ev) => {
                  const next = ev.target.value;
                  setEditDate(next);
                  if (editIsRange && editEndDate && next && editEndDate < next) {
                    setEditEndDate(next);
                  }
                }}
                aria-label={editIsRange ? "Edit start date" : "Edit date"}
              />
              {editIsRange && (
                <>
                  <span className="date-range-sep" aria-hidden="true">–</span>
                  <input
                    type="date"
                    value={editEndDate}
                    onChange={(ev) => setEditEndDate(ev.target.value)}
                    aria-label="Edit end date"
                  />
                </>
              )}
              <button
                type="button"
                aria-pressed={editIsRange}
                className={`ghost-btn range-toggle-btn ${editIsRange ? "active" : ""}`}
                onClick={() => {
                  setEditIsRange((prev) => {
                    const next = !prev;
                    if (next && !editEndDate) setEditEndDate(editDate || todayStr);
                    return next;
                  });
                }}
                title="Toggle date range"
              >
                <CalendarRange size={13} />
                <span>Range</span>
              </button>
            </div>
          </form>
        </div>
      );
    }

    return (
      <div key={e.id} className="ledger-row">
        <div className="ledger-main">
          <span className="ledger-title">{e.title}</span>
          <div className="ledger-meta">
            <span>{e.category}</span>
            <span aria-hidden="true">·</span>
            <span>{e.frequency || "One-time"}</span>
            <span aria-hidden="true">·</span>
            <span className="mono">{formatExpenseDateRange(e.date)}</span>
          </div>
        </div>
        <div className="ledger-right">
          <strong className="row-amount">
            {currencySymbol}
            {Number(e.amount || 0).toFixed(2)}
          </strong>
          <div className="row-actions">
            <button type="button" className="row-icon-btn" onClick={() => startEdit(e)} aria-label={`Edit ${e.title}`}>
              <Pencil size={14} />
            </button>
            <button type="button" className="row-icon-btn del" onClick={() => deleteExpense(e.id)} aria-label={`Delete ${e.title}`}>
              <Trash2 size={14} />
            </button>
          </div>
        </div>
      </div>
    );
  };

  // --- LOGIN VIEW ---
  if (!user) {
    return (
      <div className={`app login-page ${darkMode ? "dark" : ""}`}>
        <ThreeBackground dark={darkMode} weather={activeWeather} />
        <header className="login-top">
          <div className="brand-lockup">
            <img src="/favicon.svg?v=2" alt="" className="brand-icon" width="32" height="32" />
            <span className="brand-mark">
              Money <span className="brand-accent">Dashboard</span>
            </span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <PWAInstallButton label="Install App" />
            {(locationName || activeWeather.tempC !== null) && (
              <span className="ghost-btn" style={{ cursor: "default", pointerEvents: "none", fontSize: 13 }}>
                <WeatherIcon weather={activeWeather} dark={darkMode} size={14} />
                <span>
                  {locationName ? `${locationName} · ` : ""}
                  {activeWeather.label}
                  {activeWeather.tempC !== null ? ` ${Math.round(activeWeather.tempC)}°C` : ""}
                </span>
              </span>
            )}
            <button type="button" className="ghost-btn" onClick={toggleTheme}>
              {darkMode ? <Sun size={15} /> : <Moon size={15} />}
              <span>{darkMode ? "Light mode" : "Dark mode"}</span>
            </button>
          </div>
        </header>

        <main className="login-wrap">
          <div className="login-card">
            <div className="login-brand">
              <img src="/favicon.svg?v=2" alt="" className="login-favicon" width="48" height="48" />
              <div>
                <div className="brand-mark">
                  Money <span className="brand-accent">Dashboard</span>
                </div>
                <span style={{ fontSize: 12, color: "var(--ink-dim)" }}>Private cashflow &amp; fixed expense clarity</span>
              </div>
            </div>

            <h2>{authMode === "signup" ? "Create your account" : "Welcome back"}</h2>
            <p>
              {authMode === "signup"
                ? "Sign up to track expenses and monthly fixed costs across devices."
                : "Sign in to view your ledger and spending pace."}
            </p>

            <form onSubmit={signInOrUp} className="login-form">
              <div className="field">
                <label htmlFor="login-email">Email</label>
                <input
                  id="login-email"
                  type="email"
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
                />
              </div>

              <div className="field">
                <label htmlFor="login-password">Password</label>
                <div style={{ position: "relative" }}>
                  <input
                    id="login-password"
                    type={showAuthPassword ? "text" : "password"}
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    style={{ width: "100%", paddingRight: 42 }}
                    required
                  />
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={() => setShowAuthPassword(!showAuthPassword)}
                    aria-label={showAuthPassword ? "Hide password" : "Show password"}
                    style={{ position: "absolute", right: 4, top: 4, width: 32, height: 32, minHeight: 32, border: "none", background: "transparent" }}
                  >
                    {showAuthPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>

              {authMsg && <div className="form-error">{authMsg}</div>}

              <button type="submit" disabled={authBusy}>
                <LogIn size={16} />
                <span>{authBusy ? "Please wait..." : authMode === "signup" ? "Create Account" : "Sign In"}</span>
              </button>
            </form>

            <button
              type="button"
              className="login-toggle"
              onClick={() => {
                setAuthMode(authMode === "signup" ? "signin" : "signup");
                setAuthMsg("");
              }}
            >
              {authMode === "signup" ? "Already have an account? Sign in" : "No account yet? Create one"}
            </button>

            <button type="button" className="login-guest" onClick={continueAsGuest}>
              Continue without account (Local Workspace)
            </button>

            <p className="login-note">
              <Lock size={13} />
              <span>Cloudflare Workers &amp; D1 sync, or local browser workspace.</span>
            </p>
          </div>
        </main>
        <OfflineIndicator />
      </div>
    );
  }

  // --- MAIN DASHBOARD ---
  return (
    <div className={`app ${darkMode ? "dark" : ""}`}>
      <ThreeBackground dark={darkMode} weather={activeWeather} />
      <div className="app-content">
        {/* Top Navigation Bar — 3-Zone Contract */}
        <nav className="topbar" aria-label="Primary navigation">
          <div className="brand-lockup">
            <img src="/favicon.svg?v=2" alt="" className="brand-icon" width="32" height="32" />
            <span className="brand-mark">
              Money <span className="brand-accent">Dashboard</span>
            </span>
          </div>

          <div className="nav-links">
            {[
              { id: "pulse-section", label: "Pulse" },
              { id: "ledger-section", label: "Ledger" },
              { id: "fixed-expenses-section", label: "Fixed Bills" },
              { id: "analytics-section", label: "Analytics" },
            ].map((item) => (
              <button key={item.id} type="button" className="nav-link" onClick={() => scrollToSection(item.id)}>
                {item.label}
              </button>
            ))}
          </div>

          <div className="topbar-actions">
            <PWAInstallButton label="Install" />
            <button type="button" onClick={focusLedgerAdd}>
              <Plus size={16} />
              <span>Add Expense</span>
            </button>
            <button
              type="button"
              className="icon-btn"
              onClick={() => setShowSettingsModal(true)}
              aria-label="Open settings"
              title="Settings"
            >
              <Settings size={16} />
            </button>
            <button
              type="button"
              className="icon-btn"
              onClick={toggleTheme}
              aria-label={darkMode ? "Switch to light mode" : "Switch to dark mode"}
              title={darkMode ? "Light mode" : "Dark mode"}
            >
              {darkMode ? <Sun size={16} /> : <Moon size={16} />}
            </button>
            <button type="button" className="icon-btn" onClick={signOut} aria-label="Sign out" title="Sign out">
              <LogOut size={16} />
            </button>
          </div>
        </nav>

        {/* Workspace Context Ribbon */}
        <section className="workspace-bar" aria-label="Workspace summary and targets">
          <div className="workspace-greeting">
            <h1>{monthFilter === "All" ? `${formatShortMonth(activeMonth)} Overview` : `${formatShortMonth(activeMonth)} Cashflow`}</h1>
            <div className="workspace-meta">
              <span>{user.email}</span>
              {(locationName || activeWeather.tempC !== null) && (
                <>
                  <span aria-hidden="true">·</span>
                  <span
                    style={{ display: "inline-flex", alignItems: "center", gap: 5 }}
                    title={describeSwanWeatherEffect(activeWeather)}
                  >
                    {locationName && (
                      <>
                        <MapPin size={13} />
                        <span>{locationName}</span>
                        <span aria-hidden="true">·</span>
                      </>
                    )}
                    <WeatherIcon weather={activeWeather} dark={darkMode} size={13} />
                    <span>
                      {activeWeather.label}
                      {activeWeather.tempC !== null ? ` ${Math.round(activeWeather.tempC)}°C` : ""}
                      {activeWeather.windKmh >= 15 ? ` (${Math.round(activeWeather.windKmh)} km/h)` : ""}
                    </span>
                  </span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span>{daysLeft} days left</span>
              <span aria-hidden="true">·</span>
              <span className="num">
                Projected: {currencySymbol}
                {projected.toLocaleString()}
              </span>
            </div>
          </div>

          <div className="workspace-controls">
            <select aria-label="Filter month" value={monthFilter} onChange={(e) => setMonthFilter(e.target.value)}>
              <option value="All">All Months</option>
              {availableMonths.map((ym) => (
                <option key={ym} value={ym}>
                  {formatShortMonth(ym)}
                </option>
              ))}
            </select>

            <div className="income-group">
              <label className="inline-field">
                <span>Income {currencySymbol}</span>
                <input
                  type="number"
                  min="0"
                  value={monthlyIncome || ""}
                  placeholder="0"
                  onChange={(e) => {
                    const next = Math.max(0, Number(e.target.value) || 0);
                    setMonthlyIncome(next);
                    syncSettingsRemote(next, savingsGoal, extraIncome);
                  }}
                />
              </label>

              {extraIncomes.map((val, idx) => (
                <div key={idx} className="extra-income-field">
                  <span className="extra-plus" aria-hidden="true">+</span>
                  <input
                    ref={(el) => {
                      extraInputRefs.current[idx] = el;
                    }}
                    type="number"
                    min="0"
                    value={val || ""}
                    placeholder={idx === 0 ? "Extra" : `Extra ${idx + 1}`}
                    aria-label={`Extra income ${idx + 1}`}
                    title="Extra money from other sources"
                    onChange={(e) => {
                      const nextVal = Math.max(0, Number(e.target.value) || 0);
                      const nextArr = extraIncomes.map((item, i) => (i === idx ? nextVal : item));
                      const nextSum = nextArr.reduce((s, v) => s + (Number(v) || 0), 0);
                      setExtraIncomes(nextArr);
                      syncSettingsRemote(monthlyIncome, savingsGoal, nextSum);
                    }}
                  />
                  <button
                    type="button"
                    className="extra-clear-btn"
                    aria-label={`Remove extra income ${idx + 1}`}
                    title="Remove this income box"
                    onClick={() => {
                      const nextArr = extraIncomes.filter((_, i) => i !== idx);
                      const nextSum = nextArr.reduce((s, v) => s + (Number(v) || 0), 0);
                      setExtraIncomes(nextArr);
                      syncSettingsRemote(monthlyIncome, savingsGoal, nextSum);
                    }}
                  >
                    <X size={13} />
                  </button>
                </div>
              ))}

              <button
                type="button"
                className="ghost-btn extra-add-btn"
                aria-label="Add another income box"
                title="Add another income box"
                onClick={() => {
                  pendingFocusExtraIdx.current = extraIncomes.length;
                  setExtraIncomes((prev) => [...prev, 0]);
                }}
              >
                <Plus size={14} />
              </button>
            </div>

            <label className="inline-field">
              <span>Goal {currencySymbol}</span>
              <input
                type="number"
                min="0"
                value={savingsGoal || ""}
                placeholder="0"
                onChange={(e) => {
                  const next = Math.max(0, Number(e.target.value) || 0);
                  setSavingsGoal(next);
                  syncSettingsRemote(monthlyIncome, next, extraIncome);
                }}
              />
            </label>

            <button
              type="button"
              className="ghost-btn"
              onClick={() => {
                setWrappedMonth(activeMonth);
                setShowWrappedModal(true);
              }}
            >
              <Sparkles size={15} />
              <span>Wrapped</span>
            </button>
          </div>
        </section>

        {/* Notifications & Budget Alerts */}
        {error && (
          <div className="form-error" role="alert">
            {error}
          </div>
        )}

        {balance < 0 && totalIncome > 0 && expenses.length > 0 && (
          <div className="alert-banner danger">
            <div className="alert-left">
              <AlertTriangle size={16} />
              <span>
                Spending exceeds income by {currencySymbol}
                {Math.abs(balance).toFixed(2)}.
                {projected > totalIncome ? ` Pace projects ${currencySymbol}${projected.toLocaleString()} by month end.` : ""}
              </span>
            </div>
            <button type="button" className="ghost-btn" onClick={() => scrollToSection("ledger-section")}>
              View Ledger
            </button>
          </div>
        )}

        {/* PRIORITY ZONE 1: FULL-WIDTH CASHFLOW PULSE */}
        <section id="pulse-section" className="pulse-banner" aria-label="Priority cashflow pulse">
          <div className="card priority-pulse-card">
            <div className="pulse-top">
              <div>
                <span className="pulse-kicker">Balance Left</span>
                <div className={`pulse-balance num ${balance < 0 ? "danger" : ""}`}>
                  <AnimatedAmount value={balance} currencySymbol={currencySymbol} signed />
                </div>
              </div>
              <div className="pulse-status">
                <strong className={`num ${balance < 0 ? "danger" : "good"}`}>
                  {balance < 0
                    ? "Over monthly income"
                    : totalIncome > 0
                      ? `${currencySymbol}${safePerDay.toFixed(2)} / day safe`
                      : "Available funds"}
                </strong>
                <span className="card-sub">
                  {daysLeft} days left ·{" "}
                  {totalIncome > 0 ? `${rawSpentPct}% of income spent` : `${currencySymbol}${dailyAvg.toFixed(2)} / day avg`}
                </span>
              </div>
            </div>

            {totalIncome > 0 && (
              <div className="pulse-meter-wrap">
                <div className="stat-meter" aria-hidden="true">
                  <div
                    className={`stat-meter-fill ${rawSpentPct > 100 ? "over" : rawSpentPct > 80 ? "warn" : ""}`}
                    style={{ width: `${Math.min(100, rawSpentPct)}%` }}
                  />
                </div>
              </div>
            )}

            <div className="pulse-metrics">
              <div className="pulse-metric">
                <span className="pulse-metric-label">{extraIncome > 0 ? "Total Income" : "Monthly Income"}</span>
                <strong className="num">
                  <AnimatedAmount value={totalIncome} currencySymbol={currencySymbol} />
                </strong>
                <span className="pulse-metric-sub">
                  {extraIncome > 0
                    ? extraIncomes.filter((v) => v > 0).length <= 2
                      ? `${currencySymbol}${monthlyIncome.toFixed(0)} + ${extraIncomes
                          .filter((v) => v > 0)
                          .map((v) => `${currencySymbol}${Number(v).toFixed(0)}`)
                          .join(" + ")}`
                      : `${currencySymbol}${monthlyIncome.toFixed(0)} + ${currencySymbol}${extraIncome.toFixed(0)} extra`
                    : totalIncome > 0
                      ? `${currencySymbol}${(totalIncome / daysInMonth).toFixed(2)} / day`
                      : "Set income above"}
                </span>
              </div>

              <div className="pulse-metric">
                <span className="pulse-metric-label">{monthFilter === "All" ? "Spent This Month" : "Total Spent"}</span>
                <strong className="num">
                  <AnimatedAmount value={total} currencySymbol={currencySymbol} />
                </strong>
                <span className="pulse-metric-sub">
                  {monthFilter === "All"
                    ? `All-time ${currencySymbol}${allTimeTotal.toFixed(0)}`
                    : `${activeMonthExpenses.length} ${activeMonthExpenses.length === 1 ? "entry" : "entries"}`}
                </span>
              </div>

              <button
                type="button"
                className="pulse-metric pulse-metric-btn"
                onClick={() => scrollToSection("fixed-expenses-section")}
                title="Jump to Monthly Fixed Expenses"
              >
                <span className="pulse-metric-label">Fixed Monthly</span>
                <strong className="num">
                  {currencySymbol}
                  {fixedTotalMonthly.toFixed(2)}
                </strong>
                <span className="pulse-metric-sub">
                  {fixedExpenses.length} {fixedExpenses.length === 1 ? "item" : "items"}
                </span>
              </button>

              <div className="pulse-metric">
                <span className="pulse-metric-label">Savings</span>
                <strong className="num">
                  <AnimatedAmount value={savings} currencySymbol={currencySymbol} />
                </strong>
                <span className="pulse-metric-sub">
                  {savingsGoal > 0 ? `${savingsPct}% of ${currencySymbol}${savingsGoal}` : "No goal set"}
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* PRIORITY ZONE 2: TRANSACTION LEDGER & MONTHLY FIXED BILLS */}
        <section className="operations-grid" aria-label="Transactions and monthly fixed obligations">
          <div id="ledger-section" className="card">
            <div className="card-head">
              <div>
                <h2>Transaction Ledger</h2>
                <span className="card-sub">
                  Showing {filtered.length} {filtered.length === 1 ? "entry" : "entries"} · Total{" "}
                  <span className="num">
                    {currencySymbol}
                    {filteredTotal.toFixed(2)}
                  </span>
                </span>
              </div>
            </div>

            <form onSubmit={handleLedgerAddSubmit} noValidate className="ledger-add-form" aria-label="Add expense to ledger">
              <input
                ref={ledgerAmountInputRef}
                type="number"
                step="any"
                inputMode="decimal"
                value={ledgerAmount}
                onChange={(e) => {
                  setLedgerAmount(e.target.value);
                  if (ledgerFormError) setLedgerFormError("");
                }}
                placeholder={`Amount (${currencySymbol})`}
                aria-label="Expense amount"
              />
              <input
                value={ledgerTitle}
                onChange={(e) => {
                  const val = e.target.value;
                  setLedgerTitle(val);
                  if (!val.trim()) {
                    setLedgerCatTouched(false);
                    setLedgerAutoSuggested(false);
                  } else if (!ledgerCatTouched) {
                    const suggested = suggestCategoryFromTitle(val);
                    if (suggested) {
                      setLedgerCategory(suggested);
                      setLedgerAutoSuggested(true);
                    } else {
                      setLedgerAutoSuggested(false);
                    }
                  }
                }}
                placeholder="Description (e.g. Groceries, Rent, Coffee)"
                aria-label="Expense description"
              />
              <div className="ledger-date-row">
                <div className="date-range-inputs">
                  <input
                    type="date"
                    value={ledgerDate}
                    onChange={(e) => {
                      const next = e.target.value;
                      setLedgerDate(next);
                      if (ledgerIsRange && ledgerEndDate && next && ledgerEndDate < next) {
                        setLedgerEndDate(next);
                      }
                    }}
                    aria-label={ledgerIsRange ? "Start date" : "Expense date"}
                  />
                  {ledgerIsRange && (
                    <>
                      <span className="date-range-sep" aria-hidden="true">–</span>
                      <input
                        type="date"
                        value={ledgerEndDate}
                        onChange={(e) => setLedgerEndDate(e.target.value)}
                        aria-label="End date"
                      />
                    </>
                  )}
                </div>
                <button
                  type="button"
                  aria-pressed={ledgerIsRange}
                  className={`ghost-btn range-toggle-btn ${ledgerIsRange ? "active" : ""}`}
                  onClick={() => {
                    setLedgerIsRange((prev) => {
                      const next = !prev;
                      if (next && !ledgerEndDate) setLedgerEndDate(ledgerDate || todayStr);
                      return next;
                    });
                  }}
                  title="Choose a date range (e.g. 1 Dec – 18 Dec)"
                >
                  <CalendarRange size={14} />
                  <span>Range</span>
                </button>
                {ledgerIsRange && ledgerDate && ledgerEndDate && (
                  <span className="date-range-preview mono">
                    {formatExpenseDateRange(encodeExpenseDate(ledgerDate, ledgerEndDate))}
                  </span>
                )}
              </div>
              <div className="ledger-add-actions">
                <select
                  value={ledgerCategory}
                  onChange={(e) => {
                    setLedgerCategory(e.target.value);
                    setLedgerCatTouched(true);
                    setLedgerAutoSuggested(false);
                  }}
                  title={ledgerAutoSuggested ? "Auto-suggested from description" : "Select category"}
                  aria-label="Expense category"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
                <button
                  type="button"
                  aria-pressed={ledgerIsFixed}
                  className={`ghost-btn fixed-toggle-btn ${ledgerIsFixed ? "active" : ""}`}
                  onClick={() => setLedgerIsFixed((v) => !v)}
                  title="Label this expense as a Fixed recurring cost"
                >
                  {ledgerIsFixed ? <Check size={14} /> : <Repeat size={14} />}
                  <span>Fixed</span>
                </button>
                <button type="submit">
                  <Plus size={16} />
                  <span>Add Expense</span>
                </button>
              </div>
              {ledgerFormError && (
                <div className="form-error ledger-inline-msg" role="alert">
                  {ledgerFormError}
                </div>
              )}
              {!ledgerFormError && ledgerAddNotice && (
                <div className="ledger-inline-ok" role="status">
                  <Check size={14} />
                  <span>{ledgerAddNotice}</span>
                </div>
              )}
            </form>

            <div className="ledger-toolbar">
              <div className="search-box">
                <Search size={15} />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search description or category..."
                />
              </div>
              <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
                <option value="All">All categories</option>
                {CATEGORIES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
              <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
                <option value="All">All types</option>
                <option value="Fixed">Fixed recurring</option>
                <option value="Flexible">Flexible one-time</option>
              </select>
              <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
                <option value="highest">Highest amount</option>
                <option value="lowest">Lowest amount</option>
              </select>
              {(search || categoryFilter !== "All" || typeFilter !== "All") && (
                <button
                  type="button"
                  className="ghost-btn"
                  onClick={() => {
                    setSearch("");
                    setCategoryFilter("All");
                    setTypeFilter("All");
                  }}
                >
                  <X size={14} />
                  <span>Clear</span>
                </button>
              )}
            </div>

            <div style={{ marginBottom: 16 }}>
              <div className="budget-item-head" style={{ marginBottom: 4 }}>
                <span className="card-sub">
                  Fixed Recurring ({ledgerRatio.fixedPct}% · {currencySymbol}
                  {fixedTotal.toFixed(2)})
                </span>
                <span className="card-sub">
                  Flexible One-Time ({ledgerRatio.flexPct}% · {currencySymbol}
                  {flexTotal.toFixed(2)})
                </span>
              </div>
              <div className="ratio-track" aria-label="Fixed vs flexible spending split">
                <div className="ratio-fixed" style={{ width: `${ledgerRatio.fixedPct}%` }} />
                <div className="ratio-flex" style={{ width: `${ledgerRatio.flexPct}%` }} />
              </div>
            </div>

            {dataLoading ? (
              <div>
                <div className="skeleton-line" />
                <div className="skeleton-line" />
                <div className="skeleton-line" />
              </div>
            ) : filtered.length === 0 ? (
              <div className="empty-state">
                <p>No transactions match the current search or period filter.</p>
                <div style={{ display: "flex", gap: 10, flexWrap: "wrap", justifyContent: "center" }}>
                  {(search || categoryFilter !== "All" || typeFilter !== "All") && (
                    <button
                      type="button"
                      className="ghost-btn"
                      onClick={() => {
                        setSearch("");
                        setCategoryFilter("All");
                        setTypeFilter("All");
                      }}
                    >
                      <span>Clear Filters</span>
                    </button>
                  )}
                  <button type="button" onClick={focusLedgerAdd}>
                    <Plus size={15} />
                    <span>Add Expense</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="ledger-list">{filtered.map(renderLedgerRow)}</div>
            )}
          </div>

          <div id="fixed-expenses-section" className="card">
            <div className="card-head">
              <div>
                <h2>Monthly Fixed Expenses</h2>
                <span className="card-sub">
                  {fixedExpenses.length} {fixedExpenses.length === 1 ? "item" : "items"} ·{" "}
                  <span className="num">
                    {currencySymbol}
                    {fixedTotalMonthly.toFixed(2)}
                  </span>{" "}
                  / mo
                </span>
              </div>
            </div>

            <form onSubmit={addFixedExpense} className="bill-form">
              <input
                value={fixedTitle}
                onChange={(e) => setFixedTitle(e.target.value)}
                placeholder="Fixed expense (e.g. Rent, Internet)"
                aria-label="Fixed expense description"
                required
              />
              <input
                type="number"
                step="0.01"
                value={fixedAmount}
                onChange={(e) => setFixedAmount(e.target.value)}
                placeholder={currencySymbol}
                aria-label="Fixed expense amount"
                required
              />
              <button type="submit">
                <Plus size={15} />
                <span>Add</span>
              </button>
            </form>

            {sortedFixedExpenses.length === 0 ? (
              <div className="empty-state" style={{ padding: "28px 16px" }}>
                <p>Add recurring monthly fixed costs like Rent, Internet, or Phone to keep them tracked here.</p>
              </div>
            ) : (
              <div>
                {sortedFixedExpenses.map((item) => (
                  <div key={item.id} className="bill-row">
                    <strong className="bill-title" style={{ fontSize: 14, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {item.title}
                    </strong>
                    <div className="row-actions">
                      <strong className="row-amount">
                        {currencySymbol}
                        {Number(item.amount).toFixed(2)}
                      </strong>
                      <button type="button" className="row-icon-btn del" onClick={() => deleteFixedExpense(item.id)} aria-label={`Delete ${item.title}`}>
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* ZONE 3: SPENDING PACE & CATEGORY ANALYTICS */}
        <section id="analytics-section" className="charts-grid" aria-label="Spending pace and category analytics">
          <div className="card">
            <div className="card-head">
              <div>
                <h3>Spending Pace &amp; Cashflow</h3>
                <span className="card-sub">
                  {chartView === "daily" ? `Cumulative spend vs daily pace (${formatShortMonth(activeMonth)})` : "6-month income vs total spend"}
                </span>
              </div>
              <div className="segmented" role="group" aria-label="Chart range">
                <button type="button" className={`seg-btn ${chartView === "daily" ? "active" : ""}`} onClick={() => setChartView("daily")}>
                  Daily Pace
                </button>
                <button type="button" className={`seg-btn ${chartView === "monthly" ? "active" : ""}`} onClick={() => setChartView("monthly")}>
                  6 Months
                </button>
              </div>
            </div>

            {expenses.length === 0 ? (
              <div className="empty-state" style={{ padding: "48px 16px" }}>
                <p>Log your first expense to chart your cashflow pace.</p>
                <button type="button" onClick={focusLedgerAdd}>
                  <Plus size={15} />
                  <span>Log First Expense</span>
                </button>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={260}>
                <AreaChart data={chartView === "daily" ? dailySeries : sixMonthSeries} margin={{ top: 6, right: 8, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="spentGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={darkMode ? "#dfc188" : "#9a7437"} stopOpacity={0.34} />
                      <stop offset="100%" stopColor={darkMode ? "#dfc188" : "#9a7437"} stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="label" tickLine={false} axisLine={false} minTickGap={18} />
                  <YAxis tickLine={false} axisLine={false} width={56} tickFormatter={(v) => `${currencySymbol}${v}`} />
                  <Tooltip content={<ChartTooltip currencySymbol={currencySymbol} />} />
                  {totalIncome > 0 && (
                    <Area
                      type="monotone"
                      dataKey={chartView === "daily" ? "Pace" : "Income"}
                      stroke={darkMode ? "#4ade80" : "#15803d"}
                      strokeDasharray="4 4"
                      strokeWidth={2}
                      fill="transparent"
                      dot={(chartView === "daily" ? dailySeries : sixMonthSeries).length <= 2 ? { r: 3 } : false}
                    />
                  )}
                  <Area
                    type="monotone"
                    dataKey="Spent"
                    stroke={darkMode ? "#dfc188" : "#9a7437"}
                    strokeWidth={2.5}
                    fill="url(#spentGrad)"
                    dot={(chartView === "daily" ? dailySeries : sixMonthSeries).length <= 2 ? { r: 4, strokeWidth: 2 } : false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>

          <div className="card">
            <div className="card-head">
              <div>
                <h3>Category Mix</h3>
                <span className="card-sub">Select a category to filter ledger</span>
              </div>
              {categoryFilter !== "All" && (
                <button type="button" className="ghost-btn" style={{ minHeight: 30, padding: "4px 10px", fontSize: 12 }} onClick={() => setCategoryFilter("All")}>
                  Clear filter
                </button>
              )}
            </div>

            {byCategory.length === 0 ? (
              <div className="empty-state" style={{ padding: "48px 16px" }}>
                <p>Category shares will appear once you add transactions.</p>
              </div>
            ) : (
              <>
                <div className="donut-wrap">
                  <div style={{ width: 165, height: 165 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={byCategory} dataKey="value" nameKey="name" innerRadius={46} outerRadius={72} paddingAngle={2}>
                          {byCategory.map((entry, idx) => (
                            <Cell
                              key={entry.name}
                              fill={catColors[CATEGORIES.indexOf(entry.name) >= 0 ? CATEGORIES.indexOf(entry.name) : idx % catColors.length]}
                              opacity={categoryFilter === "All" || categoryFilter === entry.name ? 1 : 0.3}
                            />
                          ))}
                        </Pie>
                        <Tooltip content={<ChartTooltip currencySymbol={currencySymbol} />} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="cat-breakdown">
                    {byCategory.map((entry, idx) => {
                      const pct = monthTotal > 0 ? Math.round((entry.value / monthTotal) * 100) : 0;
                      const color = catColors[CATEGORIES.indexOf(entry.name) >= 0 ? CATEGORIES.indexOf(entry.name) : idx % catColors.length];
                      return (
                        <button
                          key={entry.name}
                          type="button"
                          className="cat-row"
                          onClick={() => setCategoryFilter(categoryFilter === entry.name ? "All" : entry.name)}
                          style={{
                            outline: categoryFilter === entry.name ? "1px solid var(--accent)" : "none",
                          }}
                        >
                          <span className="cat-row-left">
                            <span className="swatch" style={{ background: color }} />
                            <span>{entry.name}</span>
                          </span>
                          <span className="cat-row-right">
                            {currencySymbol}
                            {entry.value.toFixed(0)} · {pct}%
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {spotlightStats && (
                  <div className="cat-spotlight">
                    <span>
                      <strong>{spotlightStats.name}</strong> · {spotlightStats.count} {spotlightStats.count === 1 ? "entry" : "entries"} · Avg{" "}
                      <span className="num">
                        {currencySymbol}
                        {spotlightStats.avg.toFixed(2)}
                      </span>
                    </span>
                    <span className="num">
                      Total {currencySymbol}
                      {spotlightStats.sum.toFixed(2)}
                    </span>
                  </div>
                )}
              </>
            )}
          </div>
        </section>

        {/* MODAL: SETTINGS & PREFERENCES */}
        {showSettingsModal && (
          <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="settings-modal-title" onClick={() => setShowSettingsModal(false)}>
            <div className="modal-card wide" onClick={(e) => e.stopPropagation()}>
              <div className="card-head" style={{ marginBottom: 4 }}>
                <div>
                  <h2 id="settings-modal-title">Workspace Settings</h2>
                  <span className="card-sub">Theme, swan lake atmosphere, currency, and data</span>
                </div>
                <button type="button" className="icon-btn" onClick={() => setShowSettingsModal(false)} aria-label="Close settings">
                  <X size={16} />
                </button>
              </div>

              <div className="modal-form">
                <div className="field">
                  <label>Theme Mode</label>
                  <div className="segmented" style={{ width: "fit-content" }}>
                    {[
                      { id: "auto", label: "Auto Solar" },
                      { id: "light", label: "Light" },
                      { id: "dark", label: "Dark" },
                    ].map((opt) => (
                      <button key={opt.id} type="button" className={`seg-btn ${themeMode === opt.id ? "active" : ""}`} onClick={() => setThemeMode(opt.id)}>
                        {opt.label}
                      </button>
                    ))}
                  </div>
                  <span style={{ fontSize: 12, color: "var(--ink-muted)" }}>
                    {themeMode === "auto"
                      ? "Follows sunrise and sunset at your local coordinates."
                      : `Locked to ${themeMode === "dark" ? "Obsidian Velvet" : "Alabaster Silk"} mode.`}
                  </span>
                </div>

                <div className="field">
                  <label>Lake &amp; Swan Weather</label>
                  <div className="segmented" style={{ width: "fit-content", flexWrap: "wrap" }}>
                    {[
                      { id: "live", label: "Live Local" },
                      { id: "sun", label: "Sun" },
                      { id: "rain", label: "Rain" },
                      { id: "snow", label: "Snow" },
                      { id: "wind", label: "Wind" },
                      { id: "storm", label: "Storm" },
                    ].map((opt) => (
                      <button key={opt.id} type="button" className={`seg-btn ${weatherMode === opt.id ? "active" : ""}`} onClick={() => setWeatherMode(opt.id)}>
                        {opt.label}
                      </button>
                    ))}
                  </div>
                  <span style={{ fontSize: 12, color: "var(--ink-muted)" }}>
                    {weatherMode === "live"
                      ? `Live${locationName ? ` in ${locationName}` : ""}: ${liveWeather.label}${liveWeather.tempC !== null ? ` (${Math.round(liveWeather.tempC)}°C)` : ""}. ${describeSwanWeatherEffect(activeWeather)}`
                      : `Previewing ${activeWeather.label}: ${describeSwanWeatherEffect(activeWeather)}`}
                  </span>
                </div>

                <div className="field">
                  <label>Currency Display</label>
                  <div ref={currencyDropdownRef} style={{ position: "relative", maxWidth: 280 }}>
                    <button
                      type="button"
                      className="ghost-btn"
                      onClick={() => setShowCurrencyDropdown(!showCurrencyDropdown)}
                      style={{ width: "100%", justifyContent: "space-between" }}
                    >
                      <span>
                        {currencySymbol} {currency}
                      </span>
                      <span style={{ fontSize: 11 }}>{showCurrencyDropdown ? "▲" : "▼"}</span>
                    </button>
                    {showCurrencyDropdown && (
                      <div className="currency-dropdown">
                        {CURRENCIES.map((c) => (
                          <button
                            key={c.code}
                            type="button"
                            className="currency-option"
                            onClick={() => {
                              setCurrency(c.code);
                              setShowCurrencyDropdown(false);
                            }}
                          >
                            <span>
                              {c.symbol} {c.code}
                            </span>
                            <small style={{ color: "var(--ink-dim)" }}>{c.label}</small>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <hr className="modal-divider" />

              <div className="field" style={{ marginBottom: 14 }}>
                <label>Signed in as</label>
                <div style={{ fontWeight: 600 }}>{user.email}</div>
              </div>

              <div style={{ display: "flex", gap: 10, flexWrap: "wrap", justifyContent: "space-between", alignItems: "center" }}>
                <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                  <PWAInstallButton alwaysShowGuide label="Install App" />
                  <button type="button" className="ghost-btn" onClick={backupJSON}>
                    <Download size={15} />
                    <span>Backup JSON</span>
                  </button>
                </div>
                <button type="button" className="danger-ghost-btn" onClick={signOut}>
                  <LogOut size={15} />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* MODAL: MONTH-END WRAPPED */}
        {showWrappedModal && (
          <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="wrapped-modal-title" onClick={() => setShowWrappedModal(false)}>
            <div className="modal-card wide" onClick={(e) => e.stopPropagation()}>
              <div className="card-head" style={{ marginBottom: 4 }}>
                <div>
                  <h2 id="wrapped-modal-title">{formatShortMonth(wrappedStats.month)} Wrapped</h2>
                  <span className="card-sub">Monthly spending &amp; savings summary</span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <select aria-label="Wrapped month" value={wrappedStats.month} onChange={(e) => setWrappedMonth(e.target.value)} style={{ minHeight: 36, padding: "4px 10px" }}>
                    {availableMonths.map((ym) => (
                      <option key={ym} value={ym}>
                        {formatShortMonth(ym)}
                      </option>
                    ))}
                  </select>
                  <button type="button" className="icon-btn" onClick={() => setShowWrappedModal(false)} aria-label="Close wrapped summary">
                    <X size={16} />
                  </button>
                </div>
              </div>

              <div className="wrapped-grid">
                <div className="wrapped-tile">
                  <span className="wrapped-tile-label">Total Spent</span>
                  <strong className="wrapped-tile-val">
                    {currencySymbol}
                    {wrappedStats.currTotal.toFixed(0)}
                  </strong>
                  <span className="wrapped-tile-sub">
                    {wrappedStats.deltaPct !== null
                      ? `${wrappedStats.deltaPct <= 0 ? `${Math.abs(wrappedStats.deltaPct)}% less` : `${wrappedStats.deltaPct}% more`} vs ${formatShortMonth(wrappedStats.prevYm)}`
                      : `${wrappedStats.entryCount} transactions logged`}
                  </span>
                </div>

                <div className="wrapped-tile">
                  <span className="wrapped-tile-label">Net Saved</span>
                  <strong className={`wrapped-tile-val ${wrappedStats.netSaved < 0 ? "danger" : "good"}`}>
                    {wrappedStats.netSaved < 0 ? "-" : ""}
                    {currencySymbol}
                    {Math.abs(wrappedStats.netSaved).toFixed(0)}
                  </strong>
                  <span className="wrapped-tile-sub">
                    {wrappedStats.savingsRate !== null ? `${wrappedStats.savingsRate}% of monthly income` : "Set income to see savings rate"}
                  </span>
                </div>

                <div className="wrapped-tile">
                  <span className="wrapped-tile-label">Top Category &amp; Biggest Drop</span>
                  <strong className="wrapped-tile-val" style={{ fontSize: 17 }}>
                    {wrappedStats.topCat ? `${wrappedStats.topCat.name} (${wrappedStats.topCat.pct}%)` : "—"}
                  </strong>
                  <span className="wrapped-tile-sub">
                    {wrappedStats.biggestDrop
                      ? `Cut ${wrappedStats.biggestDrop.name} by ${currencySymbol}${wrappedStats.biggestDrop.saved.toFixed(0)}`
                      : `${wrappedStats.entryCount} ${wrappedStats.entryCount === 1 ? "entry" : "entries"} across ${wrappedStats.activeCatCount} categories`}
                  </span>
                </div>

                <div className="wrapped-tile">
                  <span className="wrapped-tile-label">No-Spend Streak &amp; Peak</span>
                  <strong className="wrapped-tile-val">
                    {wrappedStats.noSpendDays} / {wrappedStats.trackedDays} days
                  </strong>
                  <span className="wrapped-tile-sub">
                    {wrappedStats.peakDay
                      ? `Peak day: ${formatExpenseDateRange(wrappedStats.peakDay.date)} (${currencySymbol}${wrappedStats.peakDay.amount.toFixed(0)})`
                      : "No spend spikes recorded"}
                  </span>
                </div>
              </div>

              <div className="wrapped-verdict">{wrappedStats.verdict}</div>

              <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 16 }}>
                <button
                  type="button"
                  className="ghost-btn"
                  onClick={() => {
                    setShowWrappedModal(false);
                    document.getElementById("ledger-section")?.scrollIntoView({ behavior: "smooth", block: "start" });
                  }}
                >
                  <span>View Ledger</span>
                </button>
                <button type="button" onClick={() => setShowWrappedModal(false)}>
                  <span>Done</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Undo Toast */}
        {lastDeleted && (
          <div className="toast" role="status">
            <span>
              Removed {lastDeleted.title} ({currencySymbol}
              {Number(lastDeleted.amount).toFixed(2)})
            </span>
            <button type="button" onClick={undoDelete}>
              <Undo2 size={14} />
              <span>Undo</span>
            </button>
          </div>
        )}
        <OfflineIndicator />
      </div>
    </div>
  );
}