-- P-08 (111th run): profiles.updated_at was writable by the resident and set by nothing else. ADR-003 §4 syncs by
-- updated_at, so the server sets it on every update and the app can no longer write it.
create function public.touch_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
revoke execute on function public.touch_updated_at() from public, anon, authenticated;

create trigger profiles_touch_updated_at
  before update on public.profiles
  for each row execute function public.touch_updated_at();

revoke update (updated_at) on public.profiles from authenticated;
