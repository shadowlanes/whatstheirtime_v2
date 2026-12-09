-- Some networks drop connections to gravatar.com but reach secure.gravatar.com.
-- Repoint existing avatar URLs to the secure host.
UPDATE "friend"
SET "avatar_url" = 'https://secure.gravatar.com/' || substring("avatar_url" from length('https://gravatar.com/') + 1)
WHERE "avatar_url" LIKE 'https://gravatar.com/%';
