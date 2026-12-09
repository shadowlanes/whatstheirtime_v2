import { useState, useEffect, useRef } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Button } from "@/components/ui/button";
import { Pencil, Trash2, GripVertical, MoreVertical } from "lucide-react";
import { FriendAvatar } from "@/components/FriendAvatar";
import { getOffsetTime, formatTime, getDayNightState, getDayNightDisplay } from "@/utils/timeUtils";
import { getWeatherForCity } from "@/utils/weatherUtils";

/** Mobile "⋮" menu with Edit / Delete. Closes on outside tap or Escape. */
function RowMenu({ friend, onEdit, onDelete }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    const close = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const pick = (action) => {
    setOpen(false);
    action(friend);
  };

  return (
    <div ref={ref} className="relative">
      <button
        className="w-11 h-11 flex items-center justify-center text-muted-foreground hover:bg-foreground hover:text-background transition-colors"
        aria-label={`Actions for ${friend.name}`}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        onPointerDown={(e) => e.stopPropagation()}
      >
        <MoreVertical className="h-5 w-5" strokeWidth={2} />
      </button>
      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full z-30 min-w-36 bg-background border-2 border-foreground"
          onPointerDown={(e) => e.stopPropagation()}
        >
          <button
            role="menuitem"
            className="w-full h-11 px-4 flex items-center gap-3 text-sm font-semibold hover:bg-muted"
            onClick={() => pick(onEdit)}
          >
            <Pencil className="h-4 w-4" strokeWidth={2} />
            Edit
          </button>
          <button
            role="menuitem"
            className="w-full h-11 px-4 flex items-center gap-3 text-sm font-semibold text-primary border-t border-foreground hover:bg-muted"
            onClick={() => pick(onDelete)}
          >
            <Trash2 className="h-4 w-4" strokeWidth={2} />
            Delete
          </button>
        </div>
      )}
    </div>
  );
}

export function FriendCard({ friend, timeOffsetMinutes = 0, onEdit, onDelete }) {
  const [weather, setWeather] = useState(null);

  useEffect(() => {
    getWeatherForCity(friend.city).then((data) => {
      setWeather(data);
    });
  }, [friend.city]);

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: friend.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  const localTime = getOffsetTime(friend.timezone_id, timeOffsetMinutes);
  const dayNightState = getDayNightState(localTime);
  const dayNightDisplay = getDayNightDisplay(dayNightState);
  const [timeDigits, timeMeridiem] = formatTime(localTime).split(" ");
  const showWeather = weather && timeOffsetMinutes === 0;
  const aqi = weather?.airQuality?.aqi;

  return (
    <div ref={setNodeRef} style={style}>
      <div className={`relative border-b border-foreground bg-background transition-colors ${isDragging ? "bg-muted z-10" : ""}`}>
        {/* Mobile layout: long-press anywhere on the row to reorder */}
        <div
          className="md:hidden grid grid-cols-[44px_minmax(0,1fr)_auto_44px] items-center gap-3 py-3.5 select-none [-webkit-touch-callout:none]"
          {...listeners}
        >
          <FriendAvatar
            name={friend.name}
            avatarUrl={friend.avatar_url}
            countryCode={friend.country_code}
          />

          <div className="min-w-0">
            <h3 className="text-[17px] font-semibold leading-tight truncate">{friend.name}</h3>
            <p className="text-[13px] text-muted-foreground truncate">{friend.city}</p>
            {showWeather && (
              <p className="text-xs text-muted-foreground truncate">
                {weather.temperature}°C
                {aqi && <> · AQI {aqi}</>}
              </p>
            )}
          </div>

          <div className="text-right">
            <p className="font-display font-extrabold text-4xl leading-none tracking-[-0.04em] tabular-nums whitespace-nowrap">
              {timeDigits}<span className="text-[11px] tracking-normal ml-0.5">{timeMeridiem}</span>
            </p>
            <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted-foreground mt-1">
              {dayNightDisplay.label}
            </p>
          </div>

          <RowMenu friend={friend} onEdit={onEdit} onDelete={onDelete} />
        </div>

        {/* Desktop layout */}
        <div className="hidden md:grid grid-cols-[28px_44px_minmax(0,1fr)_130px_200px_auto] items-center gap-4 py-4">
          <button
            className="cursor-grab active:cursor-grabbing touch-none text-[#9A9A9A] hover:text-foreground transition-colors h-11 flex items-center justify-center"
            aria-label={`Drag to reorder ${friend.name}`}
            {...attributes}
            {...listeners}
          >
            <GripVertical className="h-4 w-4" strokeWidth={2} />
          </button>

          <FriendAvatar
            name={friend.name}
            avatarUrl={friend.avatar_url}
            countryCode={friend.country_code}
          />

          <div className="min-w-0 pr-4">
            <h3 className="text-lg font-semibold truncate">{friend.name}</h3>
            <p className="text-sm text-muted-foreground truncate">{friend.city}</p>
          </div>

          {/* Weather & Air Quality - only at current time */}
          <div className="text-right text-sm leading-normal">
            {showWeather && (
              <>
                <div className="whitespace-nowrap">{weather.temperature}°C</div>
                {aqi && (
                  <div className="text-muted-foreground whitespace-nowrap">
                    AQI {weather.airQuality.label} {aqi}
                  </div>
                )}
              </>
            )}
          </div>

          <div className="text-right">
            <p className="font-display font-extrabold text-[44px] leading-none tracking-[-0.04em] tabular-nums whitespace-nowrap">
              {timeDigits}<span className="text-sm tracking-normal ml-1">{timeMeridiem}</span>
            </p>
            <p className="text-xs font-semibold uppercase tracking-[0.06em] text-muted-foreground mt-1">
              {dayNightDisplay.label}
            </p>
          </div>

          <div className="flex">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => onEdit(friend)}
              className="text-muted-foreground"
              aria-label={`Edit ${friend.name}`}
            >
              <Pencil className="h-4 w-4" strokeWidth={2} />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => onDelete(friend)}
              className="text-muted-foreground"
              aria-label={`Delete ${friend.name}`}
            >
              <Trash2 className="h-4 w-4" strokeWidth={2} />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
