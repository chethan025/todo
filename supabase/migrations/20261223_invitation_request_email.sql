-- Emails the owner when someone asks for an invitation on the landing page.
--
-- Sent by the database itself, through Resend (https://resend.com), after the
-- request is saved: a problem with the email never loses a request, and the
-- API key never reaches the browser. Until both secrets below exist nothing
-- is sent and requests are only saved. Add them once, in Supabase → SQL editor
-- (never in this repository):
--
--   select vault.create_secret('re_…', 'resend_api_key');
--   select vault.create_secret('you@example.com', 'invitation_notify_email');
--
-- Without a domain of your own in Resend, the address must be the one you
-- signed up to Resend with. With one, also add the sender:
--
--   select vault.create_secret('#todo <hello@your-domain>', 'invitation_from_email');
--
-- Did it send? select * from net._http_response order by created desc limit 5;

create extension if not exists pg_net with schema extensions;

-- Not reachable through the API.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create or replace function private.email_invitation_request()
returns trigger
language plpgsql
security definer -- reads the vault, which visitors can't
set search_path = ''
as $$
declare
  secrets jsonb;
  recent int;
begin
  select jsonb_object_agg(name, decrypted_secret) into secrets
  from vault.decrypted_secrets
  where name in ('resend_api_key', 'invitation_notify_email', 'invitation_from_email');

  if secrets ->> 'resend_api_key' is null or secrets ->> 'invitation_notify_email' is null then
    return null;
  end if;

  -- Someone flooding the form fills the table, not your inbox.
  select count(*) into recent from public.invitation_requests where created_at > now() - interval '1 hour';
  if recent > 20 then
    return null;
  end if;

  perform net.http_post(
    url := 'https://api.resend.com/emails',
    headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer ' || (secrets ->> 'resend_api_key')),
    body := jsonb_strip_nulls(jsonb_build_object(
      'from', coalesce(secrets ->> 'invitation_from_email', '#todo <onboarding@resend.dev>'),
      'to', jsonb_build_array(secrets ->> 'invitation_notify_email'),
      -- An odd address would make Resend refuse the whole email.
      'reply_to', case when new.email ~ '^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$' then new.email end,
      'subject', 'Invitation request from ' || regexp_replace(new.name, '\s+', ' ', 'g'),
      -- Plain text, so nothing a visitor types is treated as HTML.
      'text', format(E'%s <%s> would like an invitation to #todo.\n\n%s\n\nInvite them: Supabase > Authentication > Users > Invite user',
        new.name, new.email, coalesce(new.message, 'They didn''t say what for.'))
    )),
    timeout_milliseconds := 10000
  );
  return null;
exception when others then
  raise warning 'invitation email: %', sqlerrm;
  return null;
end;
$$;

revoke all on function private.email_invitation_request() from public, anon, authenticated;

drop trigger if exists email_invitation_request on public.invitation_requests;
create trigger email_invitation_request
  after insert on public.invitation_requests
  for each row execute function private.email_invitation_request();
