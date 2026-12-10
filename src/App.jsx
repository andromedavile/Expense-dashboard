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
  Settings,
  CloudRain,
  CloudSnow,
  Wind,
  Cloud,
  CloudLightning,
  MapPin,
  Sparkles,
} from "lucide-react";
import * as pdfjsLib from "pdfjs-dist";
import pdfWorkerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import { classifyMerchantWithLexicon, normalizeMerchantKey, LEXICON_WORD_COUNT } from "./englishCategoryLexicon.js";
import ThreeBackground from "./ThreeBackground.jsx";

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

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

const FIXED_EXPENSE_PRESETS = [
  { label: "Rent", value: "Monthly Rent" },
  { label: "Transportation", value: "Transportation" },
  { label: "Utilities", value: "Utilities & Hydro" },
  { label: "Internet", value: "Internet" },
  { label: "Phone", value: "Phone Plan" },
  { label: "Insurance", value: "Insurance" },
];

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

function readMerchantRules(userId) {
  try {
    const raw = localStorage.getItem(`cf_merchant_rules_${userId || "guest"}`);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

function writeMerchantRules(userId, rules) {
  try {
    localStorage.setItem(`cf_merchant_rules_${userId || "guest"}`, JSON.stringify(rules || {}));
  } catch {
    // ignore storage quota errors
  }
}

function autoCategorizeExpense(title, rawCategory, learnedRules = {}) {
  const cleanRaw = String(rawCategory || "").trim();
  const exact = CATEGORIES.find((c) => c.toLowerCase() === cleanRaw.toLowerCase());
  if (exact) return { category: exact, autoDetected: false, matchSource: "csv", matchedTerm: null };

  const merchantKey = normalizeMerchantKey(title);
  if (merchantKey && learnedRules && typeof learnedRules === "object") {
    const learnedCat = learnedRules[merchantKey];
    if (learnedCat && CATEGORIES.includes(learnedCat)) {
      return { category: learnedCat, autoDetected: true, matchSource: "learned", matchedTerm: merchantKey };
    }
  }

  const rawLower = cleanRaw.toLowerCase();
  if (rawLower.includes("grocer") || rawLower.includes("dining") || rawLower.includes("restaurant") || rawLower.includes("food")) {
    return { category: "Food", autoDetected: true, matchSource: "keyword", matchedTerm: cleanRaw };
  }
  if (rawLower.includes("travel") || rawLower.includes("auto") || rawLower.includes("gas") || rawLower.includes("transit") || rawLower.includes("transport")) {
    return { category: "Transport", autoDetected: true, matchSource: "keyword", matchedTerm: cleanRaw };
  }
  if (rawLower.includes("home") || rawLower.includes("util") || rawLower.includes("bill") || rawLower.includes("rent")) {
    return { category: "Housing", autoDetected: true, matchSource: "keyword", matchedTerm: cleanRaw };
  }
  if (rawLower.includes("entertain") || rawLower.includes("stream") || rawLower.includes("media")) {
    return { category: "Entertainment", autoDetected: true, matchSource: "keyword", matchedTerm: cleanRaw };
  }
  if (rawLower.includes("shop") || rawLower.includes("retail") || rawLower.includes("merch")) {
    return { category: "Shopping", autoDetected: true, matchSource: "keyword", matchedTerm: cleanRaw };
  }

  const lex = classifyMerchantWithLexicon(title);
  if (lex.category !== "Other") {
    return {
      category: lex.category,
      autoDetected: true,
      matchSource: "keyword",
      matchedTerm: lex.matchedTerm,
    };
  }
  return { category: "Other", autoDetected: false, matchSource: "none", matchedTerm: null };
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
    const yr = mdy[3].length === 2 ? `20${mdy[3]}` : mdy[3];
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

const FIXED_STOP_WORDS = new Set([
  "bill",
  "bills",
  "monthly",
  "payment",
  "pay",
  "fee",
  "fees",
  "plan",
  "fixed",
  "expense",
  "expenses",
  "the",
  "and",
  "for",
  "with",
  "my",
  "our",
  "of",
  "to",
]);

const FIXED_SYNONYM_GROUPS = [
  ["rent", "lease", "landlord", "apartment", "condo", "mortgage"],
  ["transportation", "transport", "transit", "presto", "ttc", "commute", "subway", "metropass", "bus", "uber", "lyft", "fuel", "gas", "esso", "shell", "petro"],
  ["utilities", "utility", "hydro", "electric", "enbridge", "water"],
  ["internet", "wifi", "fibre", "fiber", "rogers", "bell", "telus"],
  ["phone", "mobile", "cellular", "fido", "koodo", "virgin", "rogers", "bell", "telus"],
  ["insurance", "intact", "sonnet", "geico", "allstate"],
  ["gym", "fitness", "goodlife", "equinox", "planet"],
  ["parking", "impark", "greenp"],
];

function extractFixedKeywords(fixedTitle) {
  const rawWords = String(fixedTitle || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
  const meaningful = rawWords.filter((w) => w.length >= 3 && !FIXED_STOP_WORDS.has(w));
  const baseWords = meaningful.length > 0 ? meaningful : rawWords.filter((w) => w.length >= 2);

  const expanded = new Set(baseWords);
  baseWords.forEach((w) => {
    FIXED_SYNONYM_GROUPS.forEach((group) => {
      if (group.some((g) => g === w || (w.length >= 4 && (g.startsWith(w) || w.startsWith(g))))) {
        group.forEach((g) => expanded.add(g));
      }
    });
  });

  return Array.from(expanded);
}

function titleMatchesFixedExpense(expenseTitle, fixedTitle) {
  const keywords = extractFixedKeywords(fixedTitle);
  if (keywords.length === 0) return false;
  const cleaned = String(expenseTitle || "")
    .replace(/^\[[^\]]+\]\s*/, "")
    .toLowerCase();
  const tokens = cleaned.replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter(Boolean);
  return keywords.some((kw) =>
    tokens.some((t) => t === kw || (kw.length >= 4 && (t.startsWith(kw) || (kw.length >= 5 && t.includes(kw)))))
  );
}

function findMatchingExpenseForFixed(fixedTitle, expenseList) {
  if (!Array.isArray(expenseList) || expenseList.length === 0) return null;
  return expenseList.find((e) => titleMatchesFixedExpense(e?.title, fixedTitle)) || null;
}

function inferFixedExpenseCategory(fixedTitle, learnedRules = {}) {
  const { category } = autoCategorizeExpense(fixedTitle, "", learnedRules);
  if (category !== "Other") return category;
  return "Housing";
}

function parseBankCSV(text, existingExpenses, fallbackDate, fileName, fixedItems = [], learnedRules = {}) {
  const matrix = parseCSVMatrix(text);
  if (matrix.length === 0) return { fileName, sourceType: "csv", rows: [], skippedCredits: 0 };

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
      if (amt > 0) {
        skippedCredits++;
        return;
      }
      if (acctLower.includes("saving") && descLower.includes("transfer")) {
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
      const { category: detectedCat, autoDetected, matchSource, matchedTerm } = autoCategorizeExpense(description, "", learnedRules);
      const matchedFixed = fixedItems.find((b) => titleMatchesFixedExpense(taggedTitle, b.title));
      const dupKey = `${taggedTitle.toLowerCase()}|${cleanAmt.toFixed(2)}|${formattedDate}`;
      const isDuplicate = existingKeys.has(dupKey);

      parsed.push({
        key: `${idx}-${formattedDate}-${cleanAmt}`,
        title: taggedTitle,
        merchantKey: normalizeMerchantKey(taggedTitle),
        amount: cleanAmt,
        category: detectedCat,
        autoDetected,
        matchSource,
        matchedTerm,
        userEdited: false,
        matchedFixedTitle: matchedFixed ? matchedFixed.title : null,
        date: formattedDate,
        frequency: matchedFixed ? "Monthly" : "One-time",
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
        amt = Math.abs(rawVal);
      }
    }

    if (!Number.isFinite(amt) || amt <= 0) return;

    const cleanAmt = Number(amt.toFixed(2));
    const dateVal = colDate >= 0 ? normalizeDateString(cols[colDate], fallbackDate) : fallbackDate;
    const rawCat = colCategory >= 0 ? cols[colCategory] : "";
    const { category: detectedCat, autoDetected, matchSource, matchedTerm } = autoCategorizeExpense(rawTitle, rawCat, learnedRules);
    const freqRaw = colFreq >= 0 ? cols[colFreq] : "";
    const cleanFreq = FREQUENCIES.find((f) => f.toLowerCase() === String(freqRaw || "").toLowerCase()) || "One-time";
    const cleanTitle = rawTitle.replace(/^"|"$/g, "").trim() || "Bank Entry";
    const matchedFixed = fixedItems.find((b) => titleMatchesFixedExpense(cleanTitle, b.title));

    const dupKey = `${cleanTitle.toLowerCase()}|${cleanAmt.toFixed(2)}|${dateVal}`;
    const isDuplicate = existingKeys.has(dupKey);

    parsed.push({
      key: `${idx}-${dateVal}-${cleanAmt}`,
      title: cleanTitle,
      merchantKey: normalizeMerchantKey(cleanTitle),
      amount: cleanAmt,
      category: detectedCat,
      autoDetected,
      matchSource,
      matchedTerm,
      userEdited: false,
      matchedFixedTitle: matchedFixed ? matchedFixed.title : null,
      date: dateVal,
      frequency: matchedFixed && cleanFreq === "One-time" ? "Monthly" : cleanFreq,
      isDuplicate,
      selected: !isDuplicate,
    });
  });

  return { fileName, sourceType: "csv", rows: parsed, skippedCredits };
}

const PDF_MONTH_MAP = {
  jan: 1, january: 1,
  feb: 2, february: 2,
  mar: 3, march: 3,
  apr: 4, april: 4,
  may: 5,
  jun: 6, june: 6,
  jul: 7, july: 7,
  aug: 8, august: 8,
  sep: 9, sept: 9, september: 9,
  oct: 10, october: 10,
  nov: 11, november: 11,
  dec: 12, december: 12,
};

function parsePdfDateLead(lineText, defaultYear) {
  const s = String(lineText || "").trim();
  if (!s) return null;

  // YYYY-MM-DD or YYYY/MM/DD
  let m = s.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})(?:\s+(.*))?$/);
  if (m) {
    const mo = Number(m[2]);
    const dy = Number(m[3]);
    if (mo >= 1 && mo <= 12 && dy >= 1 && dy <= 31) {
      return {
        date: `${m[1]}-${String(mo).padStart(2, "0")}-${String(dy).padStart(2, "0")}`,
        rest: (m[4] || "").trim(),
      };
    }
  }

  // MM/DD/YYYY or DD/MM/YYYY
  m = s.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{2,4})(?:\s+(.*))?$/);
  if (m) {
    let p1 = Number(m[1]);
    let p2 = Number(m[2]);
    const yr = m[3].length === 2 ? `20${m[3]}` : m[3];
    if (p1 > 12 && p2 <= 12) {
      const tmp = p1;
      p1 = p2;
      p2 = tmp;
    }
    if (p1 >= 1 && p1 <= 12 && p2 >= 1 && p2 <= 31) {
      return {
        date: `${yr}-${String(p1).padStart(2, "0")}-${String(p2).padStart(2, "0")}`,
        rest: (m[4] || "").trim(),
      };
    }
  }

  // "Jan 15" / "Jan 15, 2026" / "JAN 05"
  m = s.match(/^([A-Za-z]{3,9})\s+(\d{1,2})(?:,?\s+(\d{4}))?(?:\s+(.*))?$/);
  if (m && PDF_MONTH_MAP[m[1].toLowerCase()]) {
    const mo = PDF_MONTH_MAP[m[1].toLowerCase()];
    const dy = Number(m[2]);
    const yr = m[3] || String(defaultYear);
    if (dy >= 1 && dy <= 31) {
      return {
        date: `${yr}-${String(mo).padStart(2, "0")}-${String(dy).padStart(2, "0")}`,
        rest: (m[4] || "").trim(),
      };
    }
  }

  // "15 Jan" / "15-Jan-2026" / "15JAN"
  m = s.match(/^(\d{1,2})[\s-]?([A-Za-z]{3,9})(?:[\s-,]+(\d{2,4}))?(?:\s+(.*))?$/);
  if (m && PDF_MONTH_MAP[m[2].toLowerCase()]) {
    const mo = PDF_MONTH_MAP[m[2].toLowerCase()];
    const dy = Number(m[1]);
    let yr = m[3] ? (m[3].length === 2 ? `20${m[3]}` : m[3]) : String(defaultYear);
    if (dy >= 1 && dy <= 31) {
      return {
        date: `${yr}-${String(mo).padStart(2, "0")}-${String(dy).padStart(2, "0")}`,
        rest: (m[4] || "").trim(),
      };
    }
  }

  // "01/15" or "01-15" (MM/DD without year)
  m = s.match(/^(\d{1,2})[-/](\d{1,2})(?:\s+(.*))?$/);
  if (m) {
    let p1 = Number(m[1]);
    let p2 = Number(m[2]);
    if (p1 > 12 && p2 <= 12) {
      const tmp = p1;
      p1 = p2;
      p2 = tmp;
    }
    if (p1 >= 1 && p1 <= 12 && p2 >= 1 && p2 <= 31) {
      return {
        date: `${defaultYear}-${String(p1).padStart(2, "0")}-${String(p2).padStart(2, "0")}`,
        rest: (m[3] || "").trim(),
      };
    }
  }

  return null;
}

