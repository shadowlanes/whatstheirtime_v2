const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3001";

// Check if cached weather is still valid (not older than 60 minutes)
function isCacheValid(timestamp) {
  const SIXTY_MINUTES = 60 * 60 * 1000; // 60 minutes in milliseconds
  return Date.now() - timestamp < SIXTY_MINUTES;
}

// Get weather from localStorage or fetch from API
export async function getWeatherForCity(city) {
  const cacheKey = `weather_${city}`;
  const cached = localStorage.getItem(cacheKey);

  if (cached) {
    const { data, timestamp } = JSON.parse(cached);
    if (isCacheValid(timestamp)) {
      return data; // Return cached data if still valid
    }
  }

  // Cache is missing or stale, fetch from backend
  return fetchWeatherFromBackend(city);
}

// Fetch weather from backend API
async function fetchWeatherFromBackend(city) {
  try {
    const response = await fetch(`${API_URL}/api/weather/${encodeURIComponent(city)}`);

    if (!response.ok) {
      throw new Error(`Backend API error: ${response.statusText}`);
    }

    const weatherData = await response.json();

    // Transform backend response to match frontend format
    const combinedData = {
      temperature: weatherData.temperature,
      weatherCode: weatherData.weatherCode,
      weatherDescription: weatherData.weatherDescription,
      weatherCategory: weatherData.weatherCategory,
      airQuality: weatherData.aqi ? {
        aqi: weatherData.aqi,
        pm10: weatherData.pm10,
        pm25: weatherData.pm25,
        category: weatherData.aqiCategory,
        label: weatherData.aqiLabel,
        color: weatherData.aqiColor,
      } : null,
      fetchedAt: weatherData.fetchedAt,
    };

    // Store in localStorage with timestamp
    localStorage.setItem(
      `weather_${city}`,
      JSON.stringify({
        data: combinedData,
        timestamp: Date.now(),
      }),
    );

    return combinedData;
  } catch (error) {
    console.error(`Error fetching weather for ${city}:`, error);
    return null;
  }
}

// Refresh weather for a city (force fetch from API)
export async function refreshWeatherForCity(city) {
  const cacheKey = `weather_${city}`;
  localStorage.removeItem(cacheKey);
  return getWeatherForCity(city);
}
