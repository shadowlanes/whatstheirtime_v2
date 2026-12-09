import { useState, useEffect } from "react";
import "flag-icons/css/flag-icons.min.css";

const PALETTE = [
  "bg-rose-500",
  "bg-orange-500",
  "bg-amber-500",
  "bg-emerald-500",
  "bg-teal-500",
  "bg-sky-500",
  "bg-indigo-500",
  "bg-violet-500",
  "bg-fuchsia-500",
];

function colorFor(name = "") {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) | 0;
  }
  return PALETTE[Math.abs(hash) % PALETTE.length];
}

function initialsFor(name = "") {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

const SIZES = {
  sm: { box: "w-10 h-10", text: "text-sm", flag: "w-4 h-3" },
  md: { box: "w-12 h-12", text: "text-base", flag: "w-5 h-[15px]" },
};

/**
 * Round avatar for a friend: Gravatar photo when available, otherwise colored initials.
 * The country flag sits as a small badge on the bottom-right corner.
 */
export function FriendAvatar({ name, avatarUrl, countryCode, size = "md" }) {
  const [failed, setFailed] = useState(false);
  const s = SIZES[size] ?? SIZES.md;

  // Retry if the URL changes (e.g. after editing the email)
  useEffect(() => setFailed(false), [avatarUrl]);

  const showPhoto = avatarUrl && !failed;

  return (
    <div className={`relative ${s.box} flex-shrink-0`}>
      {showPhoto ? (
        <img
          src={avatarUrl}
          alt={name}
          loading="lazy"
          onError={() => setFailed(true)}
          className={`${s.box} rounded-full object-cover shadow-inner bg-muted`}
        />
      ) : (
        <div
          className={`${s.box} ${colorFor(name)} rounded-full flex items-center justify-center text-white font-bold ${s.text} shadow-inner select-none`}
          aria-label={name}
        >
          {initialsFor(name)}
        </div>
      )}
      {countryCode && (
        <span
          className={`fi fi-${countryCode.toLowerCase()} absolute -bottom-0.5 -right-0.5 ${s.flag} rounded-[3px] ring-2 ring-card bg-cover`}
        />
      )}
    </div>
  );
}
