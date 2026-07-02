create extension if not exists "pgcrypto";

do $$ begin
  create type activity_type as enum ('evento', 'clase gratis', 'otro');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type activity_status as enum ('programada', 'pendiente_reporte', 'reportada', 'cancelada');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type contact_role as enum ('secretario', 'apoyo_1', 'apoyo_2', 'informativo');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type conversation_step as enum ('awaiting_attendees', 'awaiting_enrollments', 'awaiting_instructor', 'complete');
exception when duplicate_object then null;
end $$;

create table if not exists public.cities (
  id uuid primary key default gen_random_uuid(),
  country text not null default 'Peru',
  name text not null,
  created_at timestamptz not null default now(),
  unique (country, name)
);

create table if not exists public.venues (
  id uuid primary key default gen_random_uuid(),
  city_id uuid not null references public.cities(id),
  name text not null,
  address text,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (city_id, name)
);

create table if not exists public.venue_contacts (
  id uuid primary key default gen_random_uuid(),
  venue_id uuid not null references public.venues(id) on delete cascade,
  role contact_role not null,
  display_name text,
  email text not null,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.monthly_uploads (
  id uuid primary key default gen_random_uuid(),
  month text not null,
  uploaded_by_email text,
  source_filename text,
  status text not null default 'validated',
  created_at timestamptz not null default now()
);

create table if not exists public.activities (
  id uuid primary key default gen_random_uuid(),
  monthly_upload_id uuid references public.monthly_uploads(id),
  country text not null default 'Peru',
  city text not null,
  venue text not null,
  summary_name text not null,
  title text not null,
  activity_type activity_type not null,
  starts_at timestamptz,
  ends_at timestamptz not null,
  report_due_at timestamptz not null,
  secretary_email text not null,
  support_1_email text,
  support_2_email text,
  info_emails text,
  status activity_status not null default 'programada',
  created_at timestamptz not null default now()
);

create index if not exists activities_report_due_at_idx on public.activities(report_due_at);
create index if not exists activities_city_venue_idx on public.activities(city, venue);
create index if not exists activities_secretary_email_idx on public.activities(secretary_email);

create table if not exists public.activity_reports (
  id uuid primary key default gen_random_uuid(),
  activity_id uuid not null references public.activities(id) on delete cascade,
  attendees integer,
  enrollments integer,
  instructor_name text,
  reported_by_email text,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  constraint non_negative_attendees check (attendees is null or attendees >= 0),
  constraint non_negative_enrollments check (enrollments is null or enrollments >= 0)
);

create table if not exists public.bot_messages (
  id uuid primary key default gen_random_uuid(),
  activity_id uuid references public.activities(id) on delete cascade,
  recipient_email text not null,
  message_kind text not null,
  sent_at timestamptz not null default now(),
  response_text text,
  created_at timestamptz not null default now()
);

create table if not exists public.bot_conversations (
  id uuid primary key default gen_random_uuid(),
  activity_id uuid not null references public.activities(id) on delete cascade,
  participant_email text not null,
  step conversation_step not null default 'awaiting_attendees',
  last_prompt_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (activity_id, participant_email)
);

create index if not exists activity_reports_activity_id_idx on public.activity_reports(activity_id);
create index if not exists bot_conversations_participant_step_idx
  on public.bot_conversations(participant_email, step);

create or replace view public.dashboard_activity_metrics as
select
  a.id,
  a.city,
  a.venue,
  a.summary_name,
  a.title,
  a.activity_type,
  a.ends_at,
  a.status,
  r.attendees,
  r.enrollments,
  r.instructor_name,
  case
    when a.status = 'cancelada' then 'gris'
    when r.attendees is null then 'rojo_critico'
    when r.attendees = 0 then 'rojo_critico'
    when coalesce(r.enrollments, 0)::numeric / nullif(r.attendees, 0) >= 0.5 then 'verde'
    when coalesce(r.enrollments, 0)::numeric / nullif(r.attendees, 0) >= 0.25 then 'amarillo'
    else 'rojo'
  end as bsc_color
from public.activities a
left join public.activity_reports r on r.activity_id = a.id;

create or replace view public.dashboard_monthly_summary as
select
  to_char(date_trunc('month', ends_at at time zone 'America/Lima'), 'YYYY-MM') as month,
  count(*) as activities_total,
  count(*) filter (where status = 'cancelada') as activities_cancelled,
  count(*) filter (where status <> 'cancelada' and attendees is null) as activities_pending,
  coalesce(sum(attendees), 0) as attendees_total,
  coalesce(sum(enrollments), 0) as enrollments_total,
  case
    when coalesce(sum(attendees), 0) = 0 then 0
    else round(coalesce(sum(enrollments), 0)::numeric / nullif(sum(attendees), 0), 4)
  end as conversion_rate
from public.dashboard_activity_metrics
group by 1
order by 1 desc;
