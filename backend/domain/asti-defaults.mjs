export const PROGRAMME_CODES = ["YEP", "EIP", "EDP", "LDP", "SPP", "SDP"];

export const INSTITUTIONAL_CATEGORIES = [
  "Government",
  "Universities & Research",
  "Private Sector",
  "Development Organisations",
  "Community Organisation",
];

export const COLLABORATION_INTERESTS = [
  "Programme Delivery",
  "Policy Alignment",
  "Research & Evidence",
  "Skills & Placements",
  "Enterprise & Markets",
  "Programme Financing",
];

export const IMPACT_DIMENSIONS = [
  {
    key: "reach",
    title: "Reach",
    description:
      "Participation by young people, enterprises, institutions and communities, disaggregated where appropriate by location and demographic context.",
  },
  {
    key: "capability",
    title: "Capability",
    description:
      "Skills gained, leadership capacity developed, business capability improved and institutional knowledge strengthened.",
  },
  {
    key: "opportunity",
    title: "Opportunity",
    description:
      "Employment, apprenticeships, enterprise formation, investment access and public or private sector connections.",
  },
  {
    key: "outcome",
    title: "Outcome",
    description:
      "Changes in income, employment, enterprise performance, service delivery, resilience or community capacity attributable to programme activities.",
  },
];

export const PARTNERSHIP_MODELS = [
  {
    category: "Government",
    description:
      "Policy alignment, programme delivery, state-level assessments and public-sector institutional strengthening.",
  },
  {
    category: "Universities & Research",
    description:
      "Applied research, youth engagement, policy dialogue, evidence generation and technical learning.",
  },
  {
    category: "Private Sector",
    description:
      "Enterprise mentorship, market access, innovation support, investment mobilisation and apprenticeship pathways.",
  },
  {
    category: "Development Organisations",
    description:
      "Technical cooperation, programme financing, cross-border learning and professional programme delivery.",
  },
];

export const DEFAULT_INSTITUTION_PROFILE = {
  id: "asti",
  short_name: "ASTI",
  full_name: "African Socio-Economic Transformative Initiative",
  tagline: "Transforming Lives. Building Africa.",
  umbrella_network: "Zeenacle Network",
  governing_board_total_seats: 22,
  senate_council_seats: 15,
  board_of_trustees_seats: 7,
  description:
    "ASTI is an independent Pan-African development initiative committed to transforming lives and building Africa through opportunity, collaboration and sustainable progress.",
  mission:
    "To advance Africa's development by empowering people, promoting innovation and entrepreneurship, strengthening leadership, and building strategic partnerships that create opportunities and support sustainable progress.",
  vision:
    "A prosperous, inclusive, self-reliant and globally competitive Africa, where every generation can contribute meaningfully to the continent's future.",
  core_values: [
    "Integrity",
    "Inclusiveness",
    "Innovation",
    "Collaboration",
    "Accountability",
    "Sustainability",
  ],
};

