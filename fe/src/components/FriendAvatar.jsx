import { useState, useEffect } from "react";

function initialFor(name = "") {
  const first = name.trim()[0];
  return first ? first.toUpperCase() : "?";
}

/**
 * Square 44px tile for a friend: Gravatar photo when available, otherwise their initial.
 * A small bordered country-code badge sits on the bottom-right corner.
 */
export function FriendAvatar({ name, avatarUrl, countryCode }) {
  const [failed, setFailed] = useState(false);

  // Retry if the URL changes (e.g. after editing the email)
  useEffect(() => setFailed(false), [avatarUrl]);

  const showPhoto = avatarUrl && !failed;

  return (
    <div className="relative w-11 h-11 flex-shrink-0">
      {showPhoto ? (
        <img
          src={avatarUrl}
          alt={name}
          loading="lazy"
          onError={() => setFailed(true)}
          className="w-11 h-11 object-cover bg-muted"
        />
      ) : (
        <div
          className="w-11 h-11 bg-muted flex items-center justify-center font-bold text-base text-foreground select-none"
          aria-label={name}
        >
          {initialFor(name)}
        </div>
      )}
      {countryCode && (
        <span className="absolute -right-1.5 -bottom-1 bg-background border border-foreground px-[3px] text-[9px] font-bold leading-[13px] uppercase">
          {countryCode}
        </span>
      )}
    </div>
  );
}
