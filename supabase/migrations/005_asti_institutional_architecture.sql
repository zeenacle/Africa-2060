-- ASTI Institutional Architecture Migration (Additive & Reversible)
-- Run after 001, 002, 003 and 004.
-- Preserves all existing records in institutional_enquiries, email_deliveries and audit_events.

create extension if not exists pgcrypto;

-- ============================================================================
-- A. INSTITUTIONAL MANAGEMENT
-- ============================================================================

create table if not exists public.institution_profile (
  id text primary key default 'asti',
  short_name text not null,
  full_name text not null,
  tagline text not null,
  umbrella_network text not null,
  founding_origin text not null,
  description text not null,
  mission text not null,
  vision text not null,
  core_values text[] not null default '{}',
  updated_at timestamptz not null default now()
);

create table if not exists public.institutional_leadership (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  layer text not null check (layer in ('network', 'governing_board', 'presidency', 'founder', 'programme_coordinator')),
  title text not null,
  person_name text,
  role_description text not null,
  parent_code text references public.institutional_leadership(code) on delete set null,
  programme_code text,
  asset_path text,
  display_order integer not null default 0,
  is_public boolean not null default true,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists institutional_leadership_layer_order_idx
  on public.institutional_leadership (layer, display_order);

-- ============================================================================
-- B. PROGRAMME MANAGEMENT
-- ============================================================================

create table if not exists public.programmes (
  code text primary key check (code in ('YEP', 'EIP', 'EDP', 'LDP', 'SPP', 'JCP')),
  slug text not null unique,
  name text not null,
  tagline text not null,
  summary text not null,
  overview text not null,
  objectives jsonb not null default '[]'::jsonb,
  intervention_areas jsonb not null default '[]'::jsonb,
  flagship_initiatives jsonb not null default '[]'::jsonb,
  expected_outcomes jsonb not null default '[]'::jsonb,
  status text not null default 'active' check (status in ('planned', 'active', 'paused', 'concluded')),
  coordinator_leadership_code text references public.institutional_leadership(code) on delete set null,
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.programme_activities (
  id uuid primary key default gen_random_uuid(),
  programme_code text not null references public.programmes(code) on delete restrict,
  title text not null,
  description text not null,
  location text,
  status text not null default 'planned' check (status in ('planned', 'active', 'completed', 'cancelled')),
  start_date date,
  end_date date,
  delivery_partners text[] not null default '{}',
  created_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists programme_activities_programme_status_idx
  on public.programme_activities (programme_code, status, created_at desc);

create table if not exists public.programme_beneficiaries (
  id uuid primary key default gen_random_uuid(),
  programme_code text not null references public.programmes(code) on delete restrict,
  activity_id uuid references public.programme_activities(id) on delete set null,
  cohort_name text not null,
  location text,
  demographic_group text,
  participant_count integer not null default 0 check (participant_count >= 0),
  participation_status text not null default 'enrolled' check (participation_status in ('enrolled', 'active', 'completed', 'withdrawn')),
  notes text,
  recorded_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists programme_beneficiaries_programme_idx
  on public.programme_beneficiaries (programme_code, created_at desc);

create table if not exists public.programme_reports (
  id uuid primary key default gen_random_uuid(),
  programme_code text not null references public.programmes(code) on delete restrict,
  reporting_period text not null,
  title text not null,
  summary text not null,
  outputs jsonb not null default '[]'::jsonb,
  challenges text,
  next_steps text,
  status text not null default 'draft' check (status in ('draft', 'submitted', 'reviewed', 'approved')),
  submitted_by text,
  reviewed_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists programme_reports_programme_period_idx
  on public.programme_reports (programme_code, reporting_period, created_at desc);

-- ============================================================================
-- C. PARTNERSHIPS MANAGEMENT (ADDITIVE EXTENSIONS + NEW TABLES)
-- ============================================================================

alter table public.institutional_enquiries
  add column if not exists programme_code text references public.programmes(code) on delete set null,
  add column if not exists institutional_category text,
  add column if not exists collaboration_interests text[] not null default '{}',
  add column if not exists assigned_to text,
  add column if not exists follow_up_notes text;

create index if not exists institutional_enquiries_programme_idx
  on public.institutional_enquiries (programme_code, created_at desc)
  where programme_code is not null;

-- Safely widen type checks to include 'partnership' while preserving legacy rows.
do $$
begin
  if exists (
    select 1 from pg_constraint
    where conname = 'institutional_enquiries_type_check'
      and conrelid = 'public.institutional_enquiries'::regclass
  ) then
    alter table public.institutional_enquiries drop constraint institutional_enquiries_type_check;
  end if;
  alter table public.institutional_enquiries
    add constraint institutional_enquiries_type_check
    check (type in ('investment', 'partner', 'partnership', 'contact'));

  if exists (
    select 1 from pg_constraint
    where conname = 'email_deliveries_type_check'
      and conrelid = 'public.email_deliveries'::regclass
  ) then
    alter table public.email_deliveries drop constraint email_deliveries_type_check;
  end if;
  alter table public.email_deliveries
    add constraint email_deliveries_type_check
    check (type in ('investment', 'partner', 'partnership', 'contact'));

  if exists (
    select 1 from pg_constraint
    where conname = 'audit_events_type_check'
      and conrelid = 'public.audit_events'::regclass
  ) then
    alter table public.audit_events drop constraint audit_events_type_check;
  end if;
  alter table public.audit_events
    add constraint audit_events_type_check
    check (type in ('investment', 'partner', 'partnership', 'contact'));
end $$;

create table if not exists public.partner_organisations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null check (category in (
    'Government',
    'Universities & Research',
    'Private Sector',
    'Development Organisations',
    'Community Organisation'
  )),
  country text,
  website text,
  contact_name text,
  contact_email text,
  programme_codes text[] not null default '{}',
  collaboration_interests text[] not null default '{}',
  status text not null default 'prospect' check (status in (
    'prospect',
    'assessment',
    'due_diligence',
    'active',
    'paused',
    'concluded'
  )),
  agreement_summary text,
  next_follow_up_at timestamptz,
  source_enquiry_id uuid references public.institutional_enquiries(id) on delete set null,
  is_public boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists partner_organisations_status_idx
  on public.partner_organisations (status, updated_at desc);

create table if not exists public.partnership_relationships (
  id uuid primary key default gen_random_uuid(),
  partner_id uuid not null references public.partner_organisations(id) on delete cascade,
  interaction_type text not null check (interaction_type in (
    'enquiry_review',
    'assessment',
    'due_diligence',
    'meeting',
    'agreement',
    'follow_up',
    'review'
  )),
  summary text not null,
  next_action text,
  follow_up_date date,
  recorded_by text,
  created_at timestamptz not null default now()
);

create index if not exists partnership_relationships_partner_idx
  on public.partnership_relationships (partner_id, created_at desc);

-- ============================================================================
-- D. IMPACT MANAGEMENT
-- ============================================================================

create table if not exists public.impact_indicators (
  id uuid primary key default gen_random_uuid(),
  programme_code text not null references public.programmes(code) on delete restrict,
  dimension text not null check (dimension in ('reach', 'capability', 'opportunity', 'outcome')),
  code text not null unique,
  name text not null,
  description text not null,
  unit text not null,
  target_description text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists impact_indicators_programme_dimension_idx
  on public.impact_indicators (programme_code, dimension);

create table if not exists public.impact_reports (
  id uuid primary key default gen_random_uuid(),
  programme_code text not null references public.programmes(code) on delete restrict,
  reporting_period text not null,
  title text not null,
  summary text not null,
  metrics jsonb not null default '{}'::jsonb,
  employment_metrics jsonb not null default '{}'::jsonb,
  evidence_references jsonb not null default '[]'::jsonb,
  verification_status text not null default 'draft' check (verification_status in (
    'draft',
    'submitted',
    'verified',
    'published',
    'rejected'
  )),
  verified_by text,
  verified_at timestamptz,
  published_at timestamptz,
  created_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists impact_reports_programme_status_idx
  on public.impact_reports (programme_code, verification_status, reporting_period);

-- ============================================================================
-- E. COMMUNICATION MANAGEMENT
-- ============================================================================

create table if not exists public.news_updates (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  category text not null check (category in (
    'Programme update',
    'Development insight',
    'Opportunity notice',
    'Institutional announcement'
  )),
  summary text not null,
  body text not null,
  programme_code text references public.programmes(code) on delete set null,
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  published_at timestamptz,
  author_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists news_updates_status_published_idx
  on public.news_updates (status, published_at desc);

-- ============================================================================
-- F. ADMINISTRATION AND GOVERNANCE
-- ============================================================================

create table if not exists public.admin_users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  full_name text not null,
  role text not null check (role in (
    'super_admin',
    'governing_board',
    'president',
    'programme_coordinator',
    'communications_admin'
  )),
  assigned_programme_codes text[] not null default '{}',
  token_hash text not null unique,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.admin_audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id text not null,
  actor_role text not null,
  action text not null,
  resource_type text not null,
  resource_id text,
  programme_code text,
  metadata jsonb not null default '{}'::jsonb,
  request_id text,
  created_at timestamptz not null default now()
);

create index if not exists admin_audit_logs_created_idx
  on public.admin_audit_logs (created_at desc);

create index if not exists admin_audit_logs_resource_idx
  on public.admin_audit_logs (resource_type, resource_id, created_at desc);

-- ============================================================================
-- ROW LEVEL SECURITY (SERVER-ONLY SERVICE ROLE ACCESS)
-- ============================================================================

alter table public.institution_profile enable row level security;
alter table public.institutional_leadership enable row level security;
alter table public.programmes enable row level security;
alter table public.programme_activities enable row level security;
alter table public.programme_beneficiaries enable row level security;
alter table public.programme_reports enable row level security;
alter table public.partner_organisations enable row level security;
alter table public.partnership_relationships enable row level security;
alter table public.impact_indicators enable row level security;
alter table public.impact_reports enable row level security;
alter table public.news_updates enable row level security;
alter table public.admin_users enable row level security;
alter table public.admin_audit_logs enable row level security;

-- ============================================================================
-- AUTHORITATIVE ASTI SEED DATA (IDEMPOTENT)
-- ============================================================================

insert into public.institution_profile (
  id, short_name, full_name, tagline, umbrella_network, founding_origin,
  description, mission, vision, core_values
) values (
  'asti',
  'ASTI',
  'African STI Transformation Initiative',
  'Transforming Lives. Building Africa.',
  'Zeenacle Network',
  'Veritas University, Abuja',
  'ASTI is an independent Pan-African development initiative committed to transforming lives and building Africa through opportunity, collaboration and sustainable progress.',
  'To advance Africa''s development by empowering people, promoting innovation and entrepreneurship, strengthening leadership, and building strategic partnerships that create opportunities and support sustainable progress.',
  'A prosperous, inclusive, self-reliant and globally competitive Africa, where every generation can contribute meaningfully to the continent''s future.',
  array['Integrity', 'Inclusiveness', 'Innovation', 'Collaboration', 'Accountability', 'Sustainability']
) on conflict (id) do nothing;

insert into public.institutional_leadership (
  code, layer, title, person_name, role_description, parent_code, programme_code, asset_path, display_order
) values
  ('ZEENACLE_NETWORK', 'network', 'Zeenacle Network', null,
   'Overarching institutional network providing the founding mandate, values and long-term strategic context for ASTI.',
   null, null, null, 1),
  ('GOVERNING_BOARD', 'governing_board', 'Governing Board', null,
   'Provides independent oversight, strategic direction and fiduciary accountability.',
   'ZEENACLE_NETWORK', null, null, 2),
  ('PRESIDENT', 'presidency', 'President', null,
   'Chief executive leader of ASTI responsible for translating board-approved strategy into action and coordinating programme leadership.',
   'GOVERNING_BOARD', null, null, 3),
  ('COORD_YEP', 'programme_coordinator', 'Youth Empowerment Coordinator', null,
   'Coordinates skills, employability, mentorship and pathways that enable young people to participate in education, work and enterprise.',
   'PRESIDENT', 'YEP', null, 4),
  ('COORD_EIP', 'programme_coordinator', 'Entrepreneurship & Innovation Coordinator', null,
   'Leads support for founders, startups and innovative solutions through incubation, capability development and market access.',
   'PRESIDENT', 'EIP', null, 5),
  ('COORD_EDP', 'programme_coordinator', 'Economic Development Coordinator', null,
   'Coordinates local industry, enterprise growth, investment and productive economic opportunities across Nigerian and African communities.',
   'PRESIDENT', 'EDP', null, 6),
  ('COORD_LDP', 'programme_coordinator', 'Leadership Development Coordinator', null,
   'Oversees leadership learning, ethical development, mentorship and institutional capacity-building for current and emerging leaders.',
   'PRESIDENT', 'LDP', null, 7),
  ('COORD_SPP', 'programme_coordinator', 'Strategic Partnership Coordinator', null,
   'Manages the development of credible institutional relationships and ensures collaboration agreements deliver defined public value.',
   'PRESIDENT', 'SPP', null, 8),
  ('COORD_JCP', 'programme_coordinator', 'Job Creation Coordinator', null,
   'Leads the 100 million jobs mission, coordinating skills, employers, enterprise, investment and verified employment outcomes beginning in Nigeria.',
   'PRESIDENT', 'JCP', null, 9),
  ('FOUNDER_AGADA_EDWARD', 'founder', 'Founder and Group CEO', 'Mr. Agada Edward',
   'Co-founder of ASTI.', 'ZEENACLE_NETWORK', null, '/assets/founder-agada-edward.svg', 10),
  ('FOUNDER_ZINKUR_DASHE', 'founder', 'Founder and Group CMO', 'Mr. Zinkur Dashe',
   'Co-founder of ASTI.', 'ZEENACLE_NETWORK', null, '/assets/founder-zinkur-dashe.svg', 11),
  ('FOUNDER_JUDE_JACOB', 'founder', 'Founder and Group COO', 'Mr. Jude Jacob',
   'Co-founder of ASTI.', 'ZEENACLE_NETWORK', null, '/assets/founder-jude-jacob.svg', 12),
  ('FOUNDER_DAVID_YAKUBU', 'founder', 'Founder and Group CSO', 'David Yakubu',
   'Co-founder of ASTI.', 'ZEENACLE_NETWORK', null, '/assets/founder-david-yakubu.svg', 13)
on conflict (code) do nothing;

insert into public.programmes (
  code, slug, name, tagline, summary, overview, objectives, intervention_areas, flagship_initiatives, expected_outcomes, status, coordinator_leadership_code, display_order
) values
  ('YEP', 'youth-empowerment', 'Youth Empowerment Programme',
   'Expanding the skills, confidence, connections and economic pathways available to Africa''s young people.',
   'Skills, employability, mentorship and economic participation for African young people.',
   'The Youth Empowerment Programme (YEP) combines technical and digital skills with employability, mentorship, work placement and community engagement.',
   '["Expand vocational and digital capability","Connect young people to apprenticeships and employers","Strengthen mentorship and community participation"]'::jsonb,
   '["Vocational skills","Digital literacy","Employment pathways","Career development","Community participation","Economic inclusion"]'::jsonb,
   '["ASTI Youth Opportunity Movement","Skills and Employability Initiative","Youth Apprenticeship Programme","Youth Career Development Programme"]'::jsonb,
   '["Improved capability","Greater access","Economic participation","Sustained networks"]'::jsonb,
   'active', 'COORD_YEP', 1),
  ('EIP', 'entrepreneurship-innovation', 'Entrepreneurship & Innovation Programme',
   'Building an African enterprise ecosystem that moves ideas from validation to sustainable value.',
   'Enterprise support, startup development and innovation-led opportunity.',
   'The Entrepreneurship and Innovation Programme (EIP) supports startups, emerging businesses and innovators to develop viable solutions, strengthen management capability and access enabling partnerships.',
   '["Support startup validation and incubation","Strengthen SME management and finance readiness","Expand market access and innovation networks"]'::jsonb,
   '["Startup development","Incubation","Entrepreneurship education","SME development","Finance readiness","Market access"]'::jsonb,
   '["ASTI Enterprise and Innovation Fund","ASTI Startup Development Programme","ASTI Innovation Challenge","ASTI Business Incubation Programme"]'::jsonb,
   '["Viable ventures","Growth capacity","Capital access","Innovation networks"]'::jsonb,
   'active', 'COORD_EIP', 2),
  ('EDP', 'economic-development', 'Economic Development Programme',
   'Strengthening local productive capacity, enterprise ecosystems and inclusive employment across African communities.',
   'Local industry, investment, enterprise growth and employment generation.',
   'The Economic Development Programme (EDP) supports local industries, enterprise networks, agricultural value chains and investment opportunities that enable people to earn, contribute and build stronger communities.',
   '["Strengthen local industry and agricultural value chains","Mobilise credible investment around locally assessed opportunities","Generate productive local employment"]'::jsonb,
   '["Local industry","Agricultural value chains","Enterprise support","Investment mobilisation","Employment generation","Market development"]'::jsonb,
   '["ASTI Enterprise Development Initiative","Local Industry Development Programme","Employment Creation Initiative","State Economic Development Projects"]'::jsonb,
   '["Stronger enterprises","Productive employment","Investment visibility","Resilient markets"]'::jsonb,
   'active', 'COORD_EDP', 3),
  ('LDP', 'leadership-development', 'Leadership Development Programme',
   'Developing ethical, competent and development-oriented leaders across public, private and community life.',
   'Ethical public, community and institutional leadership for Africa''s future.',
   'The Leadership Development Programme (LDP) prepares emerging and established leaders to serve with integrity, evidence, inclusion and a clear commitment to development outcomes.',
   '["Build ethical public and community leadership","Advance nonpartisan, evidence-informed policy literacy","Strengthen institutional governance capacity"]'::jsonb,
   '["Public leadership","Policy education","Youth leadership","Community leadership","Institutional capacity","Civic participation"]'::jsonb,
   '["ASTI African Young Leaders Fellowship","ASTI Emerging Leaders Programme","Governance and Public Policy Dialogue","Community Leadership Initiative"]'::jsonb,
   '["Ethical practice","Institutional competence","Policy literacy","Civic contribution"]'::jsonb,
   'active', 'COORD_LDP', 4),
  ('SPP', 'strategic-partnership', 'Strategic Partnership Programme',
   'Creating accountable cooperation across governments, institutions, enterprises, investors and development organisations.',
   'Cooperation among governments, universities, businesses and development partners.',
   'The Strategic Partnership Programme (SPP) convenes and coordinates institutions around clearly defined development priorities with agreed roles, safeguarding and measurable outputs.',
   '["Build accountable cross-sector partnerships","Conduct structured discovery and due diligence","Ensure formal agreements deliver public value"]'::jsonb,
   '["Government","Public-private cooperation","Academic collaboration","Corporate partnerships","Development cooperation","African collaboration"]'::jsonb,
   '["ASTI Government Partnership Framework","ASTI Institutional Collaboration Programme","ASTI Private Sector Partnership Initiative","ASTI Africa Development Partnership Network"]'::jsonb,
   '["Clear alignment","Shared delivery","Expanded reach","Transparent accountability"]'::jsonb,
   'active', 'COORD_SPP', 5),
  ('JCP', 'job-creation', 'Job Creation Programme',
   'Creating 100 million jobs across Africa—beginning with Nigeria—and building inclusive pathways to decent work and enterprise.',
   'Creating 100 million jobs across Africa, starting with Nigeria.',
   'The ASTI Job Creation Programme (JCP) brings together skills development, enterprise support, employers, investors and public institutions around measurable employment outcomes.',
   '["Advance the 100 million jobs mission beginning in Nigeria","Align skills and apprenticeships with verified employer demand","Scale SMEs and digital work pathways with verified impact"]'::jsonb,
   '["Skills and employability","Enterprise creation","Industry partnerships","SME growth","Digital and remote work","Inclusive opportunity"]'::jsonb,
   '["100 Million Jobs Initiative","Work in Nigeria","One Million Small Businesses","Africa Jobs Acceleration Alliance"]'::jsonb,
   '["100 million jobs","Better pathways","Growing employers","Verified impact"]'::jsonb,
   'active', 'COORD_JCP', 6)
on conflict (code) do nothing;
