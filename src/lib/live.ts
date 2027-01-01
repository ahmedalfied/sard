/**
 * Live strip data: place, weather and prayer times.
 *
 * Free, key-less sources only:
 * - weather: Open-Meteo (no key, no account, CORS enabled)
 * - prayer times: AlAdhan (no key, CORS enabled)
 * - city name from coordinates: BigDataCloud reverse geocode (no key)
 */

export interface Place {
  id: string;
  ar: string;
  en: string;
  lat: number;
  lon: number;
}

export const PLACES: Place[] = [
  { id: 'cairo', ar: 'القاهرة', en: 'Cairo', lat: 30.0444, lon: 31.2357 },
  { id: 'giza', ar: 'الجيزة', en: 'Giza', lat: 30.0131, lon: 31.2089 },
  { id: 'alexandria', ar: 'الإسكندرية', en: 'Alexandria', lat: 31.2001, lon: 29.9187 },
  { id: 'mansoura', ar: 'المنصورة', en: 'Mansoura', lat: 31.0409, lon: 31.3785 },
  { id: 'asyut', ar: 'أسيوط', en: 'Asyut', lat: 27.1809, lon: 31.1837 },
  { id: 'riyadh', ar: 'الرياض', en: 'Riyadh', lat: 24.7136, lon: 46.6753 },
  { id: 'jeddah', ar: 'جدة', en: 'Jeddah', lat: 21.4858, lon: 39.1925 },
  { id: 'dubai', ar: 'دبي', en: 'Dubai', lat: 25.2048, lon: 55.2708 },
  { id: 'amman', ar: 'عمّان', en: 'Amman', lat: 31.9454, lon: 35.9284 },
  { id: 'beirut', ar: 'بيروت', en: 'Beirut', lat: 33.8938, lon: 35.5018 },
  { id: 'casablanca', ar: 'الدار البيضاء', en: 'Casablanca', lat: 33.5731, lon: -7.5898 },
  { id: 'istanbul', ar: 'إستانبول', en: 'Istanbul', lat: 41.0082, lon: 28.9784 },
  { id: 'london', ar: 'لندن', en: 'London', lat: 51.5072, lon: -0.1276 },
  { id: 'paris', ar: 'باريس', en: 'Paris', lat: 48.8566, lon: 2.3522 },
  { id: 'berlin', ar: 'برلين', en: 'Berlin', lat: 52.52, lon: 13.405 },
  { id: 'newyork', ar: 'نيويورك', en: 'New York', lat: 40.7128, lon: -74.006 },
];

export const DEFAULT_PLACE = PLACES[0];

const STORAGE = {
  place: 'sard.place.v1',
  weather: 'sard.weather.v1',
  prayer: 'sard.prayer.v1',
};

const WEATHER_TTL = 15 * 60 * 1000;

export interface Weather {
  lat: number;
  lon: number;
  at: number;
  temp: number;
  code: number;
}

export type PrayerName = 'Fajr' | 'Dhuhr' | 'Asr' | 'Maghrib' | 'Isha';
export const PRAYERS: PrayerName[] = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];

export interface PrayerDay {
  lat: number;
  lon: number;
  date: string;
  timings: Record<PrayerName, string>;
}

export interface StoredPlace extends Place {
  /** True when the place came from the browser's location rather than the list. */
  detected?: boolean;
}

function readJSON<T>(key: string): T | null {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function writeJSON(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Private mode: the strip still works from memory.
  }
}

export function storedPlace(): StoredPlace | null {
  const place = readJSON<StoredPlace>(STORAGE.place);
  if (!place || typeof place.lat !== 'number' || typeof place.lon !== 'number') return null;
  return place;
}

export function savePlace(place: StoredPlace): void {
  writeJSON(STORAGE.place, place);
}

export function placeLabel(place: Place, locale: string): string {
  return locale === 'ar' || locale === 'ur' ? place.ar : place.en;
}