export const DEFAULT_GOVERNANCE_BODIES = [
  {
    code: "GOVERNING_BOARD",
    name: "ASTI Governing Board",
    parent_code: null,
    total_seats: 22,
    mandate:
      "Principal governance structure of ASTI combining institutional deliberation (Senate Council, 15 members) and fiduciary stewardship (Board of Trustees, 7 members).",
    composition: [
      { body: "Senate Council", seats: 15 },
      { body: "Board of Trustees", seats: 7 },
    ],
    expertise_domains: [],
    responsibilities: [
      "Provide strategic governance direction and institutional oversight",
      "Protect ASTI's institutional purpose, assets and long-term continuity",
      "Review institutional performance and hold executive leadership accountable",
    ],
    secretariat_note: null,
    display_order: 1,
  },
  {
    code: "SENATE_COUNCIL",
    name: "Senate Council",
    parent_code: "GOVERNING_BOARD",
    total_seats: 15,
    mandate:
      "Principal deliberative and advisory body providing policy guidance, strategic counsel and multidisciplinary professional representation.",
    composition: [
      { title: "Senate President", seats: 1, elected_from_within: true },
      { title: "Deputy Senate President", seats: 1, elected_from_within: true },
      { title: "Other Council Members", seats: 13 },
    ],
    expertise_domains: [
      "Governance, Law and Public Policy",
      "Academia, Research and Education",
      "Business, Entrepreneurship and Investment",
      "Youth Development and Social Impact",
      "Economic and Sustainable Development",
      "Civil Society and Community Development",
      "Pan-African Affairs and International Cooperation",
    ],
    responsibilities: [
      "Deliberate on institutional policies and strategic proposals",
      "Provide professional advice and institutional guidance",
      "Review institutional priorities and recommend appropriate action",
      "Contribute to institutional accountability and development",
      "Provide a platform for diverse expertise and stakeholder perspectives",
    ],
    secretariat_note:
      "Secretariat support is provided by the Senate Clerk, who maintains proceedings, records, resolutions and correspondence (not an additional Council seat).",
    display_order: 2,
  },
  {
    code: "BOARD_OF_TRUSTEES",
    name: "Board of Trustees",
    parent_code: "GOVERNING_BOARD",
    total_seats: 7,
    mandate:
      "Safeguards ASTI's institutional purpose, assets, governance integrity, continuity and long-term sustainability.",
    composition: [
      { title: "Chairperson", seats: 1 },
      { title: "Vice-Chairperson", seats: 1 },
      { title: "Secretary", seats: 1 },
      { title: "Other Trustees", seats: 4 },
    ],
    expertise_domains: [],
    responsibilities: [
      "Exercise collective institutional oversight and fiduciary stewardship",
      "Protect ASTI's institutional purpose, assets and reputation",
      "Review governance matters and compliance",
      "Safeguard institutional continuity and long-term sustainability",
    ],
    secretariat_note: null,
    display_order: 3,
  },
];

