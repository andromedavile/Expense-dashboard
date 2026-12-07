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
  Wallet,
  TrendingUp,
  TrendingDown,
  PiggyBank,
  Search,
  Trash2,
  Download,
  Upload,
  AlertTriangle,
  Undo2,
  Moon,
  Sun,
  LogIn,
  LogOut,
  Zap,
  Lock,
  Eye,
  EyeOff,
  Plus,
  Pencil,
  Check,
  X,
  Calendar,
  ArrowRight,
  RotateCcw,
  SlidersHorizontal,
  CloudRain,
  CloudSnow,
  Wind,
  Cloud,
  CloudLightning,
  MapPin,
  Sparkles,
} from "lucide-react";
import ThreeBackground from "./ThreeBackground.jsx";

const CATEGORIES = ["Food", "Housing", "Transport", "Entertainment", "Shopping", "Other"];
const FREQUENCIES = ["One-time", "Daily", "Weekly", "Biweekly", "Monthly", "Quarterly", "Yearly"];
const DEFAULT_BUDGETS = {
  Food: 350,
  Housing: 1200,
  Transport: 180,
  Entertainment: 120,
  Shopping: 250,
  Other: 150,
};

const CAT_COLORS_DARK = ["#38bdf8", "#34d399", "#fbbf24", "#a78bfa", "#fb7185", "#94a3b8"];
const CAT_COLORS_LIGHT = ["#0284c7", "#059669", "#d97706", "#7c3aed", "#e11d48", "#475569"];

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
  } else if (SnowCode(code) || snowCm > 0.05) {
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

function SnowCode(code) {
  return [71, 73, 75, 77, 85, 86].includes(code);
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

const MERCHANT_CATEGORY_RULES = [
  { cat: "Housing", keys: ["rent", "mortgage", "landlord", "hydro", "electric", "enbridge", "water bill", "internet", "rogers", "bell ", "telus", "fido", "comcast", "verizon", "utility", "hoa", "strata", "property tax"] },
  { cat: "Transport", keys: ["uber", "lyft", "presto", "ttc", "transit", "metro", "subway", "shell", "esso", "petro", "chevron", "exxon", "bp ", "fuel", "gas station", "parking", "impark", "airlines", "air canada", "westjet", "delta", "united", "rail", "via rail", "taxi", "cab"] },
  { cat: "Food", keys: ["mcdonald", "tim hortons", "starbucks", "loblaws", "no frills", "metro ", "sobeys", "freshco", "farm boy", "trader joe", "whole foods", "wal-mart", "walmart", "costco", "dollarama", "doordash", "ubereats", "skip", "instacart", "chipotle", "sweetgreen", "panera", "bakery", "cafe", "coffee", "pizza", "sushi", "grocery", "supermarket", "restaurant", "diner", "fox", "food"] },
  { cat: "Entertainment", keys: ["netflix", "spotify", "apple music", "disney", "hulu", "max ", "prime video", "youtube", "steam", "playstation", "xbox", "nintendo", "cinema", "cineplex", "amc", "theater", "theatre", "concert", "ticketmaster", "twitch"] },
  { cat: "Shopping", keys: ["amazon", "target", "ikea", "best buy", "apple.com", "nike", "zara", "uniqlo", "sephora", "shoppers drug", "canadian tire", "home depot", "winners", "marshalls", "nordstrom", "clothing", "apparel", "store"] },
];

function autoCategorizeExpense(title, rawCategory) {
  const cleanRaw = String(rawCategory || "").trim();
  const exact = CATEGORIES.find((c) => c.toLowerCase() === cleanRaw.toLowerCase());
  if (exact) return { category: exact, autoDetected: false };

  const rawLower = cleanRaw.toLowerCase();
  if (rawLower.includes("grocer") || rawLower.includes("dining") || rawLower.includes("restaurant") || rawLower.includes("food")) {
    return { category: "Food", autoDetected: true };
  }
  if (rawLower.includes("travel") || rawLower.includes("auto") || rawLower.includes("gas") || rawLower.includes("transit")) {
    return { category: "Transport", autoDetected: true };
  }
  if (rawLower.includes("home") || rawLower.includes("util") || rawLower.includes("bill") || rawLower.includes("rent")) {
    return { category: "Housing", autoDetected: true };
  }
  if (rawLower.includes("entertain") || rawLower.includes("stream") || rawLower.includes("media")) {
    return { category: "Entertainment", autoDetected: true };
  }
  if (rawLower.includes("shop") || rawLower.includes("retail") || rawLower.includes("merch")) {
    return { category: "Shopping", autoDetected: true };
  }

  const hay = ` ${String(title || "").toLowerCase()} `;
  for (const rule of MERCHANT_CATEGORY_RULES) {
    if (rule.keys.some((k) => hay.includes(k))) {
      return { category: rule.cat, autoDetected: true };
    }
  }
  return { category: "Other", autoDetected: false };
}

function normalizeDateString(raw, fallbackDate) {
  const s = String(raw || "").trim();
  if (!s) return fallbackDate;
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  const slashIso = s.match(/^(\d{4})\/(\d{1,2})\/(\d{1,2})/);
  if (slashIso) {
    return `${slashIso[1]}-${slashIso[2].padStart(2, "0")}-${slashIso[3].padStart(2, "0")}`;
  }
  const mdy = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})/);
  if (mdy) {
    let p1 = Number(mdy[1]);
    let p2 = Number(mdy[2]);
    let yr = mdy[3].length === 2 ? `20${mdy[3]}` : mdy[3];
    if (p1 > 12 && p2 <= 12) {
      const tmp = p1;
      p1 = p2;
      p2 = tmp;
    }
    if (p1 >= 1 && p1 <= 12 && p2 >= 1 && p2 <= 31) {
      return `${yr}-${String(p1).padStart(2, "0")}-${String(p2).padStart(2, "0")}`;
    }
  }
  const parsed = new Date(s);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed.toISOString().slice(0, 10);
  }
  return fallbackDate;
}

