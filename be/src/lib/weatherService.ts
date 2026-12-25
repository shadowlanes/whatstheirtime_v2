import { PrismaClient, type Weather } from "@prisma/client";
import citiesData from "../data/cities.json";
import { logger } from "./logger";

const prisma = new PrismaClient();
const log = logger.child({ module: "weather" });

interface City {
  name: string;
  country_code: string;
  timezone_id: string;
  latitude: number;
  longitude: number;
}

interface WeatherData {
  temperature: number;
  weatherCode: number;
  weatherDescription: string;
  weatherCategory: string;
  aqi?: number;
  pm10?: number;
  pm25?: number;
  aqiCategory?: string;
  aqiLabel?: string;
  aqiColor?: string;
  fetchedAt: string;
}

// Build a map of city names to coordinates
const CITY_COORDINATES: Record<string, { latitude: number; longitude: number }> =
  (citiesData as City[]).reduce((map, city) => {
    map[city.name] = { latitude: city.latitude, longitude: city.longitude };
    return map;
  }, {} as Record<string, { latitude: number; longitude: number }>);

// Map weather codes to descriptions (WMO Weather interpretation codes)
const WEATHER_CODE_DESCRIPTIONS: Record<number, string> = {
  0: "Clear sky",
  1: "Mainly clear",
  2: "Partly cloudy",
  3: "Overcast",
  45: "Foggy",
  48: "Foggy",
  51: "Light drizzle",
  53: "Moderate drizzle",
  55: "Dense drizzle",
  61: "Slight rain",
  63: "Moderate rain",
  65: "Heavy rain",
  71: "Slight snow",
  73: "Moderate snow",
  75: "Heavy snow",
  77: "Snow grains",
  80: "Slight rain showers",
  81: "Moderate rain showers",
  82: "Violent rain showers",
  85: "Slight snow showers",
  86: "Heavy snow showers",
  95: "Thunderstorm",
  96: "Thunderstorm with hail",
  99: "Thunderstorm with hail",
};

// Get simplified weather category for display
function getWeatherCategory(code: number): string {
  if (code === 0 || code === 1) return "Sunny";
  if (code === 2) return "Partly Cloudy";
  if (code === 3) return "Cloudy";
  if (code === 45 || code === 48) return "Foggy";
  if (code >= 51 && code <= 55) return "Drizzle";
  if (code >= 61 && code <= 65) return "Rainy";
  if (code >= 71 && code <= 77) return "Snowy";
  if (code >= 80 && code <= 82) return "Rainy";
  if (code >= 85 && code <= 86) return "Snowy";
  if (code >= 95 && code <= 99) return "Stormy";
  return "Unknown";
}

// Get air quality category and label based on US AQI
function getAirQualityInfo(usAqi: number | null) {
  if (!usAqi) {
    return { category: "Unknown", label: "No Data", color: "text-gray-500" };
  }

  if (usAqi <= 50) {
    return {
      category: "Good",
      label: "Good",
      color: "text-green-600 dark:text-green-400",
    };
  }
  if (usAqi <= 100) {
    return {
      category: "Moderate",
      label: "Moderate",
      color: "text-yellow-600 dark:text-yellow-400",
    };
  }
  if (usAqi <= 150) {
    return {
      category: "Bad",
      label: "Bad",
      color: "text-orange-600 dark:text-orange-400",
    };
  }
  if (usAqi <= 200) {
    return {
      category: "Unhealthy",
      label: "Unhealthy",
      color: "text-red-600 dark:text-red-400",
    };
  }
  if (usAqi <= 300) {
    return {
      category: "Very Unhealthy",
      label: "Very Unhealthy",
      color: "text-purple-600 dark:text-purple-400",
    };
  }
  return {
    category: "Hazardous",
    label: "Hazardous",
    color: "text-red-900 dark:text-red-700",
  };
}

// Get city coordinates from cities.json
export function getCityCoordinates(city: string): { latitude: number; longitude: number } | null {
  return CITY_COORDINATES[city] || null;
}

