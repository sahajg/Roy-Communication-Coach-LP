begin;

create table public.masterclass_registrations (
  submission_id uuid primary key,
  name text not null check (length(name) between 1 and 100),
  email text not null check (length(email) between 3 and 254),
  phone text not null check (phone ~ '^[+][1-9][0-9]{6,14}$'),
  experience text not null check (length(experience) between 1 and 80),
  submitted_at timestamptz not null default now()
);

create index masterclass_registrations_email_idx on public.masterclass_registrations (email);
create index masterclass_registrations_phone_idx on public.masterclass_registrations (phone);

create table public.masterclass_purchases (
  payment_id text primary key,
  order_id text,
  buyer_name text,
  buyer_email text,
  buyer_phone text,
  amount_paise integer not null check (amount_paise > 0),
  currency text not null check (currency = 'INR'),
  paid_at timestamptz not null,
  recorded_at timestamptz not null default now()
);

alter table public.masterclass_registrations enable row level security;
alter table public.masterclass_purchases enable row level security;

revoke all on public.masterclass_registrations, public.masterclass_purchases from public, anon, authenticated;
grant insert, select on public.masterclass_registrations, public.masterclass_purchases to service_role;

create view public.masterclass_buyer_list with (security_invoker = true) as
select
  purchase.*,
  registration.submission_id as matched_submission_id,
  registration.name as registered_name,
  registration.email as registered_email,
  registration.phone as registered_phone
from public.masterclass_purchases purchase
left join lateral (
  select distinct on (lead.email) lead.*
  from public.masterclass_registrations lead
  where lead.email = purchase.buyer_email or lead.phone = purchase.buyer_phone
  order by lead.email, lead.submitted_at desc, lead.submission_id
) registration on not exists (
  select 1 from public.masterclass_registrations other
  where (other.email = purchase.buyer_email or other.phone = purchase.buyer_phone)
    and other.email <> registration.email
);

revoke all on public.masterclass_buyer_list from public, anon, authenticated;
grant select on public.masterclass_buyer_list to service_role;

commit;