function parseAmountValue(raw) {
  if (raw === undefined || raw === null) return NaN;
  let s = String(raw).trim();
  if (!s) return NaN;
  const parenNeg = /^\(.*\)$/.test(s);
  s = s.replace(/[(),$€£¥\s]/g, "").replace(/C\$/gi, "");
  const n = Number(s);
  if (!Number.isFinite(n)) return NaN;
  return parenNeg ? -Math.abs(n) : n;
}

function parseCSVMatrix(text) {
  const rows = [];
  let row = [];
  let cell = "";
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '"') {
      if (inQuotes && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      row.push(cell.trim());
      cell = "";
    } else if ((ch === "\n" || ch === "\r") && !inQuotes) {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(cell.trim());
      if (row.some((c) => c !== "")) rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += ch;
    }
  }
  row.push(cell.trim());
  if (row.some((c) => c !== "")) rows.push(row);
  return rows;
}

function parseBankCSV(text, existingExpenses, fallbackDate, fileName) {
  const matrix = parseCSVMatrix(text);
  if (matrix.length === 0) return { rows: [], skippedCredits: 0 };

  const header = matrix[0].map((h) => h.toLowerCase());
  const isRbcBankFormat =
    header.length >= 7 &&
    (header.some((h) => h.includes("account type")) ||
      header.some((h) => h.includes("transaction date")) ||
      header.some((h) => h.includes("cad$") || h.includes("usd$")));

  const looksLikeHeader =
    isRbcBankFormat ||
    header.some((h) =>
      /^(title|description|desc|memo|payee|merchant|name|amount|debit|credit|date|posted|category|frequency|cad\$)/.test(h)
    );
  const dataRows = looksLikeHeader ? matrix.slice(1) : matrix;

  let colTitle = 0;
  let colAmount = 1;
  let colCategory = 2;
  let colDate = 3;
  let colFreq = 4;
  let colDebit = -1;
  let colCredit = -1;

  if (looksLikeHeader && !isRbcBankFormat) {
    const findIdx = (patterns) => header.findIndex((h) => patterns.some((p) => h.includes(p)));
    const foundDesc = findIdx(["description", "merchant", "payee", "title", "memo", "name", "details"]);
    const foundAmt = findIdx(["amount", "total", "value", "cad$"]);
    const foundDebit = findIdx(["debit", "withdrawal", "outflow"]);
    const foundCredit = findIdx(["credit", "deposit", "inflow"]);
    const foundCat = findIdx(["category", "type", "group"]);
    const foundDate = findIdx(["date", "posted", "trans"]);
    const foundFreq = findIdx(["freq", "recurr"]);

    if (foundDesc >= 0) colTitle = foundDesc;
    if (foundAmt >= 0) colAmount = foundAmt;
    if (foundDebit >= 0) colDebit = foundDebit;
    if (foundCredit >= 0) colCredit = foundCredit;
    colCategory = foundCat;
    colDate = foundDate >= 0 ? foundDate : colAmount === 1 ? -1 : 0;
    colFreq = foundFreq;
  }

  const existingKeys = new Set(
    existingExpenses.map((e) => `${(e.title || "").trim().toLowerCase()}|${Number(e.amount || 0).toFixed(2)}|${e.date}`)
  );

  const parsed = [];
  let skippedCredits = 0;

  dataRows.forEach((cols, idx) => {
    if (isRbcBankFormat || (cols.length >= 7 && !looksLikeHeader)) {
      const rawAccountType = (cols[0] || "").trim();
      const dateStr = (cols[2] || "").trim();
      const description = (cols[4] || "").trim() || "Transaction";
      const amt = parseAmountValue(cols[6]);

      if (!Number.isFinite(amt) || amt === 0) return;
      const acctLower = rawAccountType.toLowerCase();
      const descLower = description.toLowerCase();
      if (acctLower.includes("mastercard") && amt > 0 && descLower.includes("payment")) {
        skippedCredits++;
        return;
      }
      if (acctLower.includes("saving") && descLower.includes("transfer")) {
        skippedCredits++;
        return;
      }
      if (amt > 0 && !acctLower.includes("mastercard")) {
        skippedCredits++;
        return;
      }

      let accountTag = "Debit";
      if (acctLower.includes("mastercard") || acctLower.includes("credit")) accountTag = "Credit (MasterCard)";
      else if (acctLower.includes("saving")) accountTag = "Savings";
      else if (acctLower.includes("chequing") || acctLower.includes("checking")) accountTag = "Chequing";

      const taggedTitle = `[${accountTag}] ${description}`;
      const cleanAmt = Number(Math.abs(amt).toFixed(2));
      const formattedDate = normalizeDateString(dateStr, fallbackDate);
      const { category: detectedCat, autoDetected } = autoCategorizeExpense(description, "");
      const dupKey = `${taggedTitle.toLowerCase()}|${cleanAmt.toFixed(2)}|${formattedDate}`;
      const isDuplicate = existingKeys.has(dupKey);

      parsed.push({
        key: `${idx}-${formattedDate}-${cleanAmt}`,
        title: taggedTitle,
        amount: cleanAmt,
        category: detectedCat,
        autoDetected,
        date: formattedDate,
        frequency: "One-time",
        isDuplicate,
        selected: !isDuplicate,
      });
      return;
    }

    const rawTitle = cols[colTitle] || cols.find((c, i) => i !== colAmount && i !== colDate && Number.isNaN(parseAmountValue(c))) || "Bank Entry";
    let amt = NaN;
    if (colDebit >= 0 || colCredit >= 0) {
      const debitVal = colDebit >= 0 ? parseAmountValue(cols[colDebit]) : NaN;
      const creditVal = colCredit >= 0 ? parseAmountValue(cols[colCredit]) : NaN;
      if (Number.isFinite(debitVal) && Math.abs(debitVal) > 0) {
        amt = Math.abs(debitVal);
      } else if (Number.isFinite(creditVal) && creditVal > 0) {
        skippedCredits++;
        return;
      }
    } else {
      const rawVal = parseAmountValue(cols[colAmount]);
      if (Number.isFinite(rawVal)) {
        if (looksLikeHeader && rawVal > 0 && header.some((h) => h.includes("credit") || h.includes("description"))) {
          amt = rawVal;
        } else {
          amt = Math.abs(rawVal);
        }
      }
    }

    if (!Number.isFinite(amt) || amt <= 0) return;

    const cleanAmt = Number(amt.toFixed(2));
    const dateVal = colDate >= 0 ? normalizeDateString(cols[colDate], fallbackDate) : fallbackDate;
    const rawCat = colCategory >= 0 ? cols[colCategory] : "";
    const { category: detectedCat, autoDetected } = autoCategorizeExpense(rawTitle, rawCat);
    const freqRaw = colFreq >= 0 ? cols[colFreq] : "";
    const cleanFreq = FREQUENCIES.find((f) => f.toLowerCase() === String(freqRaw || "").toLowerCase()) || "One-time";
    const cleanTitle = rawTitle.replace(/^"|"$/g, "").trim() || "Bank Entry";

    const dupKey = `${cleanTitle.toLowerCase()}|${cleanAmt.toFixed(2)}|${dateVal}`;
    const isDuplicate = existingKeys.has(dupKey);

    parsed.push({
      key: `${idx}-${dateVal}-${cleanAmt}`,
      title: cleanTitle,
      amount: cleanAmt,
      category: detectedCat,
      autoDetected,
      date: dateVal,
      frequency: cleanFreq,
      isDuplicate,
      selected: !isDuplicate,
    });
  });

  return { fileName, rows: parsed, skippedCredits };
}

