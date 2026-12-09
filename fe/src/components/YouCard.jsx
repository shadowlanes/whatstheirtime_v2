import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Pencil, Ruler } from "lucide-react";
import { getOffsetTime, formatTime, getDayNightState, getDayNightDisplay, formatTimeOffset } from "@/utils/timeUtils";
import { getWeatherForCity } from "@/utils/weatherUtils";

export function YouCard({
  userLocation,
  timeOffsetMinutes = 0,
  onTimeOffsetChange,
  onEdit,
  onToggleScrubber,
  isScrubberVisible
}) {
  const [weather, setWeather] = useState(null);

  useEffect(() => {
    if (userLocation?.city) {
      getWeatherForCity(userLocation.city).then(setWeather);
    }
  }, [userLocation?.city]);

  // Empty state when no location set
  if (!userLocation || !userLocation.city) {
    return (
      <div className="border-b border-foreground py-7 mb-2 flex flex-col md:flex-row md:items-center gap-4">
        <div className="flex-1">
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-primary">You</p>
          <h3 className="font-display font-extrabold text-2xl tracking-tight mt-1">Set your location</h3>
          <p className="text-sm text-muted-foreground mt-1">
            Add your city to see your time, weather, and air quality
          </p>
        </div>
        <Button onClick={onEdit} className="gap-2 self-start md:self-auto">
          <Pencil className="h-4 w-4" />
          Set Location
        </Button>
      </div>
    );
  }

  const localTime = getOffsetTime(userLocation.timezone_id, timeOffsetMinutes);
  const dayNightState = getDayNightState(localTime);
  const dayNightDisplay = getDayNightDisplay(dayNightState);

  // Scrubber handlers
  const sliderValue = timeOffsetMinutes / 60;

  const handleSliderChange = (e) => {
    const hours = parseFloat(e.target.value);
    onTimeOffsetChange(hours * 60);
  };

  const handleReset = () => {
    onTimeOffsetChange(0);
    onToggleScrubber(); // Hide scrubber when reset
  };

  const [timeDigits, timeMeridiem] = formatTime(localTime).split(" ");
  const showWeather = weather && timeOffsetMinutes === 0;

  return (
    <div className="border-b border-foreground py-5 md:py-7">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] md:grid-cols-[minmax(0,1fr)_auto_auto] md:items-end gap-x-6 gap-y-2">
        {/* Label, city, meta */}
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-primary">You</p>
          <h3 className="text-xl md:text-[22px] font-semibold mt-1 flex items-center gap-2 min-w-0">
            <span className="truncate">{userLocation.city}</span>
            {userLocation.country_code && (
              <span className="flex-shrink-0 border border-foreground px-1 text-[11px] md:text-xs font-semibold leading-[18px] uppercase">
                {userLocation.country_code}
              </span>
            )}
          </h3>
          <p className="text-[13px] md:text-sm text-muted-foreground mt-0.5 truncate">
            {showWeather && (
              <>
                {weather.temperature}°C
                {weather.airQuality?.aqi && <> · AQI {weather.airQuality.label} {weather.airQuality.aqi}</>}
                {" · "}
              </>
            )}
            {dayNightDisplay.label}
          </p>
        </div>

        {/* Edit + time travel: top-right on mobile, after the time on desktop */}
        <div className="flex gap-1 self-start md:self-end md:order-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={onEdit}
            className="text-muted-foreground"
            aria-label="Edit your location"
          >
            <Pencil className="h-4 w-4" strokeWidth={2} />
          </Button>
          <Button
            size="icon"
            onClick={onToggleScrubber}
            aria-label={isScrubberVisible ? "Hide time shift" : "Shift time"}
            aria-pressed={isScrubberVisible}
          >
            <Ruler className="h-4 w-4" strokeWidth={2} />
          </Button>
        </div>

        {/* Hero time */}
        <p className="col-span-2 md:col-span-1 md:order-2 font-display font-extrabold text-8xl md:text-[104px] leading-[0.85] tracking-[-0.05em] tabular-nums whitespace-nowrap">
          {timeDigits}<span className="text-[26px] md:text-[28px] tracking-normal ml-1.5">{timeMeridiem}</span>
        </p>
      </div>

      {/* Time shift strip - appears when the time-travel button is pressed */}
      {isScrubberVisible && (
        <div className="mt-5 bg-muted px-4 py-2 grid grid-cols-[auto_1fr_auto] md:grid-cols-[auto_1fr_auto_auto] items-center gap-x-4 gap-y-1">
          <label htmlFor="time-shift" className="text-xs font-semibold uppercase tracking-[0.06em]">
            Shift time
          </label>
          <input
            id="time-shift"
            type="range"
            min="-12"
            max="12"
            step="0.5"
            value={sliderValue}
            onChange={handleSliderChange}
            aria-valuetext={formatTimeOffset(timeOffsetMinutes)}
            className="col-span-3 row-start-2 md:col-span-1 md:row-start-auto w-full h-11 cursor-pointer accent-primary"
          />
          <span className="justify-self-start md:justify-self-end font-display font-extrabold text-lg tabular-nums min-w-14" aria-live="polite">
            {formatTimeOffset(timeOffsetMinutes)}
          </span>
          <button
            onClick={handleReset}
            className="h-11 px-5 border-2 border-foreground bg-background text-sm font-semibold hover:bg-foreground hover:text-background transition-colors"
          >
            Reset
          </button>
        </div>
      )}
    </div>
  );
}
