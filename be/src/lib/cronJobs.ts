import cron from "node-cron";
import { logger } from "./logger";
import { getAllUniqueCities, updateWeatherForCities } from "./weatherService";

const log = logger.child({ module: "cron" });

// Initialize all cron jobs
export function initializeCronJobs(): void {
  // Run hourly weather update at :17, away from the top of the hour when
  // many other free-tier clients are likely to call Open-Meteo
  cron.schedule("17 * * * *", async () => {
    log.info("Starting hourly weather update");
    try {
      const cities = await getAllUniqueCities();
      if (cities.length > 0) {
        await updateWeatherForCities(cities);
      } else {
        log.info("No cities to update");
      }
    } catch (error) {
      log.error({ err: error }, "Error in hourly weather update");
    }
  });

  log.info("Weather update cron job initialized (runs hourly at :17)");
}