function formatShortMonth(ym) {
  const [y, m] = ym.split("-").map(Number);
  if (!y || !m) return ym;
  return new Date(y, m - 1, 1).toLocaleDateString("en-US", { month: "short", year: "numeric" });
}

function useCountUp(target, duration = 850) {
  const [value, setValue] = useState(0);
  const shownRef = useRef(0);
  useEffect(() => {
    const reduceMotion =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const from = shownRef.current;
    if (reduceMotion || from === target) {
      shownRef.current = target;
      setValue(target);
      return;
    }
    let raf;
    const start = performance.now();
    const tick = (now) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      const v = from + (target - from) * eased;
      shownRef.current = v;
      setValue(v);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return value;
}

function ProgressRing({ pct, size = 86, stroke = 8, over = false, children }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(1, pct));
  return (
    <div className="ring-wrap" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="ring-svg">
        <circle cx={size / 2} cy={size / 2} r={r} className="ring-track" strokeWidth={stroke} fill="none" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          className={`ring-fill ${over ? "over" : ""}`}
          strokeWidth={stroke}
          fill="none"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - clamped)}
          strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <div className="ring-center">{children}</div>
    </div>
  );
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
  const todayStr = useMemo(() => new Date(nowTs).toISOString().slice(0, 10), [nowTs]);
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

  const [coords, setCoords] = useState(() => readStoredCoords());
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

  // Resolve location via IP geolocation & optional browser geolocation, then sync Open-Meteo weather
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

    loadLocationAndWeather(coords);
    if (typeof navigator !== "undefined" && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          if (!cancelled) {
            loadLocationAndWeather({ lat: pos.coords.latitude, lon: pos.coords.longitude });
          }
        },
        () => { },
        { timeout: 6000, maximumAge: 600000 }
      );
    }

    const weatherPoll = setInterval(() => {
      if (coords) loadLocationAndWeather(coords);
    }, 600000);

    return () => {
      cancelled = true;
      clearInterval(weatherPoll);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggleTheme = () => {
    setThemeMode(darkMode ? "light" : "dark");
  };

  // Financial State (lazily seeded from local cache)
  const [expenses, setExpenses] = useState(() => {
    const c = readCache(readStoredUser()?.id);
    return Array.isArray(c.expenses) ? c.expenses : [];
  });
  const [bills, setBills] = useState(() => {
    const c = readCache(readStoredUser()?.id);
    return Array.isArray(c.bills) ? c.bills : [];
  });
  const [budgets, setBudgets] = useState(() => {
    const c = readCache(readStoredUser()?.id);
    return c.budgets && typeof c.budgets === "object" ? { ...DEFAULT_BUDGETS, ...c.budgets } : DEFAULT_BUDGETS;
  });
  const [monthlyIncome, setMonthlyIncome] = useState(() => {
    const c = readCache(readStoredUser()?.id);
    return typeof c.monthlyIncome === "number" ? c.monthlyIncome : 0;
  });
  const [savingsGoal, setSavingsGoal] = useState(() => {
    const c = readCache(readStoredUser()?.id);
    return typeof c.savingsGoal === "number" ? c.savingsGoal : 0;
  });

  // Navigation & Filters
  const [activeTab, setActiveTab] = useState("overview");
  const [monthFilter, setMonthFilter] = useState(currentMonthStr);
  const [chartView, setChartView] = useState("daily");
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [typeFilter, setTypeFilter] = useState("All");
  const [sortBy, setSortBy] = useState("newest");
  const [selectedHeatDay, setSelectedHeatDay] = useState(null);

  // Quick Add & Add Modal Form
  const [quickAmount, setQuickAmount] = useState("");
  const [quickTitle, setQuickTitle] = useState("");
  const [quickCategory, setQuickCategory] = useState("Food");
  const [quickFreq, setQuickFreq] = useState("One-time");

  const [showAddModal, setShowAddModal] = useState(false);
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("Food");
  const [date, setDate] = useState(todayStr);
  const [frequency, setFrequency] = useState("One-time");

  // Inline Edit
  const [editingId, setEditingId] = useState(null);
  const [editTitle, setEditTitle] = useState("");
  const [editAmount, setEditAmount] = useState("");
  const [editCategory, setEditCategory] = useState("Food");
  const [editDate, setEditDate] = useState("");
  const [editFreq, setEditFreq] = useState("One-time");

  // Bills Form
  const [billTitle, setBillTitle] = useState("");
  const [billAmount, setBillAmount] = useState("");
  const [billDue, setBillDue] = useState(todayStr);

  // Cashflow Lab Simulator
  const [simTrimPct, setSimTrimPct] = useState(15);
  const [simExtraSave, setSimExtraSave] = useState(0);
  const [simMonths, setSimMonths] = useState(12);

  // Month-End Wrapped & Smart CSV Import Preview
  const [showWrappedModal, setShowWrappedModal] = useState(false);
  const [wrappedMonth, setWrappedMonth] = useState(currentMonthStr);
  const [csvPreview, setCsvPreview] = useState(null);
  const [csvImporting, setCsvImporting] = useState(false);

  // Messages & Undo
  const [error, setError] = useState("");
  const [statusMsg, setStatusMsg] = useState("");
  const [lastDeleted, setLastDeleted] = useState(null);
  const undoTimerRef = useRef(null);

  const hydrateCacheForUser = (userId) => {
    const c = readCache(userId);
    setExpenses(Array.isArray(c.expenses) ? c.expenses : []);
    setBills(Array.isArray(c.bills) ? c.bills : []);
    setBudgets(c.budgets && typeof c.budgets === "object" ? { ...DEFAULT_BUDGETS, ...c.budgets } : DEFAULT_BUDGETS);
    setMonthlyIncome(typeof c.monthlyIncome === "number" ? c.monthlyIncome : 0);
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
        const nextBills = (data.bills || []).map((b) => ({
          ...b,
          dueDate: b.dueDate || b.due_date || todayStr,
          paid: Boolean(b.paid),
        }));
        const nextIncome = Number(data.settings?.monthly_income || 0);
        const nextGoal = Number(data.settings?.savings_goal || 0);

        const nextBudgets = { ...DEFAULT_BUDGETS };
        if (Array.isArray(data.budgets)) {
          data.budgets.forEach((b) => {
            if (b.category && Number.isFinite(Number(b.limit_amount))) {
              nextBudgets[b.category] = Number(b.limit_amount);
            }
          });
        }

        setExpenses(nextExpenses);
        setBills(nextBills);
        setMonthlyIncome(nextIncome);
        setSavingsGoal(nextGoal);
        setBudgets(nextBudgets);

        writeCache(user.id, {
          expenses: nextExpenses,
          bills: nextBills,
          budgets: nextBudgets,
          monthlyIncome: nextIncome,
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

  // Persist guest cache whenever financial state updates
  useEffect(() => {
    if (!user) return;
    writeCache(user.id, { expenses, bills, budgets, monthlyIncome, savingsGoal });
  }, [user, expenses, bills, budgets, monthlyIncome, savingsGoal]);

  // Debounced sync of monthlyIncome & savingsGoal to D1
  const settingsSyncTimer = useRef(null);
  const syncSettingsRemote = useCallback(
    (incomeVal, goalVal) => {
      if (!authToken || !user || user.id === "guest") return;
      clearTimeout(settingsSyncTimer.current);
      settingsSyncTimer.current = setTimeout(async () => {
        try {
          await fetch(`${API_URL}/settings`, {
            method: "PUT",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${authToken}`,
            },
            body: JSON.stringify({ monthly_income: incomeVal, savings_goal: goalVal, opening_balance: 0 }),
          });
        } catch {
          // cached locally
        }
      }, 450);
    },
    [authToken, user]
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
    localStorage.removeItem("cf_jwt");
    localStorage.removeItem("cf_user");
    setAuthToken(null);
    setUser(null);
    setExpenses([]);
    setBills([]);
    setBudgets(DEFAULT_BUDGETS);
    setMonthlyIncome(0);
    setSavingsGoal(0);
    setLastDeleted(null);
    setError("");
    setStatusMsg("");
    setActiveTab("overview");
  };

  // CRUD: Expenses
  const doAddExpense = async (cleanTitle, num, cat, d, freq) => {
    const tempId = Date.now() + Math.random();
    const newExp = { id: tempId, title: cleanTitle, amount: num, category: cat, date: d, frequency: freq || "One-time" };
    setExpenses((prev) => [newExp, ...prev]);

    if (!authToken || user?.id === "guest") return;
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
      if (res.ok) {
        const data = await res.json();
        if (data.id) {
          setExpenses((prev) => prev.map((e) => (e.id === tempId ? { ...e, id: data.id } : e)));
        }
      }
    } catch {
      setError("Saved locally; cloud sync will retry later.");
    }
  };

  const handleQuickAdd = (e) => {
    e.preventDefault();
    const num = Number(quickAmount);
    const cleanTitle = quickTitle.trim() || `${quickCategory} expense`;
    if (!Number.isFinite(num) || num <= 0) {
      setError("Enter a positive amount to add an expense.");
      return;
    }
    setError("");
    doAddExpense(cleanTitle, num, quickCategory, todayStr, quickFreq);
    setQuickAmount("");
    setQuickTitle("");
  };

  const handleAddModalSubmit = (e) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    const num = Number(amount);
    if (!cleanTitle) {
      setError("Add a title first.");
      return;
    }
    if (!Number.isFinite(num) || num <= 0) {
      setError("Amount must be greater than zero.");
      return;
    }
    setError("");
    doAddExpense(cleanTitle, num, category, date, frequency);
    setTitle("");
    setAmount("");
    setFrequency("One-time");
    setShowAddModal(false);
  };

  const deleteExpense = async (id) => {
    const found = expenses.find((e) => e.id === id);
    if (!found) return;
    setExpenses((prev) => prev.filter((e) => e.id !== id));
    setLastDeleted(found);
    clearTimeout(undoTimerRef.current);
    undoTimerRef.current = setTimeout(() => setLastDeleted(null), 6500);

    if (!authToken || user?.id === "guest") return;
    try {
      await fetch(`${API_URL}/expenses/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${authToken}` },
      });
    } catch {
      // already removed optimistically
    }
  };

  const undoDelete = () => {
    if (!lastDeleted) return;
    clearTimeout(undoTimerRef.current);
    doAddExpense(lastDeleted.title, lastDeleted.amount, lastDeleted.category, lastDeleted.date, lastDeleted.frequency);
    setLastDeleted(null);
  };

  const startEdit = (e) => {
    setEditingId(e.id);
    setEditTitle(e.title || "");
    setEditAmount(String(e.amount ?? ""));
    setEditCategory(e.category || "Other");
    setEditDate(e.date || todayStr);
    setEditFreq(e.frequency || "One-time");
  };

  const saveEdit = async (id) => {
    const cleanTitle = editTitle.trim();
    const num = Number(editAmount);
    if (!cleanTitle || !Number.isFinite(num) || num <= 0) {
      setError("Title and positive amount are required.");
      return;
    }
    setError("");
    setExpenses((prev) =>
      prev.map((row) =>
        row.id === id
          ? { ...row, title: cleanTitle, amount: num, category: editCategory, date: editDate, frequency: editFreq }
          : row
      )
    );
    setEditingId(null);

    if (!authToken || user?.id === "guest") return;
    try {
      await fetch(`${API_URL}/expenses/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          title: cleanTitle,
          amount: num,
          category: editCategory,
          date: editDate,
          frequency: editFreq,
        }),
      });
    } catch {
      setError("Updated locally; cloud sync pending.");
    }
  };

  // Budgets & Bills
  const updateBudgetLimit = async (cat, rawVal) => {
    const val = Math.max(0, Number(rawVal) || 0);
    setBudgets((prev) => ({ ...prev, [cat]: val }));
    if (!authToken || user?.id === "guest") return;
    try {
      await fetch(`${API_URL}/budgets`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ category: cat, limit_amount: val }),
      });
    } catch {
      // kept in cache
    }
  };

  const addBill = async (e) => {
    e.preventDefault();
    const clean = billTitle.trim();
    const num = Number(billAmount);
    if (!clean || !Number.isFinite(num) || num <= 0) return;
    const tempId = Date.now() + Math.random();
    const nextBill = { id: tempId, title: clean, amount: num, dueDate: billDue, paid: false };
    setBills((prev) => [...prev, nextBill].sort((a, b) => (a.dueDate || "").localeCompare(b.dueDate || "")));
    setBillTitle("");
    setBillAmount("");

    if (!authToken || user?.id === "guest") return;
    try {
      const res = await fetch(`${API_URL}/bills`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ title: clean, amount: num, due_date: billDue, paid: false }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.id) {
          setBills((prev) => prev.map((b) => (b.id === tempId ? { ...b, id: data.id } : b)));
        }
      }
    } catch {
      // cached
    }
  };

  const toggleBillPaid = async (bill) => {
    const nextPaid = !bill.paid;
    setBills((prev) => prev.map((b) => (b.id === bill.id ? { ...b, paid: nextPaid } : b)));
    if (!authToken || user?.id === "guest") return;
    try {
      await fetch(`${API_URL}/bills/${bill.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ paid: nextPaid }),
      });
    } catch {
      // cached
    }
  };

  const deleteBill = async (id) => {
    setBills((prev) => prev.filter((b) => b.id !== id));
    if (!authToken || user?.id === "guest") return;
    try {
      await fetch(`${API_URL}/bills/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${authToken}` },
      });
    } catch {
      // cached
    }
  };

  const recordBillAsExpense = async (bill) => {
    await doAddExpense(bill.title, Number(bill.amount), "Housing", todayStr, "Monthly");
    if (!bill.paid) await toggleBillPaid(bill);
    setStatusMsg(`Logged "${bill.title}" (${currencySymbol}${Number(bill.amount).toFixed(2)}) into expenses.`);
  };

  // Smart Bank CSV Import & Export
  const importCSV = async (ev) => {
    const file = ev.target.files && ev.target.files[0];
    if (!file) return;
    const text = await file.text();
    ev.target.value = "";

    const parsed = parseBankCSV(text, expenses, todayStr, file.name);
    if (!parsed.rows || parsed.rows.length === 0) {
      setError("No valid expense rows found in that CSV file.");
      return;
    }
    setError("");
    setCsvPreview(parsed);
  };

  const toggleCsvRow = (key) => {
    setCsvPreview((prev) =>
      prev
        ? { ...prev, rows: prev.rows.map((r) => (r.key === key ? { ...r, selected: !r.selected } : r)) }
        : null
    );
  };

  const updateCsvRowCategory = (key, cat) => {
    setCsvPreview((prev) =>
      prev
        ? { ...prev, rows: prev.rows.map((r) => (r.key === key ? { ...r, category: cat, autoDetected: false } : r)) }
        : null
    );
  };

  const commitCsvImport = async () => {
    if (!csvPreview) return;
    const toImport = csvPreview.rows.filter((r) => r.selected);
    if (toImport.length === 0) {
      setCsvPreview(null);
      return;
    }
    setCsvImporting(true);
    try {
      for (const r of toImport) {
        await doAddExpense(r.title, r.amount, r.category, r.date, r.frequency);
      }
      setStatusMsg(`Imported ${toImport.length} bank transactions from ${csvPreview.fileName}.`);
      setCsvPreview(null);
    } finally {
      setCsvImporting(false);
    }
  };

  const exportCSV = () => {
    const header = "Title,Amount,Category,Date,Frequency\n";
    const rows = expenses
      .map((e) => `"${(e.title || "").replace(/"/g, '""')}",${e.amount},${e.category},${e.date},${e.frequency || "One-time"}`)
      .join("\n");
    const blob = new Blob([header + rows], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `money-dashboard-${todayStr}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const backupJSON = () => {
    const payload = { exportedAt: new Date().toISOString(), currency, monthlyIncome, savingsGoal, budgets, bills, expenses };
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
      if (e.date && e.date.length >= 7) set.add(e.date.slice(0, 7));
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
    return expenses.filter((e) => e.date?.startsWith(monthFilter));
  }, [expenses, monthFilter]);

  const total = useMemo(() => monthExpenses.reduce((s, e) => s + Number(e.amount || 0), 0), [monthExpenses]);
  const balance = monthlyIncome - total;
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

  const overBudgetCats = useMemo(
    () =>
      CATEGORIES.filter((c) => {
        const spent = byCategory.find((x) => x.name === c)?.value || 0;
        const limit = budgets[c] || 0;
        return limit > 0 && spent > limit;
      }),
    [byCategory, budgets]
  );

  // Daily Cumulative Burn vs Pace
  const dailySeries = useMemo(() => {
    const targetMonth = activeMonth;
    const perDay = {};
    expenses
      .filter((e) => e.date?.startsWith(targetMonth))
      .forEach((e) => {
        const day = Number(e.date.slice(8, 10));
        if (day >= 1 && day <= daysInMonth) {
          perDay[day] = (perDay[day] || 0) + Number(e.amount || 0);
        }
      });

    let running = 0;
    const list = [];
    const capDay = targetMonth === currentMonthStr ? daysPassed : daysInMonth;
    const dailyPace = monthlyIncome > 0 ? monthlyIncome / daysInMonth : 0;
    for (let d = 1; d <= capDay; d++) {
      running += perDay[d] || 0;
      list.push({
        label: `${targetMonth.slice(5)}/${d}`,
        Spent: Number(running.toFixed(2)),
        Pace: Number((dailyPace * d).toFixed(2)),
      });
    }
    return list;
  }, [expenses, activeMonth, daysInMonth, daysPassed, currentMonthStr, monthlyIncome]);

  // 6-Month Cashflow
  const sixMonthSeries = useMemo(() => {
    const [cy, cm] = currentMonthStr.split("-").map(Number);
    const rows = [];
    for (let offset = 5; offset >= 0; offset--) {
      const d = new Date(cy, cm - 1 - offset, 1);
      const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const spent = expenses
        .filter((e) => e.date?.startsWith(ym))
        .reduce((s, e) => s + Number(e.amount || 0), 0);
      rows.push({
        label: d.toLocaleDateString("en-US", { month: "short" }),
        Spent: Number(spent.toFixed(2)),
        Income: monthlyIncome,
      });
    }
    return rows;
  }, [expenses, currentMonthStr, monthlyIncome]);

  const isFixedExpense = (e) => e.frequency && e.frequency !== "One-time";

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = monthExpenses.filter((e) => {
      if (q && !(e.title || "").toLowerCase().includes(q) && !(e.category || "").toLowerCase().includes(q)) return false;
      if (categoryFilter !== "All" && e.category !== categoryFilter) return false;
      if (typeFilter === "Fixed" && !isFixedExpense(e)) return false;
      if (typeFilter === "Flexible" && isFixedExpense(e)) return false;
      if (selectedHeatDay && !e.date?.startsWith(`${activeMonth}-${String(selectedHeatDay).padStart(2, "0")}`)) {
        return false;
      }
      return true;
    });
    if (sortBy === "newest") list = [...list].sort((a, b) => (b.date || "").localeCompare(a.date || "") || b.id - a.id);
    if (sortBy === "oldest") list = [...list].sort((a, b) => (a.date || "").localeCompare(b.date || "") || a.id - b.id);
    if (sortBy === "highest") list = [...list].sort((a, b) => b.amount - a.amount);
    if (sortBy === "lowest") list = [...list].sort((a, b) => a.amount - b.amount);
    return list;
  }, [monthExpenses, search, categoryFilter, typeFilter, sortBy, selectedHeatDay, activeMonth]);

  const fixedList = useMemo(() => filtered.filter(isFixedExpense), [filtered]);
  const flexList = useMemo(() => filtered.filter((e) => !isFixedExpense(e)), [filtered]);
  const fixedTotal = useMemo(() => fixedList.reduce((s, e) => s + Number(e.amount || 0), 0), [fixedList]);
  const flexTotal = useMemo(() => flexList.reduce((s, e) => s + Number(e.amount || 0), 0), [flexList]);

  const safePerDay = useMemo(() => {
    if (monthlyIncome <= 0) return 0;
    const divisor = Math.max(1, daysLeft || daysInMonth);
    return Math.max(0, balance / divisor);
  }, [monthlyIncome, balance, daysLeft, daysInMonth]);

  const largestExpense = useMemo(() => {
    if (monthExpenses.length === 0) return null;
    return monthExpenses.reduce((max, e) => (Number(e.amount || 0) > Number(max.amount || 0) ? e : max), monthExpenses[0]);
  }, [monthExpenses]);

  const nextUnpaidBill = useMemo(() => {
    const unpaid = bills.filter((b) => !b.paid).sort((a, b) => (a.dueDate || "").localeCompare(b.dueDate || ""));
    return unpaid[0] || null;
  }, [bills]);

  const spotlightCatName = categoryFilter !== "All" ? categoryFilter : byCategory[0]?.name || null;
  const spotlightStats = useMemo(() => {
    if (!spotlightCatName) return null;
    const rows = monthExpenses.filter((e) => (e.category || "Other") === spotlightCatName);
    const sum = rows.reduce((s, e) => s + Number(e.amount || 0), 0);
    const limit = budgets[spotlightCatName] || 0;
    return {
      name: spotlightCatName,
      count: rows.length,
      sum,
      avg: rows.length > 0 ? sum / rows.length : 0,
      remaining: limit > 0 ? limit - sum : null,
    };
  }, [spotlightCatName, monthExpenses, budgets]);

  const avgFilteredAmount = useMemo(
    () => (filtered.length > 0 ? filtered.reduce((s, e) => s + Number(e.amount || 0), 0) / filtered.length : 0),
    [filtered]
  );

  const ledgerRatio = useMemo(() => {
    const sum = fixedTotal + flexTotal;
    const fixedPct = sum > 0 ? Math.round((fixedTotal / sum) * 100) : 0;
    return { fixedPct, flexPct: sum > 0 ? 100 - fixedPct : 0 };
  }, [fixedTotal, flexTotal]);

  const periodFlexTotal = useMemo(
    () => monthExpenses.filter((e) => !isFixedExpense(e)).reduce((s, e) => s + Number(e.amount || 0), 0),
    [monthExpenses]
  );

  const simMetrics = useMemo(() => {
    const baseNet = monthlyIncome - total;
    const freedFromFlex = periodFlexTotal * (simTrimPct / 100);
    const simNet = baseNet + freedFromFlex + simExtraSave;
    const gainPerMonth = freedFromFlex + simExtraSave;
    const series = [];
    for (let m = 1; m <= simMonths; m++) {
      series.push({
        label: `M${m}`,
        Baseline: Number((baseNet * m).toFixed(2)),
        Simulated: Number((simNet * m).toFixed(2)),
      });
    }
    const baseETA = savingsGoal > 0 && baseNet > 0 ? Math.ceil(savingsGoal / baseNet) : null;
    const simETA = savingsGoal > 0 && simNet > 0 ? Math.ceil(savingsGoal / simNet) : null;
    return {
      baseNet,
      freedFromFlex,
      simNet,
      gainPerMonth,
      projectedBaseline: baseNet * simMonths,
      projectedSimulated: simNet * simMonths,
      baseETA,
      simETA,
      series,
    };
  }, [monthlyIncome, total, periodFlexTotal, simTrimPct, simExtraSave, simMonths, savingsGoal]);

  // Animated KPIs
  const animatedIncome = useCountUp(monthlyIncome);
  const animatedTotal = useCountUp(total);
  const animatedBalance = useCountUp(balance);
  const animatedSavings = useCountUp(savings);
  const spentPct = monthlyIncome > 0 ? Math.min(total / monthlyIncome, 1) : 0;
  const rawSpentPct = monthlyIncome > 0 ? Math.round((total / monthlyIncome) * 100) : 0;
  const animatedSpentPct = useCountUp(spentPct);

  // Calendar Heatmap
  const heatmapData = useMemo(() => {
    const [hy, hm] = activeMonth.split("-").map(Number);
    const totalDays = hy && hm ? new Date(hy, hm, 0).getDate() : 30;
    const firstWeekday = hy && hm ? new Date(hy, hm - 1, 1).getDay() : 0;
    const dayTotals = {};
    expenses
      .filter((e) => e.date?.startsWith(activeMonth))
      .forEach((e) => {
        const d = Number(e.date.slice(8, 10));
        dayTotals[d] = (dayTotals[d] || 0) + Number(e.amount || 0);
      });
    return { totalDays, firstWeekday, dayTotals };
  }, [expenses, activeMonth]);

  const heatLevel = (amt) => (amt <= 0 ? 0 : amt < 25 ? 1 : amt < 75 ? 2 : amt < 160 ? 3 : 4);

  // Month-End Wrapped Calculations
  const activeWrappedMonth = wrappedMonth || activeMonth;

  const wrappedStats = useMemo(() => {
    const target = activeWrappedMonth;
    const [wy, wm] = target.split("-").map(Number);
    const prevY = wm === 1 ? wy - 1 : wy;
    const prevM = wm === 1 ? 12 : wm - 1;
    const prevYm = `${prevY}-${String(prevM).padStart(2, "0")}`;

    const currRows = expenses.filter((e) => e.date?.startsWith(target));
    const prevRows = expenses.filter((e) => e.date?.startsWith(prevYm));
    const currTotal = currRows.reduce((s, e) => s + Number(e.amount || 0), 0);
    const prevTotal = prevRows.reduce((s, e) => s + Number(e.amount || 0), 0);
    const deltaPct = prevTotal > 0 ? Math.round(((currTotal - prevTotal) / prevTotal) * 100) : null;

    const netSaved = monthlyIncome - currTotal;
    const savingsRate = monthlyIncome > 0 ? Math.round((netSaved / monthlyIncome) * 100) : null;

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
      if (e.date) dayTotals[e.date] = (dayTotals[e.date] || 0) + Number(e.amount || 0);
    });
    const spendDaysCount = Object.keys(dayTotals).length;
    const noSpendDays = Math.max(0, trackedDays - spendDaysCount);
    const peakEntry = Object.entries(dayTotals).sort((a, b) => b[1] - a[1])[0] || null;
    const peakDay = peakEntry ? { date: peakEntry[0], amount: peakEntry[1] } : null;

    let underBudgetCount = 0;
    let budgetedCount = 0;
    CATEGORIES.forEach((c) => {
      const limit = budgets[c] || 0;
      if (limit > 0) {
        budgetedCount++;
        if ((catMap[c] || 0) <= limit) underBudgetCount++;
      }
    });

    let verdict = `You logged ${currRows.length} entries in ${formatShortMonth(target)}.`;
    if (currRows.length === 0) {
      verdict = `No expenses logged yet for ${formatShortMonth(target)}. Import a bank CSV or quick-add an entry to generate insights.`;
    } else if (monthlyIncome > 0 && netSaved >= 0) {
      verdict = `Strong discipline — you kept ${currencySymbol}${netSaved.toFixed(0)} (${savingsRate}%) unspent with ${underBudgetCount}/${budgetedCount} categories on budget.`;
    } else if (monthlyIncome > 0 && netSaved < 0) {
      verdict = `Spending exceeded monthly income by ${currencySymbol}${Math.abs(netSaved).toFixed(0)}. Use Cashflow Lab to model next month's reset.`;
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
      underBudgetCount,
      budgetedCount,
      verdict,
    };
  }, [activeWrappedMonth, expenses, monthlyIncome, budgets, currentMonthStr, currentDayNum, currencySymbol]);

  const catColors = darkMode ? CAT_COLORS_DARK : CAT_COLORS_LIGHT;

  const renderLedgerRow = (e) => {
    if (editingId === e.id) {
      return (
        <div key={e.id} className="ledger-row">
          <div className="edit-inline">
            <input value={editTitle} onChange={(ev) => setEditTitle(ev.target.value)} aria-label="Edit title" />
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
            <input type="date" value={editDate} onChange={(ev) => setEditDate(ev.target.value)} aria-label="Edit date" />
            <div className="row-actions">
              <button type="button" className="row-icon-btn" onClick={() => saveEdit(e.id)} aria-label="Save changes">
                <Check size={14} />
              </button>
              <button type="button" className="row-icon