do $$ begin
  create type conversation_step as enum ('awaiting_attendees', 'awaiting_enrollments', 'awaiting_instructor', 'complete');
exception when duplicate_object then null;
end $$;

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

create index if not exists bot_conversations_participant_step_idx
  on public.bot_conversations(participant_email, step);
