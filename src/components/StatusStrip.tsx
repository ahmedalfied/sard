import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { intlOf } from '../lib/locale';
import {
  Cloud,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSnow,
  LocateFixed,
  MapPin,
  Sun,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  DEFAULT_PLACE,
  PLACES,
  PRAYERS,
  cityFromCoordinates,
  currentCoordinates,
  fetchPrayerTimes,
  fetchWeather,
  nextPrayer,
  placeLabel,
  prayerDate,
  savePlace,
  storedPlace,
  weatherIconKey,
  type Place,
  type PrayerDay,
  type StoredPlace,
  type Weather,
} from '../lib/live';

function WeatherGlyph({ code }: { code: number }) {
  const key = weatherIconKey(code);
  const props = { size: 15, 'aria-hidden': true as const };
  if (key === 'sun') return <Sun {...props} />;
  if (key === 'rain') return <CloudRain {...props} />;
  if (key === 'snow') return <CloudSnow {...props} />;
  if (key === 'storm') return <CloudLightning {...props} />;
  if (key === 'fog') return <CloudFog {...props} />;
  return <Cloud {...props} />;
}

export default function StatusStrip() {
  const { t, locale } = useApp();
  const [now, setNow] = useState(() => new Date());
  const [place, setPlace] = useState<StoredPlace>(() => storedPlace() ?? { ...DEFAULT_PLACE });
  const [weather, setWeather] = useState<Weather | null>(null);
  const [prayer, setPrayer] = useState<PrayerDay | null>(null);
  const [locating, setLocating] = useState(false);
  const askedForLocation = useRef(false);

  // The clock: one tick a second, which is also when the next-prayer highlight moves.
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const locate = useCallback(async () => {
    setLocating(true);
    try {
      const coords = await currentCoordinates();
      if (!coords) return;
      const city = await cityFromCoordinates(coords.lat, coords.lon);
      const next: StoredPlace = {
        id: 'here',
        ar: city ?? 'موقعي',
        en: city ?? 'My location',
        lat: coords.lat,
        lon: coords.lon,
        detected: true,
      };
      savePlace(next);
      setPlace(next);
    } finally {
      setLocating(false);
    }
  }, []);

  // Ask once, on the first visit; a refusal or a missing fix leaves Cairo in place.
  useEffect(() => {
    if (askedForLocation.current) return;
    askedForLocation.current = true;
    if (storedPlace()) return;
    void locate();
  }, [locate]);

  useEffect(() => {
    let alive = true;
    void fetchWeather(place).then((value) => {
      if (alive) setWeather(value);
    });
    void fetchPrayerTimes(place).then((value) => {
      if (alive) setPrayer(value);
    });
    return () => {
      alive = false;
    };
  }, [place]);

  // Prayer times belong to a calendar day, so refresh them when the day rolls over.
  useEffect(() => {
    if (!prayer || prayer.date === now.toISOString().slice(0, 10)) return;
    void fetchPrayerTimes(place).then(setPrayer);
  }, [now, place, prayer]);

  const timeText = useMemo(
    () =>
      new Intl.DateTimeFormat(intlOf(locale), {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true,
      }).format(now),
    [locale, now],
  );

  const dateText = useMemo(
    () =>
      new Intl.DateTimeFormat(intlOf(locale), {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
      }).format(now),
    [locale, now],
  );

  const upcoming = prayer ? nextPrayer(prayer.timings, now) : null;
  const cityName = placeLabel(place, locale);

  const prayerLabel = (name: (typeof PRAYERS)[number]) => {
    const map = {
      Fajr: t('prayerFajr'),
      Dhuhr: t('prayerDhuhr'),
      Asr: t('prayerAsr'),
      Maghrib: t('prayerMaghrib'),
      Isha: t('prayerIsha'),
    } as const;
    return map[name];
  };

  const formatTime = (value: string) => {
    const date = prayerDate(value, now);
    if (!date) return value;
    return new Intl.DateTimeFormat(intlOf(locale), {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).format(date);
  };

  const handlePlaceChange = (value: string) => {
    if (value === 'here') {
      void locate();
      return;
    }
    const next = PLACES.find((candidate) => candidate.id === value);
    if (!next) return;
    const stored: StoredPlace = { ...next };
    savePlace(stored);
    setPlace(stored);
  };

  return (
    <section className="status-strip" aria-label={t('statusStripLabel')}>
      <div className="status-strip-inner">
        <span className="status-chip status-clock" aria-live="off">
          <b>{timeText}</b>
          <span className="status-date">{dateText}</span>
        </span>

        <span className="status-chip status-place">
          <MapPin size={14} aria-hidden="true" />
          <select
            className="status-place-select"
            value={place.detected ? 'here' : place.id}
            onChange={(event) => handlePlaceChange(event.target.value)}
            aria-label={t('statusPlaceLabel')}
          >
            {place.detected && <option value="here">{cityName}</option>}
            {PLACES.map((candidate) => (
              <option key={candidate.id} value={candidate.id}>
                {placeLabel(candidate, locale)}
              </option>
            ))}
            <option value="here">{t('statusUseLocation')}</option>
          </select>
          <button
            type="button"
            className="status-locate"
            onClick={() => void locate()}
            disabled={locating}
            aria-label={t('statusUseLocation')}
            title={t('statusUseLocation')}
          >
            <LocateFixed size={14} aria-hidden="true" />
          </button>
        </span>

        {weather && (
          <span className="status-chip status-weather" title={t('statusWeatherLabel')}>
            <WeatherGlyph code={weather.code} />
            <b>
              {new Intl.NumberFormat(intlOf(locale)).format(weather.temp)}
              {'°'}
            </b>
          </span>
        )}

        {prayer && (
          <span className="status-prayers">
            {PRAYERS.map((name) => (
              <span
                key={name}
                className={`status-prayer${upcoming === name ? ' is-next' : ''}`}
                title={upcoming === name ? t('statusNextPrayer') : prayerLabel(name)}
              >
                <em>{prayerLabel(name)}</em>
                <b>{formatTime(prayer.timings[name])}</b>
              </span>
            ))}
          </span>
        )}
      </div>
    </section>
  );
}
