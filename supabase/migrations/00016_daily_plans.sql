create table daily_plans (
  id uuid default gen_random_uuid() primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  plan_date date not null,
  plan_data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id, plan_date)
);

alter table daily_plans enable row level security;

create policy "Users can view own daily plans"
  on daily_plans for select
  using (auth.uid() = user_id);

create policy "Users can insert own daily plans"
  on daily_plans for insert
  with check (auth.uid() = user_id);

create policy "Users can update own daily plans"
  on daily_plans for update
  using (auth.uid() = user_id);

create policy "Users can delete own daily plans"
  on daily_plans for delete
  using (auth.uid() = user_id);