export const DEFAULT_LEADERSHIP = [
  {
    id: "00000000-0000-4000-8000-000000000001",
    code: "ZEENACLE_NETWORK",
    layer: "network",
    title: "Zeenacle Network",
    person_name: null,
    seat_count: null,
    role_description:
      "Overarching institutional network providing ASTI's founding institutional mandate, values and long-term strategic alignment.",
    parent_code: null,
    programme_code: null,
    display_order: 1,
    is_public: true,
    is_active: true,
  },
  {
    id: "00000000-0000-4000-8000-000000000002",
    code: "GOVERNING_BOARD",
    layer: "governing_board",
    title: "ASTI Governing Board",
    person_name: null,
    seat_count: 22,
    role_description:
      "Principal governance authority uniting the 15-member Senate Council and 7-member Board of Trustees.",
    parent_code: "ZEENACLE_NETWORK",
    programme_code: null,
    display_order: 2,
    is_public: true,
    is_active: true,
  },
  {
    id: "00000000-0000-4000-8000-000000000003",
    code: "SENATE_COUNCIL",
    layer: "senate_council",
    title: "Senate Council",
    person_name: null,
    seat_count: 15,
    role_description:
      "Deliberative and advisory governance body (1 Senate President, 1 Deputy Senate President elected from within, 13 Council Members; supported by the Senate Clerk).",
    parent_code: "GOVERNING_BOARD",
    programme_code: null,
    display_order: 3,
    is_public: true,
    is_active: true,
  },
  {
    id: "00000000-0000-4000-8000-000000000004",
    code: "BOARD_OF_TRUSTEES",
    layer: "board_of_trustees",
    title: "Board of Trustees",
    person_name: null,
    seat_count: 7,
    role_description:
      "Fiduciary stewardship body (1 Chairperson, 1 Vice-Chairperson, 1 Secretary, 4 Trustees) safeguarding ASTI's purpose, assets and continuity.",
    parent_code: "GOVERNING_BOARD",
    programme_code: null,
    display_order: 4,
    is_public: true,
    is_active: true,
  },
  {
    id: "00000000-0000-4000-8000-000000000005",
    code: "PRESIDENT",
    layer: "presidency",
    title: "President",
    person_name: null,
    seat_count: 1,
    role_description:
      "Chief executive leader of ASTI, accountable to the Governing Board collectively for institutional administration, operations and performance.",
    parent_code: "GOVERNING_BOARD",
    programme_code: null,
    display_order: 5,
    is_public: true,
    is_active: true,
  },
  {
    id: "00000000-0000-4000-8000-000000000006",
    code: "DIR_PROGRAMMES",
    layer: "executive_directorate",
    title: "Director of Programmes",
    person_name: null,
    seat_count: 1,
    role_description:
      "Coordinates all six ASTI programmes, supervises Programme Coordinators and oversees programme planning, implementation, performance and reporting.",
    parent_code: "PRESIDENT",
    programme_code: null,
    display_order: 6,
    is_public: true,
    is_active: true,
  },
  {
    id: "00000000-0000-4000-8000-000000000007",
    code: "DIR_OPERATIONS",
    layer: "executive_directorate",
    title: "Director of Operations & Administration",
    person_name: null,
    seat_count: 1,
    role_description:
      "Oversees organisational operations, administration, human resources, logistics and internal administrative systems.",
    parent_code: "PRESIDENT",
    programme_code: null,
    display_order: 7,
    is_public: true,
    is_active: true,
  },
  {
    id: "00000000-0000-4000-8000-000000000008",
    code: "DIR_FINANCE",
    layer: "executive_directorate",
    title: "Director of Finance & Compliance",
    person_name: null,
    seat_count: 1,
    role_description:
      "Oversees financial management, budgeting, accounting, internal controls and legal and regulatory compliance.",
    parent_code: "PRESIDENT",
    programme_code: null,
    display_order: 8,
    is_public: true,
    is_active: true,
  },
  {
    id: "00000000-0000-4000-8000-000000000009",
    code: "DIR_STRATEGY",
    layer: "executive_directorate",
    title: "Director of Strategy, Partnerships & Resource Mobilisation",
    person_name: null,
    seat_count: 1,
    role_description:
      "Leads institutional strategy, strategic relationships, grants, funding opportunities, partnerships and resource mobilisation.",
    parent_code: "PRESIDENT",
    programme_code: null,
    display_order: 9,
    is_public: true,
    is_active: true,
  },
  {
    id: "00000000-0000-4000-8000-000000000010",
    code: "DIR_COMMUNICATIONS",
    layer: "executive_directorate",
    title: "Director of Communications & Public Engagement",
    person_name: null,
    seat_count: 1,
    role_description:
      "Oversees institutional communications, media, public relations, institutional visibility and public engagement.",
    parent_code: "PRESIDENT",
    programme_code: null,
    display_order: 10,
    is_public: true,
    is_active: true,
  },
  {
    id: "00000000-0000-4000-8000-000000000011",
    code: "COORD_YEP",
    layer: "programme_coordinator",
    title: "Youth Empowerment Programme Coordinator",
    person_name: null,
    seat_count: 1,
    role_description:
      "Coordinates youth development, skills development, employability, mentorship and youth participation.",
    parent_code: "DIR_PROGRAMMES",
    programme_code: "YEP",
    display_order: 11,
    is_public: true,
    is_active: true,
  },
  {
    id: "00000000-0000-4000-8000-000000000012",
    code: "COORD_EIP",
    layer: "programme_coordinator",
    title: "Entrepreneurship & Innovation Programme Coordinator",
    person_name: null,
    seat_count: 1,
    role_description:
      "Leads enterprise development, startup support, innovation and business development.",
    parent_code: "DIR_PROGRAMMES",
    programme_code: "EIP",
    display_order: 12,
    is_public: true,
    is_active: true,
  },
  {
    id: "00000000-0000-4000-8000-000000000013",
    code: "COORD_EDP",
    layer: "programme_coordinator",
    title: "Economic Development Programme Coordinator",
    person_name: null,
    seat_count: 1,
    role_description:
      "Coordinates economic opportunities, productive activities, local industry and enterprise growth.",
    parent_code: "DIR_PROGRAMMES",
    programme_code: "EDP",
    display_order: 13,
    is_public: true,
    is_active: true,
  },
  {
    id: "00000000-0000-4000-8000-000000000014",
    code: "COORD_LDP",
    layer: "programme_coordinator",
    title: "Leadership Development Programme Coordinator",
    person_name: null,
    seat_count: 1,
    role_description:
      "Oversees leadership capacity development, mentorship, ethical leadership and institutional and community leadership.",
    parent_code: "DIR_PROGRAMMES",
    programme_code: "LDP",
    display_order: 14,
    is_public: true,
    is_active: true,
  },
  {
    id: "00000000-0000-4000-8000-000000000015",
    code: "COORD_SPP",
    layer: "programme_coordinator",
    title: "Strategic Partnership Programme Coordinator",
    person_name: null,
    seat_count: 1,
    role_description:
      "Manages strategic institutional collaboration, partnership development and stakeholder coordination.",
    parent_code: "DIR_PROGRAMMES",
    programme_code: "SPP",
    display_order: 15,
    is_public: true,
    is_active: true,
  },
  {
    id: "00000000-0000-4000-8000-000000000016",
    code: "COORD_SDP",
    layer: "programme_coordinator",
    title: "Sustainable Development Programme Coordinator",
    person_name: null,
    seat_count: 1,
    role_description:
      "Leads sustainable development interventions, long-term development outcomes and serves as principal programme home for the 100 Million Jobs Mission.",
    parent_code: "DIR_PROGRAMMES",
    programme_code: "SDP",
    display_order: 16,
    is_public: true,
    is_active: true,
  },
  {
    id: "00000000-0000-4000-8000-000000000017",
    code: "SUP_FINANCE",
    layer: "support_function",
    title: "Finance & Accounting",
    person_name: null,
    seat_count: null,
    role_description:
      "Supports budgets, payments, reconciliations, financial records and institutional financial reporting.",
    parent_code: "DIR_FINANCE",
    programme_code: null,
    display_order: 17,
    is_public: true,
    is_active: true,
  },
  {
    id: "00000000-0000-4000-8000-000000000018",
    code: "SUP_LEGAL",
    layer: "support_function",
    title: "Legal & Compliance",
    person_name: null,
    seat_count: null,
    role_description:
      "Supports legal coordination, regulatory compliance monitoring and governance documentation.",
    parent_code: "DIR_FINANCE",
    programme_code: null,
    display_order: 18,
    is_public: true,
    is_active: true,
  },
  {
    id: "00000000-0000-4000-8000-000000000019",
    code: "SUP_HR",
    layer: "support_function",
    title: "Human Resources",
    person_name: null,
    seat_count: null,
    role_description:
      "Supports recruitment, workforce planning, staff development and personnel administration.",
    parent_code: "DIR_OPERATIONS",
    programme_code: null,
    display_order: 19,
    is_public: true,
    is_active: true,
  },
  {
    id: "00000000-0000-4000-8000-000000000020",
    code: "SUP_MEL",
    layer: "support_function",
    title: "Monitoring, Evaluation & Learning (MEL)",
    person_name: null,
    seat_count: null,
    role_description:
      "Provides impact indicators, evidence analysis, programme reporting and institutional learning systems.",
    parent_code: "DIR_PROGRAMMES",
    programme_code: null,
    display_order: 20,
    is_public: true,
    is_active: true,
  },
  {
    id: "00000000-0000-4000-8000-000000000021",
    code: "SUP_COMMS",
    layer: "support_function",
    title: "Communications & Media",
    person_name: null,
    seat_count: null,
    role_description:
      "Supports content development, publications, media coordination and public information.",
    parent_code: "DIR_COMMUNICATIONS",
    programme_code: null,
    display_order: 21,
    is_public: true,
    is_active: true,
  },
  {
    id: "00000000-0000-4000-8000-000000000022",
    code: "SUP_TECH",
    layer: "support_function",
    title: "Technology & Digital Systems",
    person_name: null,
    seat_count: null,
    role_description:
      "Maintains digital platforms, website systems, data infrastructure and technical support.",
    parent_code: "DIR_OPERATIONS",
    programme_code: null,
    display_order: 22,
    is_public: true,
    is_active: true,
  },
  {
    id: "00000000-0000-4000-8000-000000000023",
    code: "SUP_ADMIN",
    layer: "support_function",
    title: "Administration & Logistics",
    person_name: null,
    seat_count: null,
    role_description:
      "Handles records management, procurement coordination, facilities and day-to-day operational logistics.",
    parent_code: "DIR_OPERATIONS",
    programme_code: null,
    display_order: 23,
    is_public: true,
    is_active: true,
  },
];