// Open-Meteo accepts comma-separated coordinates, so many cities fit in one request
const MAX_CITIES_PER_REQUEST = 50;
const REQUEST_TIMEOUT_MS = 10_000;

// Waits between attempts in the cron job. They add up to over a minute so that a
// per-minute rate limit has time to reset.
const CRON_RETRY_DELAYS_MS = [5_000, 20_000, 60_000];

const FRESH_FOR_MS = 60 * 60 * 1000;
// When a refresh fails, keep serving the saved reading up to this age
const MAX_STALE_MS = 6 * 60 * 60 * 1000;
// After a failed on-demand fetch, don't call the API for that city again for this long
const FAILURE_COOLDOWN_MS = 5 * 60 * 1000;

// City name -> time (ms) before which on-demand requests must not call the API
const retryNotBefore = new Map<string, number>();

interface OpenMeteoLocation {
  current: Record<string, number | null>;
}

// Call Open-Meteo, retrying rate limits (429), server errors and network failures
async function fetchOpenMeteo(
  url: string,
  label: string,
  retryDelaysMs: number[]
): Promise<OpenMeteoLocation[]> {
  for (let attempt = 0; ; attempt++) {
    let failure: string;
    let retryable = true;

    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
      if (response.ok) {
        const body = await response.json();
        // A single location comes back as an object, several as an array
        return Array.isArray(body) ? body : [body];
      }
      // The body says which limit was hit
      const detail = (await response.text()).slice(0, 200);
      failure = `${response.status} ${response.statusText} ${detail}`.trim();
      retryable = response.status === 429 || response.status >= 500;
    } catch (error) {
      failure = String(error);
    }

    if (!retryable || attempt >= retryDelaysMs.length) {
      throw new Error(`${label} API error: ${failure}`);
    }

    const delay = retryDelaysMs[attempt] + Math.random() * 1000;
    log.warn(
      { api: label, failure, attempt: attempt + 1, retryInMs: Math.round(delay) },
      `${label} API error, retrying`
    );
    await new Promise((resolve) => setTimeout(resolve, delay));
  }
}

// Convert a saved weather row to the API response format
function toWeatherData(row: Weather): WeatherData {
  const aqInfo = getAirQualityInfo(row.aqi);
  return {
    temperature: row.temperature,
    weatherCode: row.weatherCode,
    weatherDescription: WEATHER_CODE_DESCRIPTIONS[row.weatherCode] || "Unknown",
    weatherCategory: getWeatherCategory(row.weatherCode),
    aqi: row.aqi || undefined,
    pm10: row.pm10 || undefined,
    pm25: row.pm25 || undefined,
    aqiCategory: aqInfo.category,
    aqiLabel: aqInfo.label,
    aqiColor: aqInfo.color,
    fetchedAt: row.lastUpdated.toISOString(),
  };
}

