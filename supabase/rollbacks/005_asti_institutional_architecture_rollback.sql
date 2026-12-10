-- Reversible rollback for 005_asti_institutional_architecture.sql
-- Drops only the additive tables and columns introduced in migration 005.
-- Preserves all records in institutional_enquiries, email_deliveries and audit_events.

drop table if exists public.admin_audit_logs;
drop table if exists public.admin_users;
drop table if exists public.news_updates;
drop table if exists public.impact_reports;
drop table if exists public.impact_indicators;
drop table if exists public.partnership_relationships;
drop table if exists public.partner_organisations;
drop table if exists public.programme_reports;
drop table if exists public.programme_beneficiaries;
drop table if exists public.programme_activities;
drop table if exists public.institutional_missions;

drop index if exists public.institutional_enquiries_programme_idx;

alter table public.institutional_enquiries
  drop column if exists programme_code,
  drop column if exists institutional_category,
  drop column if exists collaboration_interests,
  drop column if exists assigned_to,
  drop column if exists follow_up_notes;

drop table if exists public.programmes;
drop table if exists public.institutional_leadership;
drop table if exists public.governance_bodies;
drop table if exists public.institution_profile;
