-- ASTI Institutional Architecture Migration (Additive & Reversible)
-- Run after 001, 002, 003 and 004 in the Supabase SQL Editor.
-- Aligned with the approved ASTI Institutional Framework:
--   Zeenacle Network
--   -> ASTI Governing Board (22 Members: Senate Council [15] + Board of Trustees [7])
--   -> President
--   -> Central Executive Leadership (5 Executive Directorates)
--   -> Directorate of Programmes (6 Programmes: YEP, EIP, EDP, LDP, SPP, SDP)
--      + Flagship Institutional Mission: The 100 Million Jobs Mission (anchored in SDP)
--   -> Shared Corporate & Institutional Support Functions (7 Shared Functions)
-- Preserves all existing records in institutional_enquiries, email_deliveries and audit_events.

create extension if not exists pgcrypto;

-- ============================================================================
-- A. INSTITUTIONAL MANAGEMENT & GOVERNANCE STRUCTURE
-- ============================================================================

create table if not exists public.institution_profile (
  id text primary key default 'asti',
  short_name text not null,
  full_name text not null,
  tagline text not null,
  umbrella_network text not null,
  governing_board_total_seats integer not null default 22 check (governing_board_total_seats = 22),
  senate_council_seats integer not null default 15 check (senate_council_seats = 15),
  board_of_trustees_seats integer not null default 7 check (board_of_trustees_seats = 7),
  description text not null,
  mission text not null,
  vision text not null,
  core_values text[] not null default '{}',
  updated_at timestamptz not null default now()
);

create table if not exists public.governance_bodies (
  code text primary key check (code in ('GOVERNING_BOARD', 'SENATE_COUNCIL', 'BOARD_OF_TRUSTEES')),
  name text not null,
  parent_code text references public.governance_bodies(code) on delete set null,
  total_seats integer not null check (total_seats > 0),
  mandate text not null,
  composition jsonb not null default '[]'::jsonb,
  expertise_domains text[] not null default '{}',
  responsibilities text[] not null default '{}',
  secretariat_note text,
  display_order integer not null default 0,
  updated_at timestamptz not null default now()
);

