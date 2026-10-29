-- Cross-device state integrity: a write may never move a row backwards, and
-- `user_preferences` stops carrying columns the app does not store.
--
-- Supersedes the note in `20261016000000_add_cross_device_state.sql` that
-- "conflict policy is deliberately NOT enforced by the database". The client
-- still decides, but it is now a convention the database refuses to violate
-- rather than a convention the database cannot see.
--
-- Why: every upload is an unconditional upsert and the client compares
-- `updated_at` before sending. Two devices that both read, both decide they are
-- ahead, and both write can land out of order — the older record arrives last
-- and is stored. The client self-heals on the winner's next sync, but only if
-- that device ever syncs again.
--
-- These triggers compare the same ordering columns the client reconciles on and
-- drop an update that would move one backwards:
--
--   user_preferences.updated_at        Home preferences
--   user_preferences.setup_updated_at  setup completion (its own timestamp)
--   recent_content.opened_at           recent content
--   media_progress.updated_at          media progress
--
-- The drop is silent on purpose. Raising an error would turn a routine race
-- into a permanent "hasn't synced yet" badge on a device whose data the account
-- already holds; instead the write is acknowledged and the next pull adopts the
-- stored (newer) row.
--
-- Known limit: ordering still trusts the client's clock, so a badly wrong clock
-- still distorts it. Server-assigned ordering would fix clock skew but would let
-- a device that reconnects days later overwrite newer state with its stale copy,
-- which is the failure this whole design exists to prevent.

create or replace function public.cross_device_reject_stale_preferences()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if old.updated_at is not null and new.updated_at < old.updated_at then
    return null;
  end if;
  return new;
end;
$$;

create or replace function public.cross_device_reject_stale_setup()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if old.setup_updated_at is not null and new.setup_updated_at < old.setup_updated_at then
    return null;
  end if;
  return new;
end;
$$;

create or replace function public.cross_device_reject_stale_recent()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if old.opened_at is not null and new.opened_at < old.opened_at then
    return null;
  end if;
  return new;
end;
$$;

-- `before update` rather than `before update of updated_at`: it also covers a
-- client that changes content without sending a timestamp, and is a no-op when
-- the ordering column did not move. The two biases on the shared preferences
-- row cannot interfere — each only compares its own column, and a stale value
-- on one never cancels a fresh value on the other.

drop trigger if exists user_preferences_reject_stale_preferences on public.user_preferences;
create trigger user_preferences_reject_stale_preferences
  before update on public.user_preferences
  for each row execute function public.cross_device_reject_stale_preferences();

drop trigger if exists user_preferences_reject_stale_setup on public.user_preferences;
create trigger user_preferences_reject_stale_setup
  before update on public.user_preferences
  for each row execute function public.cross_device_reject_stale_setup();

drop trigger if exists recent_content_reject_stale on public.recent_content;
create trigger recent_content_reject_stale
  before update on public.recent_content
  for each row execute function public.cross_device_reject_stale_recent();

drop trigger if exists media_progress_reject_stale on public.media_progress;
create trigger media_progress_reject_stale
  before update on public.media_progress
  for each row execute function public.cross_device_reject_stale_preferences();

-- Unused columns. `section_order` and `quick_actions` were always written as
-- empty arrays and never read; `home_personalization_enabled` was always
-- written as `true` and never read, while the switch that actually drives
-- rendering lives in the local profile (a remote row must not be able to turn
-- personalization back on). A column the app cannot honour is worse than no
-- column: it invites a future reader to trust it.
alter table public.user_preferences drop column if exists section_order;
alter table public.user_preferences drop column if exists quick_actions;
alter table public.user_preferences drop column if exists home_personalization_enabled;