const PDF_SKIP_LINE_RE =
  /\b(opening balance|previous balance|beginning balance|closing balance|ending balance|new balance|minimum payment|credit limit|available credit|total withdrawals|total deposits|total purchases|total payments|total debits|total credits|statement summary|account summary|continued on next page|page \d+ of \d+)\b/i;

const PDF_CREDIT_DESC_RE =
  /\b(payment\s*[-–]?\s*thank you|paiement\s*[-–]?\s*merci|direct deposit|payroll|salary|e-?transfer received|etransfer received|refund|cashback|interest earned|credit memo|rebate|deposit\b)\b/i;

const PDF_AMOUNT_TOKEN_RE = /(-|\+)?\s*(?:C\$|US\$|\$|€|£)?\s*\(?\d{1,3}(?:,\d{3})*\.\d{2}\)?(?:\s*(?:CR|DR|-))?/gi;

async function parseBankPDF(arrayBuffer, existingExpenses, fallbackDate, fileName, fixedItems = [], learnedRules = {}) {
  const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
  const pdf = await loadingTask.promise;

  let totalTextLen = 0;
  let detectedYear = Number((fallbackDate || "").slice(0, 4)) || new Date().getFullYear();
  const pageRowGroups = [];

  for (let p = 1; p <= pdf.numPages; p++) {
    const page = await pdf.getPage(p);
    const tc = await page.getTextContent();
    const rowBuckets = [];

    for (const item of tc.items || []) {
      const str = String(item.str || "").trim();
      if (!str) continue;
      totalTextLen += str.length;
      const x = Array.isArray(item.transform) ? item.transform[4] : 0;
      const y = Array.isArray(item.transform) ? item.transform[5] : 0;
      const width = Number(item.width || 0);

      // Detect statement year from header text
      const yrMatch = str.match(/\b(20\d{2})\b/);
      if (yrMatch) {
        const yNum = Number(yrMatch[1]);
        if (yNum >= 2015 && yNum <= 2035) detectedYear = yNum;
      }

      let bucket = rowBuckets.find((b) => Math.abs(b.y - y) <= 3.2);
      if (!bucket) {
        bucket = { y, items: [] };
        rowBuckets.push(bucket);
      }
      bucket.items.push({ str, x, y, width });
    }

    rowBuckets.sort((a, b) => b.y - a.y);
    rowBuckets.forEach((b) => b.items.sort((a, bItem) => a.x - bItem.x));
    pageRowGroups.push(rowBuckets);
  }

  if (totalTextLen < 25) {
    throw new Error(
      "This PDF has no selectable text (it looks like a scanned image). Please download a digital PDF or CSV statement from your bank."
    );
  }

  const existingKeys = new Set(
    existingExpenses.map((e) => `${(e.title || "").trim().toLowerCase()}|${Number(e.amount || 0).toFixed(2)}|${e.date}`)
  );

  const parsed = [];
  let skippedCredits = 0;

  pageRowGroups.forEach((rows, pageIdx) => {
    let colDebitX = null;
    let colCreditX = null;
    let colBalanceX = null;
    let colDescX = null;
    let prevRowRef = null;

    rows.forEach((row, rowIdx) => {
      const lineText = row.items.map((it) => it.str).join(" ").replace(/\s+/g, " ").trim();
      if (!lineText) return;

      // Detect table header column X coordinates on this page
      const lowerLine = lineText.toLowerCase();
      if (
        (lowerLine.includes("date") || lowerLine.includes("posted")) &&
        (lowerLine.includes("description") || lowerLine.includes("details") || lowerLine.includes("particulars") || lowerLine.includes("transaction"))
      ) {
        row.items.forEach((it) => {
          const t = it.str.toLowerCase();
          if (t.includes("description") || t.includes("details") || t.includes("particulars")) colDescX = it.x;
          else if (t.includes("withdraw") || t.includes("debit") || t.includes("charge") || t.includes("outflow")) colDebitX = it.x;
          else if (t.includes("deposit") || t.includes("credit") || t.includes("inflow")) colCreditX = it.x;
          else if (t.includes("balance")) colBalanceX = it.x;
        });
        prevRowRef = null;
        return;
      }

      if (PDF_SKIP_LINE_RE.test(lineText)) {
        prevRowRef = null;
        return;
      }

      const dateLead = parsePdfDateLead(lineText, detectedYear);
      if (!dateLead) {
        // Multi-line continuation text directly under a dated transaction
        const hasMoney = /\d+\.\d{2}/.test(lineText);
        if (
          prevRowRef &&
          !hasMoney &&
          lineText.length >= 3 &&
          lineText.length <= 72 &&
          !/^(page\s+\d+|statement|account\s+number|branch)/i.test(lineText)
        ) {
          const leftItemX = row.items[0]?.x ?? 0;
          if (colDescX === null || leftItemX >= colDescX - 35) {
            const combined = `${prevRowRef.title} ${lineText}`.replace(/\s+/g, " ").trim();
            prevRowRef.title = combined;
            prevRowRef.merchantKey = normalizeMerchantKey(combined);
            const recat = autoCategorizeExpense(combined, "", learnedRules);
            prevRowRef.category = recat.category;
            prevRowRef.autoDetected = recat.autoDetected;
            prevRowRef.matchSource = recat.matchSource;
            prevRowRef.matchedTerm = recat.matchedTerm;
            const matchedFixed = fixedItems.find((b) => titleMatchesFixedExpense(combined, b.title));
            prevRowRef.matchedFixedTitle = matchedFixed ? matchedFixed.title : null;
            prevRowRef.frequency = matchedFixed ? "Monthly" : "One-time";
            const dupKey = `${combined.toLowerCase()}|${prevRowRef.amount.toFixed(2)}|${prevRowRef.date}`;
            prevRowRef.isDuplicate = existingKeys.has(dupKey);
            prevRowRef.selected = !prevRowRef.isDuplicate;
          }
        }
        return;
      }

      // Extract amount tokens with their approximate X coordinate from row.items
      const amtTokens = [];
      row.items.forEach((it) => {
        const matches = [...it.str.matchAll(PDF_AMOUNT_TOKEN_RE)];
        matches.forEach((m) => {
          const rawTok = m[0].trim();
          const num = Math.abs(parseAmountValue(rawTok.replace(/\b(CR|DR)\b/gi, "")));
          if (Number.isFinite(num) && num > 0 && num < 1000000) {
            amtTokens.push({
              raw: rawTok,
              val: num,
              x: it.x + (m.index || 0) * 4,
              isCreditMark: /\bCR\b/i.test(rawTok),
              isExplicitNeg: rawTok.startsWith("-") || rawTok.endsWith("-") || /^\(.*\)$/.test(rawTok),
            });
          }
        });
      });

      if (amtTokens.length === 0) {
        prevRowRef = null;
        return;
      }

      // Identify transaction amount vs running balance vs credit
      let txToken = null;
      let isCreditRow = false;

      if (colDebitX !== null || colCreditX !== null) {
        // Column-aligned extraction
        const nonBalance = amtTokens.filter((tok) => {
          if (colBalanceX === null) return true;
          const distBal = Math.abs(tok.x - colBalanceX);
          const distDeb = colDebitX !== null ? Math.abs(tok.x - colDebitX) : Infinity;
          const distCred = colCreditX !== null ? Math.abs(tok.x - colCreditX) : Infinity;
          return distDeb < distBal || distCred < distBal;
        });

        const candidate = nonBalance.length > 0 ? nonBalance[0] : amtTokens.length >= 2 ? amtTokens[amtTokens.length - 2] : amtTokens[0];
        if (colCreditX !== null && colDebitX !== null) {
          const distDeb = Math.abs(candidate.x - colDebitX);
          const distCred = Math.abs(candidate.x - colCreditX);
          if (distCred + 12 < distDeb) {
            isCreditRow = true;
          }
        }
        txToken = candidate;
      } else {
        // Heuristic: if >= 2 trailing numeric columns exist on the line, rightmost is running balance
        txToken = amtTokens.length >= 2 ? amtTokens[amtTokens.length - 2] : amtTokens[0];
      }

      // Strip leading second posted date if statement prints two dates (e.g. "Jan 15  Jan 16  STARBUCKS  6.45")
      let descSource = dateLead.rest;
      const secondDate = parsePdfDateLead(descSource, detectedYear);
      if (secondDate && secondDate.rest) {
        descSource = secondDate.rest;
      }

      const cleanDesc = descSource
        .replace(PDF_AMOUNT_TOKEN_RE, " ")
        .replace(/\s+/g, " ")
        .trim();

      if (!cleanDesc || cleanDesc.length < 2) {
        prevRowRef = null;
        return;
      }

      if (isCreditRow || txToken.isCreditMark || PDF_CREDIT_DESC_RE.test(cleanDesc)) {
        skippedCredits++;
        prevRowRef = null;
        return;
      }

      const cleanAmt = Number(txToken.val.toFixed(2));
      const { category: detectedCat, autoDetected, matchSource, matchedTerm } = autoCategorizeExpense(cleanDesc, "", learnedRules);
      const matchedFixed = fixedItems.find((b) => titleMatchesFixedExpense(cleanDesc, b.title));
      const dupKey = `${cleanDesc.toLowerCase()}|${cleanAmt.toFixed(2)}|${dateLead.date}`;
      const isDuplicate = existingKeys.has(dupKey);

      const entry = {
        key: `pdf-${pageIdx}-${rowIdx}-${dateLead.date}-${cleanAmt}`,
        title: cleanDesc,
        merchantKey: normalizeMerchantKey(cleanDesc),
        amount: cleanAmt,
        category: detectedCat,
        autoDetected,
        matchSource,
        matchedTerm,
        userEdited: false,
        matchedFixedTitle: matchedFixed ? matchedFixed.title : null,
        date: dateLead.date,
        frequency: matchedFixed ? "Monthly" : "One-time",
        isDuplicate,
        selected: !isDuplicate,
      };
      parsed.push(entry);
      prevRowRef = entry;
    });
  });

  return { fileName, sourceType: "pdf", rows: parsed, skippedCredits };
}