create table if not exists public.institutional_leadership (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  layer text not null check (layer in (
    'network',
    'governing_board',
    'senate_council',
    'board_of_trustees',
    'presidency',
    'executive_directorate',
    'programme_coordinator',
    'support_function'
  )),
  title text not null,
  person_name text,
  seat_count integer,
  role_description text not null,
  parent_code text references public.institutional_leadership(code) on delete set null,
  programme_code text,
  display_order integer not null default 0,
  is_public boolean not null default true,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists institutional_leadership_layer_order_idx
  on public.institutional_leadership (layer, display_order);

-- ============================================================================
-- B. PROGRAMME MANAGEMENT (6 OFFICIAL PROGRAMMES + FLAGSHIP MISSION)
-- ============================================================================

create table if not exists public.programmes (
  code text primary key check (code in ('YEP', 'EIP', 'EDP', 'LDP', 'SPP', 'SDP')),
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

create table if not exists public.institutional_missions (
  code text primary key,
  name text not null,
  summary text not null,
  target_description text not null,
  home_programme_code text not null references public.programmes(code) on delete restrict,
  contributing_programme_codes text[] not null default '{}',
  is_active boolean not null default true,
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
-- D. IMPACT MANAGEMENT (MEL)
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
    'senate_council',
    'board_of_trustees',
    'president',
    'executive_director',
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
alter table public.governance_bodies enable row level security;
alter table public.institutional_leadership enable row level security;
alter table public.programmes enable row level security;
alter table public.institutional_missions enable row level security;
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
-- AUTHORITATIVE ASTI INSTITUTIONAL SEED DATA (IDEMPOTENT)
-- ============================================================================

insert into public.institution_profile (
  id, short_name, full_name, tagline, umbrella_network,
  governing_board_total_seats, senate_council_seats, board_of_trustees_seats,
  description, mission, vision, core_values
) values (
  'asti',
  'ASTI',
  'African STI Transformation Initiative',
  'Transforming Lives. Building Africa.',
  'Zeenacle Network',
  22, 15, 7,
  'ASTI is an independent Pan-African development initiative committed to transforming lives and building Africa through opportunity, collaboration and sustainable progress.',
  'To advance Africa''s development by empowering people, promoting innovation and entrepreneurship, strengthening leadership, and building strategic partnerships that create opportunities and support sustainable progress.',
  'A prosperous, inclusive, self-reliant and globally competitive Africa, where every generation can contribute meaningfully to the continent''s future.',
  array['Integrity', 'Inclusiveness', 'Innovation', 'Collaboration', 'Accountability', 'Sustainability']
) on conflict (id) do nothing;

insert into public.governance_bodies (
  code, name, parent_code, total_seats, mandate, composition, expertise_domains, responsibilities, secretariat_note, display_order
) values
  ('GOVERNING_BOARD', 'ASTI Governing Board', null, 22,
   'Principal governance structure of ASTI combining institutional deliberation (Senate Council, 15 members) and fiduciary stewardship (Board of Trustees, 7 members).',
   '[{"body":"Senate Council","seats":15},{"body":"Board of Trustees","seats":7}]'::jsonb,
   array[]::text[],
   array[
     'Provide strategic governance direction and institutional oversight',
     'Protect ASTI''s institutional purpose, assets and long-term continuity',
     'Review institutional performance and hold executive leadership accountable'
   ],
   null, 1),
  ('SENATE_COUNCIL', 'Senate Council', 'GOVERNING_BOARD', 15,
   'Principal deliberative and advisory body providing policy guidance, strategic counsel and multidisciplinary professional representation.',
   '[{"title":"Senate President","seats":1,"elected_from_within":true},{"title":"Deputy Senate President","seats":1,"elected_from_within":true},{"title":"Other Council Members","seats":13}]'::jsonb,
   array[
     'Governance, Law and Public Policy',
     'Academia, Research and Education',
     'Business, Entrepreneurship and Investment',
     'Youth Development and Social Impact',
     'Economic and Sustainable Development',
     'Civil Society and Community Development',
     'Pan-African Affairs and International Cooperation'
   ],
   array[
     'Deliberate on institutional policies and strategic proposals',
     'Provide professional advice and institutional guidance',
     'Review institutional priorities and recommend appropriate action',
     'Contribute to institutional accountability and development',
     'Provide a platform for diverse expertise and stakeholder perspectives'
   ],
   'Secretariat support is provided by the Senate Clerk, who maintains proceedings, records, resolutions and correspondence (not an additional Council seat).',
   2),
  ('BOARD_OF_TRUSTEES', 'Board of Trustees', 'GOVERNING_BOARD', 7,
   'Safeguards ASTI''s institutional purpose, assets, governance integrity, continuity and long-term sustainability.',
   '[{"title":"Chairperson","seats":1},{"title":"Vice-Chairperson","seats":1},{"title":"Secretary","seats":1},{"title":"Other Trustees","seats":4}]'::jsonb,
   array[]::text[],
   array[
     'Exercise collective institutional oversight and fiduciary stewardship',
     'Protect ASTI''s institutional purpose, assets and reputation',
     'Review governance matters and compliance',
     'Safeguard institutional continuity and long-term sustainability'
   ],
   null, 3)
on conflict (code) do nothing;

insert into public.institutional_leadership (
  code, layer, title, person_name, seat_count, role_description, parent_code, programme_code, display_order
) values
  -- Tier 1: Institutional Network
  ('ZEENACLE_NETWORK', 'network', 'Zeenacle Network', null, null,
   'Overarching institutional network providing ASTI''s founding institutional mandate, values and long-term strategic alignment.',
   null, null, 1),

  -- Tier 2 & 3: Governing Board (22 Members: Senate Council [15] + Board of Trustees [7])
  ('GOVERNING_BOARD', 'governing_board', 'ASTI Governing Board', null, 22,
   'Principal governance authority uniting the 15-member Senate Council and 7-member Board of Trustees.',
   'ZEENACLE_NETWORK', null, 2),
  ('SENATE_COUNCIL', 'senate_council', 'Senate Council', null, 15,
   'Deliberative and advisory governance body (1 Senate President, 1 Deputy Senate President elected from within, 13 Council Members; supported by the Senate Clerk).',
   'GOVERNING_BOARD', null, 3),
  ('BOARD_OF_TRUSTEES', 'board_of_trustees', 'Board of Trustees', null, 7,
   'Fiduciary stewardship body (1 Chairperson, 1 Vice-Chairperson, 1 Secretary, 4 Trustees) safeguarding ASTI''s purpose, assets and continuity.',
   'GOVERNING_BOARD', null, 4),

  -- Tier 4: President (accountable to Governing Board collectively)
  ('PRESIDENT', 'presidency', 'President', null, 1,
   'Chief executive leader of ASTI, accountable to the Governing Board collectively for institutional administration, operations and performance.',
   'GOVERNING_BOARD', null, 5),

  -- Tier 5: Central Executive Leadership (5 Directorates)
  ('DIR_PROGRAMMES', 'executive_directorate', 'Director of Programmes', null, 1,
   'Coordinates all six ASTI programmes, supervises Programme Coordinators and oversees programme planning, implementation, performance and reporting.',
   'PRESIDENT', null, 6),
  ('DIR_OPERATIONS', 'executive_directorate', 'Director of Operations & Administration', null, 1,
   'Oversees organisational operations, administration, human resources, logistics and internal administrative systems.',
   'PRESIDENT', null, 7),
  ('DIR_FINANCE', 'executive_directorate', 'Director of Finance & Compliance', null, 1,
   'Oversees financial management, budgeting, accounting, internal controls and legal and regulatory compliance.',
   'PRESIDENT', null, 8),
  ('DIR_STRATEGY', 'executive_directorate', 'Director of Strategy, Partnerships & Resource Mobilisation', null, 1,
   'Leads institutional strategy, strategic relationships, grants, funding opportunities, partnerships and resource mobilisation.',
   'PRESIDENT', null, 9),
  ('DIR_COMMUNICATIONS', 'executive_directorate', 'Director of Communications & Public Engagement', null, 1,
   'Oversees institutional communications, media, public relations, institutional visibility and public engagement.',
   'PRESIDENT', null, 10),

  -- Tier 6: Directorate of Programmes (6 Programme Coordinators under Director of Programmes)
  ('COORD_YEP', 'programme_coordinator', 'Youth Empowerment Programme Coordinator', null, 1,
   'Coordinates youth development, skills development, employability, mentorship and youth participation.',
   'DIR_PROGRAMMES', 'YEP', 11),
  ('COORD_EIP', 'programme_coordinator', 'Entrepreneurship & Innovation Programme Coordinator', null, 1,
   'Leads enterprise development, startup support, innovation and business development.',
   'DIR_PROGRAMMES', 'EIP', 12),
  ('COORD_EDP', 'programme_coordinator', 'Economic Development Programme Coordinator', null, 1,
   'Coordinates economic opportunities, productive activities, local industry and enterprise growth.',
   'DIR_PROGRAMMES', 'EDP', 13),
  ('COORD_LDP', 'programme_coordinator', 'Leadership Development Programme Coordinator', null, 1,
   'Oversees leadership capacity development, mentorship, ethical leadership and institutional and community leadership.',
   'DIR_PROGRAMMES', 'LDP', 14),
  ('COORD_SPP', 'programme_coordinator', 'Strategic Partnership Programme Coordinator', null, 1,
   'Manages strategic institutional collaboration, partnership development and stakeholder coordination.',
   'DIR_PROGRAMMES', 'SPP', 15),
  ('COORD_SDP', 'programme_coordinator', 'Sustainable Development Programme Coordinator', null, 1,
   'Leads sustainable development interventions, long-term development outcomes and serves as principal programme home for the 100 Million Jobs Mission.',
   'DIR_PROGRAMMES', 'SDP', 16),

  -- Tier 7: Shared Corporate & Institutional Support Functions (7 Shared Functions)
  ('SUP_FINANCE', 'support_function', 'Finance & Accounting', null, null,
   'Supports budgets, payments, reconciliations, financial records and institutional financial reporting.',
   'DIR_FINANCE', null, 17),
  ('SUP_LEGAL', 'support_function', 'Legal & Compliance', null, null,
   'Supports legal coordination, regulatory compliance monitoring and governance documentation.',
   'DIR_FINANCE', null, 18),
  ('SUP_HR', 'support_function', 'Human Resources', null, null,
   'Supports recruitment, workforce planning, staff development and personnel administration.',
   'DIR_OPERATIONS', null, 19),
  ('SUP_MEL', 'support_function', 'Monitoring, Evaluation & Learning (MEL)', null, null,
   'Provides impact indicators, evidence analysis, programme reporting and institutional learning systems.',
   'DIR_PROGRAMMES', null, 20),
  ('SUP_COMMS', 'support_function', 'Communications & Media', null, null,
   'Supports content development, publications, media coordination and public information.',
   'DIR_COMMUNICATIONS', null, 21),
  ('SUP_TECH', 'support_function', 'Technology & Digital Systems', null, null,
   'Maintains digital platforms, website systems, data infrastructure and technical support.',
   'DIR_OPERATIONS', null, 22),
  ('SUP_ADMIN', 'support_function', 'Administration & Logistics', null, null,
   'Handles records management, procurement coordination, facilities and day-to-day operational logistics.',
   'DIR_OPERATIONS', null, 23)
on conflict (code) do nothing;

insert into public.programmes (
  code, slug, name, tagline, summary, overview, objectives, intervention_areas, flagship_initiatives, expected_outcomes, status, coordinator_leadership_code, display_order
) values
  ('YEP', 'youth-empowerment', 'Youth Empowerment Programme',
   'Expanding the skills, confidence, connections and economic pathways available to Africa''s young people.',
   'Youth development, skills development, employability, mentorship and youth participation.',
   'The Youth Empowerment Programme (YEP) expands youth capacity through skills development, employability, mentorship and meaningful economic, social and institutional participation across Africa.',
   '["Expand vocational and digital capability","Connect young people to apprenticeships and employers","Strengthen mentorship and youth participation"]'::jsonb,
   '["Vocational skills","Digital literacy","Employment pathways","Career development","Community participation","Economic inclusion"]'::jsonb,
   '["ASTI Youth Opportunity Movement","Skills and Employability Initiative","Youth Apprenticeship Programme","Youth Career Development Programme"]'::jsonb,
   '["Improved capability","Greater access","Economic participation","Sustained networks"]'::jsonb,
   'active', 'COORD_YEP', 1),
  ('EIP', 'entrepreneurship-innovation', 'Entrepreneurship & Innovation Programme',
   'Building an African enterprise ecosystem that moves ideas from validation to sustainable value.',
   'Entrepreneurship and enterprise development, startup support, innovation and business development.',
   'The Entrepreneurship & Innovation Programme (EIP) strengthens enterprise capacity by supporting startup development, practical innovation, business growth and connections to enabling networks and markets.',
   '["Support startup validation and incubation","Strengthen SME management and finance readiness","Expand market access and innovation networks"]'::jsonb,
   '["Startup development","Incubation","Entrepreneurship education","SME development","Finance readiness","Market access"]'::jsonb,
   '["ASTI Enterprise and Innovation Fund","ASTI Startup Development Programme","ASTI Innovation Challenge","ASTI Business Incubation Programme"]'::jsonb,
   '["Viable ventures","Growth capacity","Capital access","Innovation networks"]'::jsonb,
   'active', 'COORD_EIP', 2),
  ('EDP', 'economic-development', 'Economic Development Programme',
   'Strengthening local productive capacity, enterprise ecosystems and inclusive employment across African communities.',
   'Economic opportunities, productive activities, local industry, enterprise growth and economic advancement.',
   'The Economic Development Programme (EDP) advances productive local economies, enterprise growth, investment readiness and inclusive economic participation to strengthen livelihoods.',
   '["Strengthen local industry and agricultural value chains","Mobilise credible investment around locally assessed opportunities","Generate productive local employment"]'::jsonb,
   '["Local industry","Agricultural value chains","Enterprise support","Investment mobilisation","Employment generation","Market development"]'::jsonb,
   '["ASTI Enterprise Development Initiative","Local Industry Development Programme","Employment Creation Initiative","State Economic Development Projects"]'::jsonb,
   '["Stronger enterprises","Productive employment","Investment visibility","Resilient markets"]'::jsonb,
   'active', 'COORD_EDP', 3),
  ('LDP', 'leadership-development', 'Leadership Development Programme',
   'Developing ethical, competent and development-oriented leaders across public, private and community life.',
   'Leadership capacity development, mentorship, ethical leadership and institutional and community leadership.',
   'The Leadership Development Programme (LDP) develops ethical, capable and public-minded leaders across institutions and communities through structured learning, mentorship and civic engagement.',
   '["Build ethical public and community leadership","Advance nonpartisan, evidence-informed policy literacy","Strengthen institutional governance capacity"]'::jsonb,
   '["Public leadership","Policy education","Youth leadership","Community leadership","Institutional capacity","Civic participation"]'::jsonb,
   '["ASTI African Young Leaders Fellowship","ASTI Emerging Leaders Programme","Governance and Public Policy Dialogue","Community Leadership Initiative"]'::jsonb,
   '["Ethical practice","Institutional competence","Policy literacy","Civic contribution"]'::jsonb,
   'active', 'COORD_LDP', 4),
  ('SPP', 'strategic-partnership', 'Strategic Partnership Programme',
   'Creating accountable cooperation across governments, institutions, enterprises, investors and development organisations.',
   'Strategic institutional collaboration, partnership development and stakeholder coordination.',
   'The Strategic Partnership Programme (SPP) builds accountable collaboration among governments, universities, businesses, civil society and international partners around shared development priorities.',
   '["Build accountable cross-sector partnerships","Conduct structured discovery and due diligence","Ensure formal agreements deliver public value"]'::jsonb,
   '["Government","Public-private cooperation","Academic collaboration","Corporate partnerships","Development cooperation","African collaboration"]'::jsonb,
   '["ASTI Government Partnership Framework","ASTI Institutional Collaboration Programme","ASTI Private Sector Partnership Initiative","ASTI Africa Development Partnership Network"]'::jsonb,
   '["Clear alignment","Shared delivery","Expanded reach","Transparent accountability"]'::jsonb,
   'active', 'COORD_SPP', 5),
  ('SDP', 'sustainable-development', 'Sustainable Development Programme',
   'Advancing inclusive, productive and long-term development outcomes—and anchoring ASTI''s flagship 100 Million Jobs Mission.',
   'Sustainable development interventions, long-term development outcomes and inclusive progress; principal home of the 100 Million Jobs Mission.',
   'The Sustainable Development Programme (SDP) delivers inclusive, long-term development interventions and serves as the principal programme home for ASTI''s flagship 100 Million Jobs Mission.',
   '["Deliver inclusive and sustainable long-term development outcomes","Anchor ASTI''s flagship 100 Million Jobs Mission","Coordinate cross-programme employment and resilience pathways"]'::jsonb,
   '["Sustainable development interventions","Skills and employability alignment","Enterprise and SME scaling","Industry partnerships","Digital and remote work","Inclusive opportunity"]'::jsonb,
   '["The 100 Million Jobs Mission","Work in Nigeria","One Million Small Businesses","Africa Jobs Acceleration Alliance"]'::jsonb,
   '["Sustained livelihoods","100 million jobs ambition","Growing employers","Verified long-term impact"]'::jsonb,
   'active', 'COORD_SDP', 6)
on conflict (code) do nothing;

insert into public.institutional_missions (
  code, name, summary, target_description, home_programme_code, contributing_programme_codes
) values (
  'MISSION_100M_JOBS',
  'The 100 Million Jobs Mission',
  'ASTI''s flagship institutional mission to contribute to creating one hundred million dignified, productive employment opportunities across Africa. Anchored in the Sustainable Development Programme rather than operating as a seventh standalone programme.',
  '100 million employment opportunities across Africa through coordinated skills, enterprise, economic development and strategic partnerships.',
  'SDP',
  array['YEP', 'EIP', 'EDP', 'SPP']
) on conflict (code) do nothing;