// Fetch weather and air quality for up to MAX_CITIES_PER_REQUEST cities, one request
// per API, and store them in DB. Cities that failed are missing from the result.
async function fetchAndStoreWeather(
  cities: string[],
  retryDelaysMs: number[] = []
): Promise<Map<string, WeatherData>> {
  const stored = new Map<string, WeatherData>();

  const locations = cities.flatMap((city) => {
    const coords = getCityCoordinates(city);
    if (!coords) log.warn({ city }, "Coordinates not found for city");
    return coords ? [{ city, ...coords }] : [];
  });
  if (locations.length === 0) return stored;

  const coordinates =
    `latitude=${locations.map((l) => l.latitude).join(",")}` +
    `&longitude=${locations.map((l) => l.longitude).join(",")}`;
  const weatherUrl = `https://api.open-meteo.com/v1/forecast?${coordinates}&current=temperature_2m,weather_code&temperature_unit=celsius&timezone=auto`;
  const airQualityUrl = `https://air-quality-api.open-meteo.com/v1/air-quality?${coordinates}&current=us_aqi,pm10,pm2_5`;

  const [weatherResult, airQualityResult] = await Promise.allSettled([
    fetchOpenMeteo(weatherUrl, "Weather", retryDelaysMs),
    fetchOpenMeteo(airQualityUrl, "Air quality", retryDelaysMs),
  ]);

  if (airQualityResult.status === "rejected") {
    log.error({ err: airQualityResult.reason, cities }, "Error fetching air quality");
  }
  if (weatherResult.status === "rejected") {
    log.error({ err: weatherResult.reason, cities }, "Error fetching weather");
    return stored;
  }

  for (const [index, { city }] of locations.entries()) {
    try {
      const current = weatherResult.value[index]?.current;
      if (current?.temperature_2m == null || current.weather_code == null) {
        throw new Error("Weather missing from API response");
      }

      // Without air quality data, leave these fields out so the last saved values stay
      const aqCurrent =
        airQualityResult.status === "fulfilled"
          ? airQualityResult.value[index]?.current
          : undefined;
      const values = {
        temperature: Math.round(current.temperature_2m),
        weatherCode: current.weather_code,
        ...(aqCurrent && {
          aqi: aqCurrent.us_aqi || null,
          pm10: aqCurrent.pm10 || null,
          pm25: aqCurrent.pm2_5 || null,
        }),
      };

      const row = await prisma.weather.upsert({
        where: { city },
        update: values,
        create: { city, ...values },
      });
      stored.set(city, toWeatherData(row));
    } catch (error) {
      log.error({ err: error, city }, "Error storing weather");
    }
  }

  return stored;
}

// Get weather for city - return from DB if fresh (<60 min), else fetch.
// If the fetch fails, fall back to the saved reading.
export async function getWeatherForCity(city: string): Promise<WeatherData | null> {
  // Unknown cities can't be fetched or stored
  if (!getCityCoordinates(city)) return null;

  try {
    const dbWeather = await prisma.weather.findUnique({
      where: { city },
    });
    const ageMs = dbWeather ? Date.now() - dbWeather.lastUpdated.getTime() : Infinity;

    if (dbWeather && ageMs < FRESH_FOR_MS) {
      return toWeatherData(dbWeather);
    }

    // Data is stale or doesn't exist, fetch fresh data unless a recent attempt failed
    if (Date.now() >= (retryNotBefore.get(city) ?? 0)) {
      const fresh = (await fetchAndStoreWeather([city])).get(city);
      if (fresh) {
        retryNotBefore.delete(city);
        return fresh;
      }
      retryNotBefore.set(city, Date.now() + FAILURE_COOLDOWN_MS);
    }

    return dbWeather && ageMs < MAX_STALE_MS ? toWeatherData(dbWeather) : null;
  } catch (error) {
    log.error({ err: error, city }, "Error getting weather");
    return null;
  }
}

// Get all unique cities from User and Friend tables
export async function getAllUniqueCities(): Promise<string[]> {
  try {
    const [users, friends] = await Promise.all([
      prisma.user.findMany({
        where: { city: { not: null } },
        select: { city: true },
      }),
      prisma.friend.findMany({
        select: { city: true },
      }),
    ]);

    const cities = new Set<string>();
    users.forEach((user) => {
      if (user.city) cities.add(user.city);
    });
    friends.forEach((friend) => {
      cities.add(friend.city);
    });

    return Array.from(cities);
  } catch (error) {
    log.error({ err: error }, "Error getting unique cities");
    return [];
  }
}

// Update weather for multiple cities (used by cron job)
export async function updateWeatherForCities(cities: string[]): Promise<void> {
  log.info({ cityCount: cities.length }, "Updating weather");

  let successCount = 0;

  for (let i = 0; i < cities.length; i += MAX_CITIES_PER_REQUEST) {
    const batch = cities.slice(i, i + MAX_CITIES_PER_REQUEST);
    const stored = await fetchAndStoreWeather(batch, CRON_RETRY_DELAYS_MS);
    successCount += stored.size;

    const failed = batch.filter((city) => !stored.has(city));
    if (failed.length > 0) {
      log.error({ cities: failed }, "Failed to update weather for some cities");
    }
  }

  log.info(
    { succeeded: successCount, failed: cities.length - successCount },
    "Weather update complete"
  );
}