function formatShortMonth(ym) {
  const [y, m] = ym.split("-").map(Number);
  if (!y || !m) return ym;
  return new Date(y, m - 1, 1).toLocaleDateString("en-US", { month: "short", year: "numeric" });
}

function useCountUp(target, duration = 700) {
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
  const [showSettingsModal, setShowSettingsModal] = useState(false);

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

    loadLocationAndWeather(coords);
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
  const [fixedExpenses, setFixedExpenses] = useState(() => {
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

  // Navigation & Filters (3 Tidy Tabs: overview | ledger | budgets)
  const [activeTab, setActiveTab] = useState("overview");
  const [monthFilter, setMonthFilter] = useState(currentMonthStr);
  const [chartView, setChartView] = useState("daily");
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [typeFilter, setTypeFilter] = useState("All");
  const [sortBy, setSortBy] = useState("newest");

  // Quick Add & Add Modal Form
  const [quickAmount, setQuickAmount] = useState("");
  const [quickTitle, setQuickTitle] = useState("");
  const [quickCategory, setQuickCategory] = useState("Food");
  const [quickCatTouched, setQuickCatTouched] = useState(false);
  const [quickAutoSource, setQuickAutoSource] = useState("");
  const [quickFreq, setQuickFreq] = useState("One-time");

  const [showAddModal, setShowAddModal] = useState(false);
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("Food");
  const [modalCatTouched, setModalCatTouched] = useState(false);
  const [modalAutoSource, setModalAutoSource] = useState("");
  const [date, setDate] = useState(todayStr);
  const [frequency, setFrequency] = useState("One-time");

  // Learned Merchant Category Rules (100% Free Browser Memory)
  const [merchantRules, setMerchantRules] = useState(() => readMerchantRules(readStoredUser()?.id));
  const [showLearnedRules, setShowLearnedRules] = useState(false);

  // Inline Edit
  const [editingId, setEditingId] = useState(null);
  const [editTitle, setEditTitle] = useState("");
  const [editAmount, setEditAmount] = useState("");
  const [editCategory, setEditCategory] = useState("Food");
  const [editDate, setEditDate] = useState("");
  const [editFreq, setEditFreq] = useState("One-time");

  // Monthly Fixed Expense Form
  const [fixedTitle, setFixedTitle] = useState("");
  const [fixedAmount, setFixedAmount] = useState("");
  const [fixedDue, setFixedDue] = useState(todayStr);
  const fixedAmountRef = useRef(null);

  // Month-End Wrapped & Smart Statement Import Preview (CSV & PDF)
  const [showWrappedModal, setShowWrappedModal] = useState(false);
  const [wrappedMonth, setWrappedMonth] = useState(currentMonthStr);
  const [csvPreview, setCsvPreview] = useState(null);
  const [csvImporting, setCsvImporting] = useState(false);
  const [statementReading, setStatementReading] = useState(false);

  // Notifications & Undo
  const [error, setError] = useState("");
  const [statusMsg, setStatusMsg] = useState("");
  const [lastDeleted, setLastDeleted] = useState(null);
  const undoTimerRef = useRef(null);

  const hydrateCacheForUser = (userId) => {
    const c = readCache(userId);
    setExpenses(Array.isArray(c.expenses) ? c.expenses : []);
    setFixedExpenses(Array.isArray(c.bills) ? c.bills : []);
    setBudgets(c.budgets && typeof c.budgets === "object" ? { ...DEFAULT_BUDGETS, ...c.budgets } : DEFAULT_BUDGETS);
    setMonthlyIncome(typeof c.monthlyIncome === "number" ? c.monthlyIncome : 0);
    setSavingsGoal(typeof c.savingsGoal === "number" ? c.savingsGoal : 0);
    setMerchantRules(readMerchantRules(userId));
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
        setFixedExpenses(nextFixed);
        setMonthlyIncome(nextIncome);
        setSavingsGoal(nextGoal);
        setBudgets(nextBudgets);

        writeCache(user.id, {
          expenses: nextExpenses,
          bills: nextFixed,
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

  // Persist local cache whenever financial state updates
  useEffect(() => {
    if (!user) return;
    writeCache(user.id, { expenses, bills: fixedExpenses, budgets, monthlyIncome, savingsGoal });
  }, [user, expenses, fixedExpenses, budgets, monthlyIncome, savingsGoal]);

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
    setFixedExpenses([]);
    setBudgets(DEFAULT_BUDGETS);
    setMonthlyIncome(0);
    setSavingsGoal(0);
    setLastDeleted(null);
    setMerchantRules({});
    setShowLearnedRules(false);
    setError("");
    setStatusMsg("");
    setShowSettingsModal(false);
    setActiveTab("overview");
  };

  // Auto-mark unpaid monthly fixed expenses as Paid when matching ledger or CSV titles arrive
  const autoMarkMatchingFixedPaid = useCallback(
    async (addedTitles) => {
      if (!Array.isArray(addedTitles) || addedTitles.length === 0) return [];
      const matched = fixedExpenses.filter(
        (b) => !b.paid && addedTitles.some((t) => titleMatchesFixedExpense(t, b.title))
      );
      if (matched.length === 0) return [];

      const matchedIds = new Set(matched.map((b) => b.id));
      setFixedExpenses((prev) => prev.map((b) => (matchedIds.has(b.id) ? { ...b, paid: true } : b)));

      if (authToken && user?.id !== "guest") {
        await Promise.allSettled(
          matched.map((b) =>
            fetch(`${API_URL}/bills/${b.id}`, {
              method: "PATCH",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${authToken}`,
              },
              body: JSON.stringify({ paid: true }),
            })
          )
        );
      }
      return matched;
    },
    [fixedExpenses, authToken, user]
  );

  // CRUD: Expenses
  const doAddExpense = async (cleanTitle, num, cat, d, freq, { skipAutoFixed = false } = {}) => {
    const tempId = Date.now() + Math.random();
    const newExp = { id: tempId, title: cleanTitle, amount: num, category: cat, date: d, frequency: freq || "One-time" };
    setExpenses((prev) => [newExp, ...prev]);

    if (!skipAutoFixed) {
      const matchedFixed = await autoMarkMatchingFixedPaid([cleanTitle]);
      if (matchedFixed.length > 0) {
        setStatusMsg(`Marked fixed expense ${matchedFixed.map((b) => b.title).join(", ")} as Paid.`);
      }
    }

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

  const learnMerchantCategory = useCallback(
    (rawTitle, cat) => {
      const mKey = normalizeMerchantKey(rawTitle);
      if (!mKey || !cat || !CATEGORIES.includes(cat) || cat === "Other") return;
      setMerchantRules((prev) => {
        if (prev[mKey] === cat) return prev;
        const next = { ...prev, [mKey]: cat };
        writeMerchantRules(user?.id, next);
        return next;
      });
    },
    [user]
  );

  const removeLearnedRule = (mKey) => {
    setMerchantRules((prev) => {
      const next = { ...prev };
      delete next[mKey];
      writeMerchantRules(user?.id, next);
      return next;
    });
  };

  const clearLearnedRules = () => {
    setMerchantRules({});
    writeMerchantRules(user?.id, {});
    setStatusMsg("Cleared saved merchant categorization rules.");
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
    if (quickCatTouched && quickTitle.trim()) {
      learnMerchantCategory(cleanTitle, quickCategory);
    }
    doAddExpense(cleanTitle, num, quickCategory, todayStr, quickFreq);
    setQuickAmount("");
    setQuickTitle("");
    setQuickCatTouched(false);
    setQuickAutoSource("");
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
    if (modalCatTouched) {
      learnMerchantCategory(cleanTitle, category);
    }
    doAddExpense(cleanTitle, num, category, date, frequency);
    setTitle("");
    setAmount("");
    setFrequency("One-time");
    setModalCatTouched(false);
    setModalAutoSource("");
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
    const existingRow = expenses.find((row) => row.id === id);
    if (existingRow && existingRow.category !== editCategory && editCategory !== "Other") {
      learnMerchantCategory(cleanTitle, editCategory);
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

    const matchedFixed = await autoMarkMatchingFixedPaid([cleanTitle]);
    if (matchedFixed.length > 0) {
      setStatusMsg(`Marked fixed expense ${matchedFixed.map((b) => b.title).join(", ")} as Paid.`);
    }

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

  // Category Budgets & Monthly Fixed Expenses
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

  const addFixedExpense = async (e) => {
    e.preventDefault();
    const clean = fixedTitle.trim();
    const num = Number(fixedAmount);
    if (!clean || !Number.isFinite(num) || num <= 0) return;

    const scopedExpenses = monthFilter === "All" ? expenses : expenses.filter((row) => row.date?.startsWith(monthFilter));
    const existingMatch = findMatchingExpenseForFixed(clean, scopedExpenses);
    const initiallyPaid = Boolean(existingMatch);
    const tempId = Date.now() + Math.random();
    const nextItem = { id: tempId, title: clean, amount: num, dueDate: fixedDue, paid: initiallyPaid };
    setFixedExpenses((prev) => [...prev, nextItem].sort((a, b) => (a.dueDate || "").localeCompare(b.dueDate || "")));
    setFixedTitle("");
    setFixedAmount("");

    if (initiallyPaid) {
      setStatusMsg(`Added "${clean}" as Paid (matched "${existingMatch.title}").`);
    }

    if (!authToken || user?.id === "guest") return;
    try {
      const res = await fetch(`${API_URL}/bills`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ title: clean, amount: num, due_date: fixedDue, paid: initiallyPaid }),
      });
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

  const toggleFixedPaid = async (item) => {
    const nextPaid = !item.paid;
    setFixedExpenses((prev) => prev.map((b) => (b.id === item.id ? { ...b, paid: nextPaid } : b)));
    if (!authToken || user?.id === "guest") return;
    try {
      await fetch(`${API_URL}/bills/${item.id}`, {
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

  const deleteFixedExpense = async (id) => {
    setFixedExpenses((prev) => prev.filter((b) => b.id !== id));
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

  const recordFixedAsExpense = async (item) => {
    const inferredCat = inferFixedExpenseCategory(item.title, merchantRules);
    await doAddExpense(item.title, Number(item.amount), inferredCat, todayStr, "Monthly", { skipAutoFixed: true });
    if (!item.paid) await toggleFixedPaid(item);
    setStatusMsg(`Logged "${item.title}" (${currencySymbol}${Number(item.amount).toFixed(2)}) into ${inferredCat}.`);
  };

  // Smart Bank Statement Import (CSV & PDF, 100% Free Client-Side) & Export
  const importStatementFile = async (ev) => {
    const file = ev.target.files && ev.target.files[0];
    if (!file) return;
    ev.target.value = "";
    setError("");
    setStatementReading(true);

    try {
      const lowerName = (file.name || "").toLowerCase();
      const isPdf = lowerName.endsWith(".pdf") || file.type === "application/pdf";
      let parsed;
      if (isPdf) {
        const buffer = await file.arrayBuffer();
        parsed = await parseBankPDF(buffer, expenses, todayStr, file.name, fixedExpenses, merchantRules);
      } else {
        const text = await file.text();
        parsed = parseBankCSV(text, expenses, todayStr, file.name, fixedExpenses, merchantRules);
      }

      if (!parsed.rows || parsed.rows.length === 0) {
        setError(
          isPdf
            ? "No recognizable transaction rows found in that PDF statement. Try exporting CSV from your bank if this layout uses an unsupported scan format."
            : "No valid expense rows found in that CSV file."
        );
        return;
      }
      setShowSettingsModal(false);
      setCsvPreview(parsed);
    } catch (err) {
      setError(err?.message || "Could not read that bank statement file.");
    } finally {
      setStatementReading(false);
    }
  };

  const toggleCsvRow = (key) => {
    setCsvPreview((prev) =>
      prev
        ? { ...prev, rows: prev.rows.map((r) => (r.key === key ? { ...r, selected: !r.selected } : r)) }
        : null
    );
  };

  const updateCsvRowCategory = (key, cat) => {
    const targetRow = csvPreview?.rows?.find((r) => r.key === key);
    const mKey = targetRow?.merchantKey || (targetRow ? normalizeMerchantKey(targetRow.title) : "");
    if (mKey && cat !== "Other") {
      learnMerchantCategory(targetRow.title, cat);
    }
    setCsvPreview((prev) =>
      prev
        ? {
            ...prev,
            rows: prev.rows.map((r) => {
              if (r.key === key) {
                return {
                  ...r,
                  category: cat,
                  autoDetected: false,
                  matchSource: "manual",
                  userEdited: true,
                };
              }
              if (mKey && r.merchantKey === mKey && !r.userEdited && cat !== "Other") {
                return {
                  ...r,
                  category: cat,
                  autoDetected: true,
                  matchSource: "learned",
                };
              }
              return r;
            }),
          }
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
      const nextRules = { ...merchantRules };
      let rulesAdded = 0;

      for (const r of toImport) {
        if (r.userEdited && r.merchantKey && r.category !== "Other") {
          if (nextRules[r.merchantKey] !== r.category) {
            nextRules[r.merchantKey] = r.category;
            rulesAdded++;
          }
        }
        await doAddExpense(r.title, r.amount, r.category, r.date, r.frequency, { skipAutoFixed: true });
      }
      if (rulesAdded > 0) {
        setMerchantRules(nextRules);
        writeMerchantRules(user?.id, nextRules);
      }

      const matchedFixed = await autoMarkMatchingFixedPaid(toImport.map((r) => r.title));
      const matchedSuffix =
        matchedFixed.length > 0
          ? ` · Auto-marked paid: ${matchedFixed.map((b) => b.title).join(", ")}`
          : "";
      const ruleSuffix = rulesAdded > 0 ? ` · Remembered ${rulesAdded} merchant rule${rulesAdded === 1 ? "" : "s"}` : "";
      setStatusMsg(`Imported ${toImport.length} transactions from ${csvPreview.fileName}${matchedSuffix}${ruleSuffix}.`);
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
    const payload = {
      exportedAt: new Date().toISOString(),
      currency,
      monthlyIncome,
      savingsGoal,
      budgets,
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
      return true;
    });
    if (sortBy === "newest") list = [...list].sort((a, b) => (b.date || "").localeCompare(a.date || "") || b.id - a.id);
    if (sortBy === "oldest") list = [...list].sort((a, b) => (a.date || "").localeCompare(b.date || "") || a.id - b.id);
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
    if (monthlyIncome <= 0) return 0;
    const divisor = Math.max(1, daysLeft || daysInMonth);
    return Math.max(0, balance / divisor);
  }, [monthlyIncome, balance, daysLeft, daysInMonth]);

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

  // Animated KPIs
  const animatedIncome = useCountUp(monthlyIncome);
  const animatedTotal = useCountUp(total);
  const animatedBalance = useCountUp(balance);
  const animatedSavings = useCountUp(savings);
  const rawSpentPct = monthlyIncome > 0 ? Math.round((total / monthlyIncome) * 100) : 0;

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
      verdict = `Spending exceeded monthly income by ${currencySymbol}${Math.abs(netSaved).toFixed(0)}. Review limits in Fixed & Limits for next month.`;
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
  const fixedUnpaidCount = fixedExpenses.filter((b) => !b.paid).length;
  const fixedRemainingAmt = fixedExpenses
    .filter((b) => !b.paid)
    .reduce((s, b) => s + Number(b.amount || 0), 0);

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
              <button type="button" className="row-icon-btn" onClick={() => setEditingId(null)} aria-label="Cancel edit">
                <X size={14} />
              </button>
            </div>
          </div>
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
            <span className="mono">{e.date}</span>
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
                ? "Sign up to track expenses, monthly fixed costs, and budgets across devices."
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
      </div>
    );
  }

  // --- MAIN DASHBOARD ---
  return (
    <div className={`app ${darkMode ? "dark" : ""}`}>
      <ThreeBackground dark={darkMode} weather={activeWeather} />
      <div className="app-content">
        {/* Strict 3-Zone Top Bar with 3 Clean Tabs */}
        <nav className="topbar" aria-label="Primary navigation">
          <div className="brand-lockup">
            <img src="/favicon.svg?v=2" alt="" className="brand-icon" width="32" height="32" />
            <span className="brand-mark">
              Money <span className="brand-accent">Dashboard</span>
            </span>
          </div>

          <div className="nav-links" role="tablist">
            {[
              { id: "overview", label: "Overview" },
              { id: "ledger", label: "Ledger" },
              { id: "budgets", label: "Fixed & Limits" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={activeTab === tab.id}
                className={`nav-link ${activeTab === tab.id ? "active" : ""}`}
                onClick={() => setActiveTab(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="topbar-actions">
            <button type="button" onClick={() => setShowAddModal(true)}>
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
                  syncSettingsRemote(next, savingsGoal);
                }}
              />
            </label>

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
                  syncSettingsRemote(monthlyIncome, next);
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

        {statusMsg && (
          <div className="alert-banner" style={{ borderColor: "var(--good)", background: "var(--good-tint)", color: "var(--good)" }}>
            <div className="alert-left">
              <Check size={16} />
              <span>{statusMsg}</span>
            </div>
            <button type="button" className="icon-btn" onClick={() => setStatusMsg("")} aria-label="Dismiss notification" style={{ width: 28, height: 28 }}>
              <X size={14} />
            </button>
          </div>
        )}

        {(overBudgetCats.length > 0 || (balance < 0 && monthlyIncome > 0)) && expenses.length > 0 && (
          <div className={`alert-banner ${balance < 0 ? "danger" : ""}`}>
            <div className="alert-left">
              <AlertTriangle size={16} />
              <span>
                {overBudgetCats.length > 0 ? `Over monthly limit in ${overBudgetCats.join(", ")}. ` : ""}
                {balance < 0 ? `Spending exceeds income by ${currencySymbol}${Math.abs(balance).toFixed(2)}. ` : ""}
                {projected > monthlyIncome && monthlyIncome > 0 ? `Pace projects ${currencySymbol}${projected.toLocaleString()} by month end.` : ""}
              </span>
            </div>
            <button type="button" className="ghost-btn" onClick={() => setActiveTab("budgets")}>
              Review Limits
            </button>
          </div>
        )}

        {/* TAB 1: OVERVIEW */}
        {activeTab === "overview" && (
          <div key="overview" className="tab-stage">
            <div className="stats-grid">
              <div className="card stat">
                <div className="stat-top">
                  <span className="stat-label">Monthly Income</span>
                  <div className="stat-icon income">
                    <Wallet size={17} />
                  </div>
                </div>
                <strong>
                  {currencySymbol}
                  {animatedIncome.toFixed(2)}
                </strong>
                <span className="stat-note">
                  {monthlyIncome > 0 ? `${currencySymbol}${(monthlyIncome / daysInMonth).toFixed(2)} / day budget` : "Set income above"}
                </span>
              </div>

              <div className="card stat">
                <div className="stat-top">
                  <span className="stat-label">Total Spent</span>
                  <div className="stat-icon spent">
                    <TrendingDown size={17} />
                  </div>
                </div>
                <strong>
                  {currencySymbol}
                  {animatedTotal.toFixed(2)}
                </strong>
                {monthlyIncome > 0 && (
                  <div className="stat-meter" aria-hidden="true">
                    <div
                      className={`stat-meter-fill ${rawSpentPct > 100 ? "over" : rawSpentPct > 80 ? "warn" : ""}`}
                      style={{ width: `${Math.min(100, rawSpentPct)}%` }}
                    />
                  </div>
                )}
                <span className="stat-note">
                  {monthlyIncome > 0
                    ? `${rawSpentPct}% of income · ${monthExpenses.length} ${monthExpenses.length === 1 ? "entry" : "entries"}`
                    : `${monthExpenses.length} ${monthExpenses.length === 1 ? "entry" : "entries"} · ${currencySymbol}${dailyAvg.toFixed(2)} / day avg`}
                </span>
              </div>

              <div className="card stat">
                <div className="stat-top">
                  <span className="stat-label">Balance Left</span>
                  <div className="stat-icon balance">
                    <TrendingUp size={17} />
                  </div>
                </div>
                <strong className={balance < 0 ? "danger" : "good"}>
                  {currencySymbol}
                  {animatedBalance.toFixed(2)}
                </strong>
                <span className="stat-note">
                  {balance < 0
                    ? "Over monthly income"
                    : monthlyIncome > 0
                      ? `Safe ${currencySymbol}${safePerDay.toFixed(2)} / day`
                      : "Available funds"}
                </span>
              </div>

              <div className="card stat">
                <div className="stat-top">
                  <span className="stat-label">Savings</span>
                  <div className="stat-icon savings">
                    <PiggyBank size={17} />
                  </div>
                </div>
                <strong>
                  {currencySymbol}
                  {animatedSavings.toFixed(2)}
                </strong>
                <span className="stat-note">
                  {savingsGoal > 0 ? `${savingsPct}% of ${currencySymbol}${savingsGoal} goal` : "No goal set"}
                </span>
              </div>
            </div>

            <div className="card quick-add-card">
              <div className="card-head" style={{ marginBottom: 14 }}>
                <div>
                  <h2>
                    <Zap size={16} style={{ verticalAlign: "-2px", marginRight: 6, color: "var(--accent)" }} />
                    Quick Add Expense
                  </h2>
                </div>
                <span className="card-sub">Logs immediately for {todayStr}</span>
              </div>
              <form onSubmit={handleQuickAdd} className="quick-form">
                <input
                  type="number"
                  step="0.01"
                  value={quickAmount}
                  onChange={(e) => setQuickAmount(e.target.value)}
                  placeholder={`Amount (${currencySymbol})`}
                  required
                />
                <input
                  value={quickTitle}
                  onChange={(e) => {
                    const val = e.target.value;
                    setQuickTitle(val);
                    if (!val.trim()) {
                      setQuickCatTouched(false);
                      setQuickAutoSource("");
                    } else if (!quickCatTouched) {
                      const detected = autoCategorizeExpense(val, "", merchantRules);
                      if (detected.category !== "Other") {
                        setQuickCategory(detected.category);
                        setQuickAutoSource(detected.matchSource);
                      } else {
                        setQuickAutoSource("");
                      }
                    }
                  }}
                  placeholder="Description (e.g. Groceries, Rent, Tim Hortons)"
                />
                <select
                  value={quickCategory}
                  onChange={(e) => {
                    setQuickCategory(e.target.value);
                    setQuickCatTouched(true);
                    setQuickAutoSource("");
                  }}
                  title={
                    quickAutoSource === "learned"
                      ? "Matched from your saved merchant rules"
                      : quickAutoSource === "keyword"
                        ? "Auto-suggested from description"
                        : "Select category"
                  }
                >
                  {CATEGORIES.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
                <select value={quickFreq} onChange={(e) => setQuickFreq(e.target.value)}>
                  {FREQUENCIES.map((f) => (
                    <option key={f}>{f}</option>
                  ))}
                </select>
                <button type="submit">
                  <Plus size={16} />
                  <span>Add Entry</span>
                </button>
              </form>
            </div>

            <div className="charts-grid">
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
                    <p>Log your first expense or import a bank CSV to chart your cashflow pace.</p>
                    <button type="button" onClick={() => setShowAddModal(true)}>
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
                      {monthlyIncome > 0 && (
                        <Area
                          type="monotone"
                          dataKey={chartView === "daily" ? "Pace" : "Income"}
                          stroke={darkMode ? "#4ade80" : "#15803d"}
                          strokeDasharray="4 4"
                          strokeWidth={2}
                          fill="transparent"
                        />
                      )}
                      <Area
                        type="monotone"
                        dataKey="Spent"
                        stroke={darkMode ? "#dfc188" : "#9a7437"}
                        strokeWidth={2.5}
                        fill="url(#spentGrad)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                )}
              </div>

              <div className="card">
                <div className="card-head">
                  <div>
                    <h3>Category Mix</h3>
                    <span className="card-sub">Select a category to spotlight</span>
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
                          const pct = total > 0 ? Math.round((entry.value / total) * 100) : 0;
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
                        {spotlightStats.remaining !== null && (
                          <span className={`num ${spotlightStats.remaining < 0 ? "danger" : "good"}`}>
                            {spotlightStats.remaining >= 0
                              ? `${currencySymbol}${spotlightStats.remaining.toFixed(0)} left`
                              : `${currencySymbol}${Math.abs(spotlightStats.remaining).toFixed(0)} over`}
                          </span>
                        )}
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: LEDGER */}
        {activeTab === "ledger" && (
          <div key="ledger" className="tab-stage">
            <div className="card">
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
                <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                  <label
                    className="ghost-btn"
                    htmlFor="import-statement-input"
                    style={{ cursor: statementReading ? "wait" : "pointer", minHeight: 40, padding: "8px 16px", borderRadius: 10, display: "inline-flex", alignItems: "center", gap: 8, fontWeight: 600, fontSize: 13.5, opacity: statementReading ? 0.6 : 1 }}
                  >
                    <Upload size={15} />
                    <span>{statementReading ? "Reading Statement..." : "Import CSV / PDF"}</span>
                  </label>
                  <input id="import-statement-input" type="file" accept=".csv,.pdf" onChange={importStatementFile} disabled={statementReading} style={{ display: "none" }} />
                  <button type="button" onClick={() => setShowAddModal(true)}>
                    <Plus size={15} />
                    <span>New Expense</span>
                  </button>
                </div>
              </div>

              <div className="ledger-toolbar">
                <div className="search-box">
                  <Search size={15} />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search description, account, or category..."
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
                  <button type="button" onClick={() => setShowAddModal(true)}>
                    <Plus size={15} />
                    <span>Add Expense</span>
                  </button>
                </div>
              ) : (
                <div className="ledger-list">{filtered.map(renderLedgerRow)}</div>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: FIXED & LIMITS */}
        {activeTab === "budgets" && (
          <div key="budgets" className="tab-stage">
            <div className="two-col-grid">
              <div className="card">
                <div className="card-head">
                  <div>
                    <h2>Monthly Fixed Expenses</h2>
                    <span className="card-sub">
                      {fixedUnpaidCount} unpaid ·{" "}
                      <span className="num">
                        {currencySymbol}
                        {fixedRemainingAmt.toFixed(2)}
                      </span>{" "}
                      remaining · Auto-paid from ledger or statement
                    </span>
                  </div>
                </div>

                <div className="preset-strip" aria-label="Quick fixed expense presets">
                  {FIXED_EXPENSE_PRESETS.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      className="preset-btn"
                      onClick={() => {
                        setFixedTitle(preset.value);
                        fixedAmountRef.current?.focus();
                      }}
                    >
                      + {preset.label}
                    </button>
                  ))}
                </div>

                <form onSubmit={addFixedExpense} className="bill-form">
                  <input
                    value={fixedTitle}
                    onChange={(e) => setFixedTitle(e.target.value)}
                    placeholder="Fixed expense (e.g. Rent, Transportation, Hydro)"
                    required
                  />
                  <input
                    ref={fixedAmountRef}
                    type="number"
                    step="0.01"
                    value={fixedAmount}
                    onChange={(e) => setFixedAmount(e.target.value)}
                    placeholder={currencySymbol}
                    required
                  />
                  <input type="date" value={fixedDue} onChange={(e) => setFixedDue(e.target.value)} required />
                  <button type="submit">
                    <Plus size={15} />
                    <span>Add</span>
                  </button>
                </form>

                {fixedExpenses.length === 0 ? (
                  <div className="empty-state">
                    <p>
                      Add your recurring monthly fixed expenses like Rent, Transportation, Internet, or Utilities.
                      Matching words in your ledger or imported CSV / PDF statements will automatically mark them Paid.
                    </p>
                  </div>
                ) : (
                  <div>
                    {fixedExpenses.map((item) => {
                      const matchedExp = findMatchingExpenseForFixed(item.title, monthExpenses);
                      const isOverdue = !item.paid && item.dueDate < todayStr;
                      return (
                        <div key={item.id} className={`bill-row ${item.paid ? "paid" : ""}`}>
                          <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0 }}>
                            <button
                              type="button"
                              className={`bill-check ${item.paid ? "done" : ""}`}
                              onClick={() => toggleFixedPaid(item)}
                              aria-label={item.paid ? `Mark ${item.title} unpaid` : `Mark ${item.title} paid`}
                            >
                              {item.paid && <Check size={14} />}
                            </button>
                            <div style={{ minWidth: 0 }}>
                              <strong className="bill-title" style={{ display: "block", fontSize: 14 }}>
                                {item.title}
                              </strong>
                              <span
                                className="mono"
                                style={{
                                  fontSize: 12,
                                  color: item.paid ? "var(--good)" : isOverdue ? "var(--bad)" : "var(--ink-dim)",
                                }}
                              >
                                {item.paid
                                  ? matchedExp
                                    ? `Paid · Matched "${matchedExp.title}"`
                                    : `Paid · ${item.dueDate}`
                                  : matchedExp
                                    ? `Match found: "${matchedExp.title}"`
                                    : `Cycle ${item.dueDate} · ${isOverdue ? "Past due" : "Unpaid"}`}
                              </span>
                            </div>
                          </div>
                          <div className="row-actions">
                            <strong className="row-amount">
                              {currencySymbol}
                              {Number(item.amount).toFixed(2)}
                            </strong>
                            {!item.paid && (
                              <button
                                type="button"
                                className="ghost-btn"
                                style={{ minHeight: 34, padding: "4px 10px", fontSize: 12 }}
                                onClick={() => (matchedExp ? toggleFixedPaid(item) : recordFixedAsExpense(item))}
                              >
                                {matchedExp ? "Mark Paid" : "Log Paid"}
                              </button>
                            )}
                            <button type="button" className="row-icon-btn del" onClick={() => deleteFixedExpense(item.id)} aria-label={`Delete ${item.title}`}>
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="card">
                <div className="card-head">
                  <div>
                    <h2>Category Spending Limits</h2>
                    <span className="card-sub">Monthly spending caps per category</span>
                  </div>
                </div>
                <div>
                  {CATEGORIES.map((cat) => {
                    const spent = byCategory.find((x) => x.name === cat)?.value || 0;
                    const limit = budgets[cat] || 0;
                    const pct = limit > 0 ? Math.min(Math.round((spent / limit) * 100), 100) : 0;
                    const state = limit > 0 && spent > limit ? "over" : limit > 0 && spent >= limit * 0.8 ? "warn" : "ok";
                    return (
                      <div key={cat} className="budget-editor-row">
                        <div>
                          <strong style={{ display: "block", fontSize: 14 }}>{cat}</strong>
                          <span className={`num ${state === "over" ? "danger" : state === "warn" ? "warn" : "good"}`} style={{ fontSize: 12 }}>
                            {currencySymbol}
                            {spent.toFixed(0)} spent
                          </span>
                        </div>
                        <div>
                          <div className="budget-track">
                            <div className={`budget-fill ${state === "over" ? "over" : state === "warn" ? "warn" : ""}`} style={{ width: `${pct}%` }} />
                          </div>
                          <span className="budget-status-text">
                            {limit > 0 ? `${pct}% used${state === "over" ? " · Over limit" : state === "warn" ? " · Near cap" : ""}` : "No cap set"}
                          </span>
                        </div>
                        <input
                          type="number"
                          min="0"
                          step="10"
                          aria-label={`${cat} monthly budget`}
                          value={limit}
                          onChange={(e) => updateBudgetLimit(cat, e.target.value)}
                          className="mono"
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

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
                  <div style={{ position: "relative", maxWidth: 280 }}>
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
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
                  <div>
                    <label style={{ marginBottom: 2 }}>English Lexicon &amp; Learned Rules</label>
                    <span style={{ fontSize: 12, color: "var(--ink-dim)" }}>
                      {`${LEXICON_WORD_COUNT.toLocaleString()} built-in English spending terms · `}
                      {Object.keys(merchantRules).length === 0
                        ? "corrections during import or editing are saved here automatically."
                        : `${Object.keys(merchantRules).length} custom merchant rule${Object.keys(merchantRules).length === 1 ? "" : "s"} remembered`}
                    </span>
                  </div>
                  {Object.keys(merchantRules).length > 0 && (
                    <div style={{ display: "flex", gap: 8 }}>
                      <button
                        type="button"
                        className="ghost-btn"
                        style={{ minHeight: 32, padding: "4px 10px", fontSize: 12 }}
                        onClick={() => setShowLearnedRules((v) => !v)}
                      >
                        {showLearnedRules ? "Hide" : "Manage"}
                      </button>
                      <button
                        type="button"
                        className="danger-ghost-btn"
                        style={{ minHeight: 32, padding: "4px 10px", fontSize: 12 }}
                        onClick={clearLearnedRules}
                      >
                        Clear All
                      </button>
                    </div>
                  )}
                </div>

                {showLearnedRules && Object.keys(merchantRules).length > 0 && (
                  <div className="csv-preview-list" style={{ maxHeight: 160, marginTop: 10 }}>
                    {Object.entries(merchantRules).map(([mKey, mCat]) => (
                      <div
                        key={mKey}
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          padding: "7px 12px",
                          borderTop: "1px solid var(--stroke)",
                          fontSize: 12.5,
                        }}
                      >
                        <span style={{ fontWeight: 500, color: "var(--ink)" }}>{mKey}</span>
                        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                          <span style={{ color: "var(--accent)", fontWeight: 600 }}>{mCat}</span>
                          <button
                            type="button"
                            className="row-icon-btn del"
                            onClick={() => removeLearnedRule(mKey)}
                            aria-label={`Remove rule for ${mKey}`}
                          >
                            <X size={13} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <hr className="modal-divider" />

              <div className="field" style={{ marginBottom: 14 }}>
                <label>Signed in as</label>
                <div style={{ fontWeight: 600 }}>{user.email}</div>
              </div>

              <div style={{ display: "flex", gap: 10, flexWrap: "wrap", justifyContent: "space-between", alignItems: "center" }}>
                <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                  <label
                    className="ghost-btn"
                    htmlFor="settings-import-statement"
                    style={{ cursor: statementReading ? "wait" : "pointer", minHeight: 40, padding: "8px 16px", borderRadius: 10, display: "inline-flex", alignItems: "center", gap: 8, fontWeight: 600, fontSize: 13.5, opacity: statementReading ? 0.6 : 1 }}
                  >
                    <Upload size={15} />
                    <span>{statementReading ? "Reading..." : "Import CSV / PDF"}</span>
                  </label>
                  <input id="settings-import-statement" type="file" accept=".csv,.pdf" onChange={importStatementFile} disabled={statementReading} style={{ display: "none" }} />
                  <button type="button" className="ghost-btn" onClick={exportCSV}>
                    <Download size={15} />
                    <span>Export CSV</span>
                  </button>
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

        {/* MODAL: NEW EXPENSE */}
        {showAddModal && (
          <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="add-modal-title" onClick={() => setShowAddModal(false)}>
            <div className="modal-card" onClick={(e) => e.stopPropagation()}>
              <div className="card-head" style={{ marginBottom: 4 }}>
                <h2 id="add-modal-title">Log New Expense</h2>
                <button type="button" className="icon-btn" onClick={() => setShowAddModal(false)} aria-label="Close modal">
                  <X size={16} />
                </button>
              </div>
              <p style={{ margin: 0, fontSize: 13, color: "var(--ink-dim)" }}>Add a fixed monthly charge or one-time purchase.</p>

              <form onSubmit={handleAddModalSubmit} className="modal-form">
                <div className="field">
                  <label htmlFor="modal-title">Description</label>
                  <input
                    id="modal-title"
                    value={title}
                    onChange={(e) => {
                      const val = e.target.value;
                      setTitle(val);
                      if (!val.trim()) {
                        setModalCatTouched(false);
                        setModalAutoSource("");
                      } else if (!modalCatTouched) {
                        const detected = autoCategorizeExpense(val, "", merchantRules);
                        if (detected.category !== "Other") {
                          setCategory(detected.category);
                          setModalAutoSource(detected.matchSource);
                        } else {
                          setModalAutoSource("");
                        }
                      }
                    }}
                    placeholder="e.g. Monthly Apartment Rent"
                    autoFocus
                    required
                  />
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  <div className="field">
                    <label htmlFor="modal-amount">Amount ({currencySymbol})</label>
                    <input id="modal-amount" type="number" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0.00" required />
                  </div>
                  <div className="field">
                    <label htmlFor="modal-date">Date</label>
                    <input id="modal-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
                  </div>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  <div className="field">
                    <label htmlFor="modal-category">
                      Category{" "}
                      {modalAutoSource && (
                        <span style={{ fontWeight: 500, color: "var(--accent)", marginLeft: 4 }}>
                          · {modalAutoSource === "learned" ? "Your rule" : "Auto"}
                        </span>
                      )}
                    </label>
                    <select
                      id="modal-category"
                      value={category}
                      onChange={(e) => {
                        setCategory(e.target.value);
                        setModalCatTouched(true);
                        setModalAutoSource("");
                      }}
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                  <div className="field">
                    <label htmlFor="modal-freq">Frequency</label>
                    <select id="modal-freq" value={frequency} onChange={(e) => setFrequency(e.target.value)}>
                      {FREQUENCIES.map((f) => (
                        <option key={f}>{f}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 6 }}>
                  <button type="button" className="ghost-btn" onClick={() => setShowAddModal(false)}>
                    Cancel
                  </button>
                  <button type="submit">
                    <Plus size={15} />
                    <span>Save Expense</span>
                  </button>
                </div>
              </form>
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
                      : `${wrappedStats.underBudgetCount}/${wrappedStats.budgetedCount} categories on budget`}
                  </span>
                </div>

                <div className="wrapped-tile">
                  <span className="wrapped-tile-label">No-Spend Streak &amp; Peak</span>
                  <strong className="wrapped-tile-val">
                    {wrappedStats.noSpendDays} / {wrappedStats.trackedDays} days
                  </strong>
                  <span className="wrapped-tile-sub">
                    {wrappedStats.peakDay
                      ? `Peak day: ${wrappedStats.peakDay.date.slice(5)} (${currencySymbol}${wrappedStats.peakDay.amount.toFixed(0)})`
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
                    setActiveTab("ledger");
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

        {/* MODAL: BANK STATEMENT IMPORT PREVIEW (CSV & PDF) */}
        {csvPreview && (
          <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="csv-modal-title" onClick={() => !csvImporting && setCsvPreview(null)}>
            <div className="modal-card wide" onClick={(e) => e.stopPropagation()}>
              <div className="card-head" style={{ marginBottom: 4 }}>
                <div>
                  <h2 id="csv-modal-title">
                    {csvPreview.sourceType === "pdf" ? "Review PDF Statement Import" : "Review Bank CSV Import"}
                  </h2>
                  <span className="card-sub">
                    {csvPreview.fileName} · {csvPreview.rows.filter((r) => r.selected).length} selected
                    {csvPreview.rows.filter((r) => r.category === "Other").length > 0
                      ? ` · ${csvPreview.rows.filter((r) => r.category === "Other").length} need review (edits are remembered)`
                      : ""}
                    {csvPreview.rows.filter((r) => r.matchedFixedTitle).length > 0
                      ? ` · ${csvPreview.rows.filter((r) => r.matchedFixedTitle).length} match fixed expenses`
                      : ""}
                    {csvPreview.rows.filter((r) => r.isDuplicate).length > 0
                      ? ` · ${csvPreview.rows.filter((r) => r.isDuplicate).length} duplicate${csvPreview.rows.filter((r) => r.isDuplicate).length === 1 ? "" : "s"} unchecked`
                      : ""}
                    {csvPreview.skippedCredits > 0 ? ` · ${csvPreview.skippedCredits} credits skipped` : ""}
                  </span>
                </div>
                <button type="button" className="icon-btn" onClick={() => !csvImporting && setCsvPreview(null)} aria-label="Close import preview">
                  <X size={16} />
                </button>
              </div>

              <div className="csv-preview-list">
                {csvPreview.rows.map((r) => (
                  <div key={r.key} className={`csv-preview-row ${r.isDuplicate ? "dup" : ""}`}>
                    <input
                      type="checkbox"
                      checked={r.selected}
                      onChange={() => toggleCsvRow(r.key)}
                      aria-label={`Include ${r.title}`}
                      style={{ minHeight: 16, width: 16, padding: 0 }}
                    />
                    <span className="mono csv-date" style={{ fontSize: 12, color: "var(--ink-dim)" }}>
                      {r.date}
                    </span>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 600, color: "var(--ink)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                        {r.title}
                      </div>
                      {(r.matchedFixedTitle || r.isDuplicate || r.autoDetected || r.userEdited || r.category === "Other") && (
                        <div
                          style={{
                            fontSize: 11,
                            color: r.matchedFixedTitle
                              ? "var(--good)"
                              : r.isDuplicate
                                ? "var(--warn)"
                                : r.category === "Other"
                                  ? "var(--ink-muted)"
                                  : "var(--accent)",
                          }}
                        >
                          {r.matchedFixedTitle
                            ? `Matches fixed expense: ${r.matchedFixedTitle} (will mark Paid)`
                            : r.isDuplicate
                              ? "Already in ledger (unchecked to avoid duplicate)"
                              : r.userEdited
                                ? "Saved rule for future imports"
                                : r.matchSource === "learned"
                                  ? "Matched saved merchant rule"
                                  : r.autoDetected
                                    ? r.matchedTerm
                                      ? `Matched English term "${r.matchedTerm}"`
                                      : "Auto-categorized"
                                    : "Pick a category to teach future imports"}
                        </div>
                      )}
                    </div>
                    <select
                      value={r.category}
                      onChange={(e) => updateCsvRowCategory(r.key, e.target.value)}
                      aria-label={`Category for ${r.title}`}
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c}>{c}</option>
                      ))}
                    </select>
                    <strong className="num" style={{ textAlign: "right", color: "var(--ink)" }}>
                      {currencySymbol}
                      {r.amount.toFixed(2)}
                    </strong>
                  </div>
                ))}
              </div>

              <div style={{ display: "flex", gap: 10, justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", marginTop: 16 }}>
                <div style={{ display: "flex", gap: 8 }}>
                  {csvPreview.rows.some((r) => !r.selected) ? (
                    <button
                      type="button"
                      className="ghost-btn"
                      disabled={csvImporting}
                      style={{ minHeight: 34, padding: "4px 12px", fontSize: 12 }}
                      onClick={() =>
                        setCsvPreview((prev) =>
                          prev ? { ...prev, rows: prev.rows.map((r) => ({ ...r, selected: true })) } : null
                        )
                      }
                    >
                      Select all ({csvPreview.rows.length})
                    </button>
                  ) : (
                    csvPreview.rows.some((r) => r.isDuplicate) && (
                      <button
                        type="button"
                        className="ghost-btn"
                        disabled={csvImporting}
                        style={{ minHeight: 34, padding: "4px 12px", fontSize: 12 }}
                        onClick={() =>
                          setCsvPreview((prev) =>
                            prev ? { ...prev, rows: prev.rows.map((r) => ({ ...r, selected: !r.isDuplicate })) } : null
                          )
                        }
                      >
                        Uncheck duplicates
                      </button>
                    )
                  )}
                </div>
                <div style={{ display: "flex", gap: 10 }}>
                  <button type="button" className="ghost-btn" disabled={csvImporting} onClick={() => setCsvPreview(null)}>
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={csvImporting || csvPreview.rows.filter((r) => r.selected).length === 0}
                    onClick={commitCsvImport}
                  >
                    <Upload size={15} />
                    <span>
                      {csvImporting
                        ? "Importing..."
                        : `Import ${csvPreview.rows.filter((r) => r.selected).length} Expenses`}
                    </span>
                  </button>
                </div>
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
      </div>
    </div>
  );
}