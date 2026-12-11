import type { Brother, SundayUpdateRecord, UpdateInput } from "@/db/repository";

export interface FeedUpdateEntry extends SundayUpdateRecord {
  runningTotal: number;
  runningTotalPence: number;
}

export interface ChartPoint {
  date: string;
  label: string;
  lukeWeekly: number;
  dylanWeekly: number;
  lukeCumulative: number;
  dylanCumulative: number;
}

export interface DashboardSummary {
  lukeTotal: number;
  dylanTotal: number;
  lukeCount: number;
  dylanCount: number;
  lukeLatest: number | null;
  dylanLatest: number | null;
  leader: Brother | "Tie";
  leadMargin: number;
  lukePct: number;
  dylanPct: number;
  feedEntries: FeedUpdateEntry[];
  chartSeries: ChartPoint[];
}

const gbpFormatter = new Intl.NumberFormat("en-GB", {
  style: "currency",
  currency: "GBP",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const shortDateFormatter = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
});

const fullSundayFormatter = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "numeric",
  month: "short",
  year: "numeric",
});

export function formatGBP(amount: number): string {
  return gbpFormatter.format(amount);
}

function parseIsoDateLocal(isoDate: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }
  return date;
}

export function formatSundayDate(isoDate: string): string {
  const date = parseIsoDateLocal(isoDate);
  if (!date) return isoDate;
  return fullSundayFormatter.format(date);
}

export function formatChartLabel(isoDate: string): string {
  const date = parseIsoDateLocal(isoDate);
  if (!date) return isoDate;
  return shortDateFormatter.format(date);
}

export interface NorthernIrelandTimeInfo {
  isSunday: boolean;
  weekday: string;
  isoDate: string;
  formattedTime: string;
}

const niFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/London",
  weekday: "long",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZoneName: "short",
});

export function getNorthernIrelandTimeInfo(
  now = new Date()
): NorthernIrelandTimeInfo {
  const parts = niFormatter.formatToParts(now);
  const map: Record<string, string> = {};
  for (const part of parts) {
    if (part.type !== "literal") {
      map[part.type] = part.value;
    }
  }

  const weekday = map.weekday ?? "";
  const year = map.year ?? "1970";
  const month = map.month ?? "01";
  const day = map.day ?? "01";
  const hour = map.hour ?? "00";
  const minute = map.minute ?? "00";
  const tzName = map.timeZoneName ?? "GMT";

  return {
    isSunday: weekday === "Sunday",
    weekday,
    isoDate: `${year}-${month}-${day}`,
    formattedTime: `${weekday}, ${hour}:${minute} ${tzName}`,
  };
}