export const DEFAULT_PROGRAMMES = [
  {
    code: "YEP",
    slug: "youth-empowerment",
    name: "Youth Empowerment Programme",
    tagline:
      "Expanding the skills, confidence, connections and economic pathways available to Africa's young people.",
    summary:
      "Youth development, skills development, employability, mentorship and youth participation.",
    overview:
      "The Youth Empowerment Programme (YEP) expands youth capacity through skills development, employability, mentorship and meaningful economic, social and institutional participation across Africa.",
    objectives: [
      "Expand vocational and digital capability",
      "Connect young people to apprenticeships and employers",
      "Strengthen mentorship and youth participation",
    ],
    intervention_areas: [
      "Vocational skills",
      "Digital literacy",
      "Employment pathways",
      "Career development",
      "Community participation",
      "Economic inclusion",
    ],
    flagship_initiatives: [
      "ASTI Youth Opportunity Movement",
      "Skills and Employability Initiative",
      "Youth Apprenticeship Programme",
      "Youth Career Development Programme",
    ],
    expected_outcomes: [
      "Improved capability",
      "Greater access",
      "Economic participation",
      "Sustained networks",
    ],
    status: "active",
    coordinator_leadership_code: "COORD_YEP",
    display_order: 1,
  },
  {
    code: "EIP",
    slug: "entrepreneurship-innovation",
    name: "Entrepreneurship & Innovation Programme",
    tagline:
      "Building an African enterprise ecosystem that moves ideas from validation to sustainable value.",
    summary:
      "Entrepreneurship and enterprise development, startup support, innovation and business development.",
    overview:
      "The Entrepreneurship & Innovation Programme (EIP) strengthens enterprise capacity by supporting startup development, practical innovation, business growth and connections to enabling networks and markets.",
    objectives: [
      "Support startup validation and incubation",
      "Strengthen SME management and finance readiness",
      "Expand market access and innovation networks",
    ],
    intervention_areas: [
      "Startup development",
      "Incubation",
      "Entrepreneurship education",
      "SME development",
      "Finance readiness",
      "Market access",
    ],
    flagship_initiatives: [
      "ASTI Enterprise and Innovation Fund",
      "ASTI Startup Development Programme",
      "ASTI Innovation Challenge",
      "ASTI Business Incubation Programme",
    ],
    expected_outcomes: [
      "Viable ventures",
      "Growth capacity",
      "Capital access",
      "Innovation networks",
    ],
    status: "active",
    coordinator_leadership_code: "COORD_EIP",
    display_order: 2,
  },
  {
    code: "EDP",
    slug: "economic-development",
    name: "Economic Development Programme",
    tagline:
      "Strengthening local productive capacity, enterprise ecosystems and inclusive employment across African communities.",
    summary:
      "Economic opportunities, productive activities, local industry, enterprise growth and economic advancement.",
    overview:
      "The Economic Development Programme (EDP) advances productive local economies, enterprise growth, investment readiness and inclusive economic participation to strengthen livelihoods.",
    objectives: [
      "Strengthen local industry and agricultural value chains",
      "Mobilise credible investment around locally assessed opportunities",
      "Generate productive local employment",
    ],
    intervention_areas: [
      "Local industry",
      "Agricultural value chains",
      "Enterprise support",
      "Investment mobilisation",
      "Employment generation",
      "Market development",
    ],
    flagship_initiatives: [
      "ASTI Enterprise Development Initiative",
      "Local Industry Development Programme",
      "Employment Creation Initiative",
      "State Economic Development Projects",
    ],
    expected_outcomes: [
      "Stronger enterprises",
      "Productive employment",
      "Investment visibility",
      "Resilient markets",
    ],
    status: "active",
    coordinator_leadership_code: "COORD_EDP",
    display_order: 3,
  },
  {
    code: "LDP",
    slug: "leadership-development",
    name: "Leadership Development Programme",
    tagline:
      "Developing ethical, competent and development-oriented leaders across public, private and community life.",
    summary:
      "Leadership capacity development, mentorship, ethical leadership and institutional and community leadership.",
    overview:
      "The Leadership Development Programme (LDP) develops ethical, capable and public-minded leaders across institutions and communities through structured learning, mentorship and civic engagement.",
    objectives: [
      "Build ethical public and community leadership",
      "Advance nonpartisan, evidence-informed policy literacy",
      "Strengthen institutional governance capacity",
    ],
    intervention_areas: [
      "Public leadership",
      "Policy education",
      "Youth leadership",
      "Community leadership",
      "Institutional capacity",
      "Civic participation",
    ],
    flagship_initiatives: [
      "ASTI African Young Leaders Fellowship",
      "ASTI Emerging Leaders Programme",
      "Governance and Public Policy Dialogue",
      "Community Leadership Initiative",
    ],
    expected_outcomes: [
      "Ethical practice",
      "Institutional competence",
      "Policy literacy",
      "Civic contribution",
    ],
    status: "active",
    coordinator_leadership_code: "COORD_LDP",
    display_order: 4,
  },
  {
    code: "SPP",
    slug: "strategic-partnership",
    name: "Strategic Partnership Programme",
    tagline:
      "Creating accountable cooperation across governments, institutions, enterprises, investors and development organisations.",
    summary:
      "Strategic institutional collaboration, partnership development and stakeholder coordination.",
    overview:
      "The Strategic Partnership Programme (SPP) builds accountable collaboration among governments, universities, businesses, civil society and international partners around shared development priorities.",
    objectives: [
      "Build accountable cross-sector partnerships",
      "Conduct structured discovery and due diligence",
      "Ensure formal agreements deliver public value",
    ],
    intervention_areas: [
      "Government",
      "Public-private cooperation",
      "Academic collaboration",
      "Corporate partnerships",
      "Development cooperation",
      "African collaboration",
    ],
    flagship_initiatives: [
      "ASTI Government Partnership Framework",
      "ASTI Institutional Collaboration Programme",
      "ASTI Private Sector Partnership Initiative",
      "ASTI Africa Development Partnership Network",
    ],
    expected_outcomes: [
      "Clear alignment",
      "Shared delivery",
      "Expanded reach",
      "Transparent accountability",
    ],
    status: "active",
    coordinator_leadership_code: "COORD_SPP",
    display_order: 5,
  },
  {
    code: "SDP",
    slug: "sustainable-development",
    name: "Sustainable Development Programme",
    tagline:
      "Advancing inclusive, productive and long-term development outcomes—and anchoring ASTI's flagship 100 Million Jobs Mission.",
    summary:
      "Sustainable development interventions, long-term development outcomes and inclusive progress; principal home of the 100 Million Jobs Mission.",
    overview:
      "The Sustainable Development Programme (SDP) delivers inclusive, long-term development interventions and serves as the principal programme home for ASTI's flagship 100 Million Jobs Mission.",
    objectives: [
      "Deliver inclusive and sustainable long-term development outcomes",
      "Anchor ASTI's flagship 100 Million Jobs Mission",
      "Coordinate cross-programme employment and resilience pathways",
    ],
    intervention_areas: [
      "Sustainable development interventions",
      "Skills and employability alignment",
      "Enterprise and SME scaling",
      "Industry partnerships",
      "Digital and remote work",
      "Inclusive opportunity",
    ],
    flagship_initiatives: [
      "The 100 Million Jobs Mission",
      "Work in Nigeria",
      "One Million Small Businesses",
      "Africa Jobs Acceleration Alliance",
    ],
    expected_outcomes: [
      "Sustained livelihoods",
      "100 million jobs ambition",
      "Growing employers",
      "Verified long-term impact",
    ],
    status: "active",
    coordinator_leadership_code: "COORD_SDP",
    display_order: 6,
  },
];

export const DEFAULT_MISSIONS = [
  {
    code: "MISSION_100M_JOBS",
    name: "The 100 Million Jobs Mission",
    summary:
      "ASTI's flagship institutional mission to contribute to creating one hundred million dignified, productive employment opportunities across Africa. Anchored in the Sustainable Development Programme rather than operating as a seventh standalone programme.",
    target_description:
      "100 million employment opportunities across Africa through coordinated skills, enterprise, economic development and strategic partnerships.",
    home_programme_code: "SDP",
    contributing_programme_codes: ["YEP", "EIP", "EDP", "SPP"],
    is_active: true,
  },
];
