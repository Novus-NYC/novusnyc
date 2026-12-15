-- An owner switch for the member handbook acknowledgment popup, off while the
-- handbook is rewritten. The page, the popup and past acknowledgments stay;
-- turn it back on from Admin › Policy.
alter table public.site_settings
  add column if not exists handbook_ack_enabled boolean not null default true;

update public.site_settings set handbook_ack_enabled = false where id = 'singleton';