export function dayKey(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
    date.getDate(),
  ).padStart(2, '0')}`;
}

export async function fetchWeather(place: Place, force = false): Promise<Weather | null> {
  const cached = readJSON<Weather>(STORAGE.weather);
  if (
    !force &&
    cached &&
    cached.lat === place.lat &&
    cached.lon === place.lon &&
    Date.now() - cached.at < WEATHER_TTL
  ) {
    return cached;
  }
  try {
    const url =
      'https://api.open-meteo.com/v1/forecast?latitude=' +
      place.lat.toFixed(4) +
      '&longitude=' +
      place.lon.toFixed(4) +
      '&current=temperature_2m,weather_code&timezone=auto';
    const response = await fetch(url);
    if (!response.ok) return cached && cached.lat === place.lat ? cached : null;
    const body = (await response.json()) as {
      current?: { temperature_2m?: number; weather_code?: number };
    };
    const temp = body.current?.temperature_2m;
    if (typeof temp !== 'number') return cached && cached.lat === place.lat ? cached : null;
    const weather: Weather = {
      lat: place.lat,
      lon: place.lon,
      at: Date.now(),
      temp: Math.round(temp),
      code: body.current?.weather_code ?? 0,
    };
    writeJSON(STORAGE.weather, weather);
    return weather;
  } catch {
    return cached && cached.lat === place.lat ? cached : null;
  }
}

export async function fetchPrayerTimes(place: Place): Promise<PrayerDay | null> {
  const today = dayKey();
  const cached = readJSON<PrayerDay>(STORAGE.prayer);
  if (cached && cached.lat === place.lat && cached.lon === place.lon && cached.date === today) {
    return cached;
  }
  try {
    const [day, month, year] = today.split('-');
    const url =
      `https://api.aladhan.com/v1/timings/${day}-${month}-${year}` +
      `?latitude=${place.lat.toFixed(4)}&longitude=${place.lon.toFixed(4)}&method=5`;
    const response = await fetch(url);
    if (!response.ok) return null;
    const body = (await response.json()) as {
      data?: { timings?: Record<string, string> };
    };
    const timings = body.data?.timings;
    if (!timings) return null;
    const clean = (value: string) => value.split(' ')[0];
    const day$: PrayerDay = {
      lat: place.lat,
      lon: place.lon,
      date: today,
      timings: {
        Fajr: clean(timings.Fajr ?? ''),
        Dhuhr: clean(timings.Dhuhr ?? ''),
        Asr: clean(timings.Asr ?? ''),
        Maghrib: clean(timings.Maghrib ?? ''),
        Isha: clean(timings.Isha ?? ''),
      },
    };
    writeJSON(STORAGE.prayer, day$);
    return day$;
  } catch {
    return null;
  }
}

/** Turn "05:12" into today's Date, so the next prayer can be highlighted. */
export function prayerDate(time: string, base = new Date()): Date | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(time.trim());
  if (!match) return null;
  const date = new Date(base);
  date.setHours(Number(match[1]), Number(match[2]), 0, 0);
  return date;
}

export function nextPrayer(timings: Record<PrayerName, string>, now = new Date()): PrayerName | null {
  for (const name of PRAYERS) {
    const at = prayerDate(timings[name], now);
    if (at && at.getTime() > now.getTime()) return name;
  }
  return null;
}

export async function cityFromCoordinates(lat: number, lon: number): Promise<string | null> {
  try {
    const url =
      'https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=' +
      lat.toFixed(4) +
      '&longitude=' +
      lon.toFixed(4) +
      '&localityLanguage=ar';
    const response = await fetch(url);
    if (!response.ok) return null;
    const body = (await response.json()) as {
      city?: string;
      locality?: string;
      principalSubdivision?: string;
      countryName?: string;
    };
    return body.city || body.locality || body.principalSubdivision || body.countryName || null;
  } catch {
    return null;
  }
}

export function currentCoordinates(): Promise<{ lat: number; lon: number } | null> {
  return new Promise((resolve) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      resolve(null);
      return;
    }
    let settled = false;
    const finish = (value: { lat: number; lon: number } | null) => {
      if (settled) return;
      settled = true;
      resolve(value);
    };
    const timer = window.setTimeout(() => finish(null), 8000);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        window.clearTimeout(timer);
        finish({ lat: position.coords.latitude, lon: position.coords.longitude });
      },
      () => {
        window.clearTimeout(timer);
        finish(null);
      },
      { maximumAge: 10 * 60 * 1000, timeout: 7500, enableHighAccuracy: false },
    );
  });
}

export function weatherIconKey(code: number): 'sun' | 'cloud' | 'rain' | 'storm' | 'snow' | 'fog' {
  if (code === 0) return 'sun';
  if (code <= 3) return 'cloud';
  if (code <= 48) return 'fog';
  if (code <= 67) return 'rain';
  if (code <= 77) return 'snow';
  if (code <= 82) return 'rain';
  if (code <= 86) return 'snow';
  return 'storm';
}
