-- Configure these two secrets in Supabase Vault before running this script:
--   afterhours_project_url = https://<project-ref>.supabase.co
--   afterhours_push_webhook_secret = the same value as PUSH_WEBHOOK_SECRET
-- Enable pg_cron, pg_net, and Vault from Supabase Dashboard if not already enabled.
--
-- This recurring worker retries due deliveries and checks Expo receipts.
-- Receipt polling is delayed until 15 minutes after the Expo ticket is issued.
-- Expo does not offer a send idempotency key; a timeout after Expo accepts a
-- request can still result in a duplicate when the worker retries it.
-- pg_net stores request headers while requests are queued; use Vault-backed
-- secrets and restrict database access accordingly.

do $$
begin
  if not exists (
    select 1
    from vault.decrypted_secrets
    where name = 'afterhours_project_url'
  ) then
    raise exception 'Vault secret afterhours_project_url is required';
  end if;

  if not exists (
    select 1
    from vault.decrypted_secrets
    where name = 'afterhours_push_webhook_secret'
  ) then
    raise exception 'Vault secret afterhours_push_webhook_secret is required';
  end if;
end
$$;

select cron.unschedule(jobid)
from cron.job
where jobname = 'afterhours-push-delivery-worker';

select cron.schedule(
  'afterhours-push-delivery-worker',
  '* * * * *',
  $job$
    select net.http_post(
      url := (
        select decrypted_secret
        from vault.decrypted_secrets
        where name = 'afterhours_project_url'
      ) || '/functions/v1/send-project-push',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'x-webhook-secret', (
          select decrypted_secret
          from vault.decrypted_secrets
          where name = 'afterhours_push_webhook_secret'
        )
      ),
      body := '{"action":"process-queue"}'::jsonb
    ) as request_id;
  $job$
);
