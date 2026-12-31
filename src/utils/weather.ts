import { WeatherSummary } from '../types';

function describeWmoCode(code: number): string {
  if (code === 0) return 'Cerah';
  if (code <= 3) return 'Berawan';
  if (code === 45 || code === 48) return 'Berkabut';
  if (code >= 51 && code <= 57) return 'Gerimis';
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return 'Hujan';
  if (code >= 95) return 'Hujan Petir';
  return 'Berawan';
}

export async function fetchKuchingWeather(forBengoh: boolean): Promise<WeatherSummary | null> {
  const lat = forBengoh ? 1.2412 : 1.5572;
  const lng = forBengoh ? 110.2512 : 110.3468;
  const locationName = forBengoh ? 'Bengoh Dam' : 'Kuching';

  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}` +
    `&current=temperature_2m,precipitation,weather_code` +
    `&hourly=precipitation_probability&forecast_hours=3&timezone=Asia%2FKuching`;

  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const data = await res.json();
    const cur = data?.current;
    if (!cur) return null;

    const weatherCode = Number(cur.weather_code ?? 0);
    const precipitation = Number(cur.precipitation ?? 0);
    const probs: number[] = Array.isArray(data?.hourly?.precipitation_probability)
      ? data.hourly.precipitation_probability
      : [];
    const rainProbPct = probs.length > 0 ? Math.max(...probs.map((n) => Number(n) || 0)) : 0;

    return {
      locationName,
      tempC: Math.round(Number(cur.temperature_2m ?? 28)),
      weatherCode,
      label: describeWmoCode(weatherCode),
      isRainy: weatherCode >= 51 || precipitation > 0.2 || rainProbPct >= 65,
      rainProbPct,
    };
  } catch {
    return null;
  }
}