export function getMostRecentSunday(referenceDate = new Date()): string {
  const ni = getNorthernIrelandTimeInfo(referenceDate);
  const local = parseIsoDateLocal(ni.isoDate) ?? new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  );
  const dayOfWeek = local.getDay(); // 0 = Sunday
  local.setDate(local.getDate() - dayOfWeek);
  const y = local.getFullYear();
  const m = String(local.getMonth() + 1).padStart(2, "0");
  const d = String(local.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function computeDashboardData(
  updates: SundayUpdateRecord[]
): DashboardSummary {
  const chronological = [...updates].sort((a, b) => {
    const dateCmp = a.sundayDate.localeCompare(b.sundayDate);
    return dateCmp !== 0 ? dateCmp : a.id - b.id;
  });

  let lukePence = 0;
  let dylanPence = 0;
  let lukeCount = 0;
  let dylanCount = 0;
  let lukeLatest: number | null = null;
  let dylanLatest: number | null = null;

  const feedWithTotals: FeedUpdateEntry[] = [];
  const weeklyMap = new Map<
    string,
    { lukeWeeklyPence: number; dylanWeeklyPence: number }
  >();

  for (const item of chronological) {
    if (item.brother === "Luke") {
      lukePence += item.amountPence;
      lukeCount += 1;
      lukeLatest = item.amountPence / 100;
      feedWithTotals.push({
        ...item,
        runningTotalPence: lukePence,
        runningTotal: lukePence / 100,
      });
    } else {
      dylanPence += item.amountPence;
      dylanCount += 1;
      dylanLatest = item.amountPence / 100;
      feedWithTotals.push({
        ...item,
        runningTotalPence: dylanPence,
        runningTotal: dylanPence / 100,
      });
    }

    const bucket = weeklyMap.get(item.sundayDate) ?? {
      lukeWeeklyPence: 0,
      dylanWeeklyPence: 0,
    };
    if (item.brother === "Luke") {
      bucket.lukeWeeklyPence += item.amountPence;
    } else {
      bucket.dylanWeeklyPence += item.amountPence;
    }
    weeklyMap.set(item.sundayDate, bucket);
  }

  let runningLukePence = 0;
  let runningDylanPence = 0;
  const chartSeries: ChartPoint[] = Array.from(weeklyMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, bucket]) => {
      runningLukePence += bucket.lukeWeeklyPence;
      runningDylanPence += bucket.dylanWeeklyPence;
      return {
        date,
        label: formatChartLabel(date),
        lukeWeekly: bucket.lukeWeeklyPence / 100,
        dylanWeekly: bucket.dylanWeeklyPence / 100,
        lukeCumulative: runningLukePence / 100,
        dylanCumulative: runningDylanPence / 100,
      };
    });

  const lukeTotal = lukePence / 100;
  const dylanTotal = dylanPence / 100;
  const combinedPence = lukePence + dylanPence;

  let leader: Brother | "Tie" = "Tie";
  if (lukePence > dylanPence) leader = "Luke";
  else if (dylanPence > lukePence) leader = "Dylan";

  const lukePct =
    combinedPence > 0
      ? Math.round((lukePence / combinedPence) * 1000) / 10
      : 50;
  const dylanPct =
    combinedPence > 0 ? Math.round((100 - lukePct) * 10) / 10 : 50;

  return {
    lukeTotal,
    dylanTotal,
    lukeCount,
    dylanCount,
    lukeLatest,
    dylanLatest,
    leader,
    leadMargin: Math.abs(lukePence - dylanPence) / 100,
    lukePct,
    dylanPct,
    feedEntries: feedWithTotals.reverse(),
    chartSeries,
  };
}

export function validateUpdatePayload(
  body: unknown
): { ok: true; data: UpdateInput } | { ok: false; error: string } {
  if (!body || typeof body !== "object") {
    return { ok: false, error: "Invalid JSON payload." };
  }

  const record = body as Record<string, unknown>;
  const brother = record.brother;
  if (brother !== "Luke" && brother !== "Dylan") {
    return { ok: false, error: "Please select Luke or Dylan." };
  }

  const sundayDate =
    typeof record.sundayDate === "string" ? record.sundayDate.trim() : "";
  if (!parseIsoDateLocal(sundayDate)) {
    return { ok: false, error: "Please enter a valid Sunday date (YYYY-MM-DD)." };
  }

  const rawAmount =
    typeof record.amount === "number"
      ? record.amount
      : typeof record.amount === "string"
        ? Number(record.amount)
        : NaN;

  if (!Number.isFinite(rawAmount) || rawAmount <= 0) {
    return { ok: false, error: "Amount earned (£) must be greater than £0.00." };
  }

  const amountPence = Math.round(rawAmount * 100);
  if (amountPence < 1 || amountPence > 100_000_000) {
    return { ok: false, error: "Please enter a valid GBP amount." };
  }

  const note = typeof record.note === "string" ? record.note.trim() : "";
  if (note.length < 3) {
    return {
      ok: false,
      error: "Explain how you figured it out to earn this amount.",
    };
  }

  return {
    ok: true,
    data: {
      brother,
      sundayDate,
      amountPence,
      note,
    },
  };
}
