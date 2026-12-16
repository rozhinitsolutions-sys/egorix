import { newsConfig, type City } from "../config";

export type Condition = "clear" | "partly" | "cloudy" | "fog" | "drizzle" | "rain" | "snow" | "storm";
export type AqiLevel = "good" | "moderate" | "sensitive" | "unhealthy" | "veryUnhealthy" | "hazardous";

export type CityWeather = {
  city: City;
  temp: number;
  feelsLike: number;
  wind: number;
  condition: Condition;
  isDay: boolean;
  min: number | null;
  max: number | null;
  aqi: number | null;
  aqiLevel: AqiLevel | null;
};

const REVALIDATE = 1800;

/** WMO weather interpretation codes, as used by Open-Meteo. */
export function conditionOf(code: number): Condition {
  if (code === 0) return "clear";
  if (code <= 2) return "partly";
  if (code === 3) return "cloudy";
  if (code === 45 || code === 48) return "fog";
  if (code >= 51 && code <= 57) return "drizzle";
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return "rain";
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "snow";
  if (code >= 95) return "storm";
  return "cloudy";
}

export function aqiLevelOf(aqi: number): AqiLevel {
  if (aqi <= 50) return "good";
  if (aqi <= 100) return "moderate";
  if (aqi <= 150) return "sensitive";
  if (aqi <= 200) return "unhealthy";
  if (aqi <= 300) return "veryUnhealthy";
  return "hazardous";
}

async function json<T>(url: string): Promise<T> {
  const res = await fetch(url, { next: { revalidate: REVALIDATE }, signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return (await res.json()) as T;
}

async function cityWeather(city: City): Promise<CityWeather> {
  const q = `latitude=${city.lat}&longitude=${city.lon}`;
  const [forecast, air] = await Promise.all([
    json<{
      current: { temperature_2m: number; apparent_temperature: number; weather_code: number; wind_speed_10m: number; is_day: number };
      daily?: { temperature_2m_max: number[]; temperature_2m_min: number[] };
    }>(
      `https://api.open-meteo.com/v1/forecast?${q}&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m,is_day&daily=temperature_2m_max,temperature_2m_min&forecast_days=1&wind_speed_unit=ms&timezone=auto`,
    ),
    json<{ current?: { us_aqi?: number } }>(`https://air-quality-api.open-meteo.com/v1/air-quality?${q}&current=us_aqi`).catch(
      () => null,
    ),
  ]);
  const aqi = air?.current?.us_aqi ?? null;
  return {
    city,
    temp: Math.round(forecast.current.temperature_2m),
    feelsLike: Math.round(forecast.current.apparent_temperature),
    wind: Math.round(forecast.current.wind_speed_10m),
    condition: conditionOf(forecast.current.weather_code),
    isDay: forecast.current.is_day === 1,
    min: forecast.daily ? Math.round(forecast.daily.temperature_2m_min[0]) : null,
    max: forecast.daily ? Math.round(forecast.daily.temperature_2m_max[0]) : null,
    aqi: aqi === null ? null : Math.round(aqi),
    aqiLevel: aqi === null ? null : aqiLevelOf(aqi),
  };
}

/** Current weather and air quality from Open-Meteo (free, no key needed). */
export async function getWeather(): Promise<CityWeather[]> {
  const results = await Promise.allSettled(newsConfig.widgets.cities.map(cityWeather));
  return results.flatMap((r) => (r.status === "fulfilled" ? [r.value] : []));
}

export const CONDITION_ICON: Record<Condition, { day: string; night: string }> = {
  clear: { day: "☀️", night: "🌙" },
  partly: { day: "⛅", night: "☁️" },
  cloudy: { day: "☁️", night: "☁️" },
  fog: { day: "🌫️", night: "🌫️" },
  drizzle: { day: "🌦️", night: "🌧️" },
  rain: { day: "🌧️", night: "🌧️" },
  snow: { day: "🌨️", night: "🌨️" },
  storm: { day: "⛈️", night: "⛈️" },
};
