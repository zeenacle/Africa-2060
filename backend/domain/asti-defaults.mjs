export const PROGRAMME_CODES = ["YEP", "EIP", "EDP", "LDP", "SPP", "JCP"];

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
  full_name: "African STI Transformation Initiative",
  tagline: "Transforming Lives. Building Africa.",
  umbrella_network: "Zeenacle Network",
  founding_origin: "Veritas University, Abuja",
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

export const DEFAULT_LEADERSHIP = [
  {
    id: "00000000-0000-4000-8000-000000000001",
    code: "ZEENACLE_NETWORK",
    layer: "network",
    title: "Zeenacle Network",
    person_name: null,
    role_description:
      "Overarching institutional network providing the founding mandate, values and long-term strategic context for ASTI.",
    parent_code: null,
    programme_code: null,
    asset_path: null,
    display_order: 1,
    is_public: true,
    is_active: true,
  },
  {
    id: "00000000-0000-4000-8000-000000000002",
    code: "GOVERNING_BOARD",
    layer: "governing_board",
    title: "Governing Board",
    person_name: null,
    role_description:
      "Provides independent oversight, strategic direction and fiduciary accountability.",
    parent_code: "ZEENACLE_NETWORK",
    programme_code: null,
    asset_path: null,
    display_order: 2,
    is_public: true,
    is_active: true,
  },
  {
    id: "00000000-0000-4000-8000-000000000003",
    code: "PRESIDENT",
    layer: "presidency",
    title: "President",
    person_name: null,
    role_description:
      "Chief executive leader of ASTI responsible for translating board-approved strategy into action and coordinating programme leadership.",
    parent_code: "GOVERNING_BOARD",
    programme_code: null,
    asset_path: null,
    display_order: 3,
    is_public: true,
    is_active: true,
  },
  {
    id: "00000000-0000-4000-8000-000000000004",
    code: "COORD_YEP",
    layer: "programme_coordinator",
    title: "Youth Empowerment Coordinator",
    person_name: null,
    role_description:
      "Coordinates skills, employability, mentorship and pathways that enable young people to participate in education, work and enterprise.",
    parent_code: "PRESIDENT",
    programme_code: "YEP",
    asset_path: null,
    display_order: 4,
    is_public: true,
    is_active: true,
  },
  {
    id: "00000000-0000-4000-8000-000000000005",
    code: "COORD_EIP",
    layer: "programme_coordinator",
    title: "Entrepreneurship & Innovation Coordinator",
    person_name: null,
    role_description:
      "Leads support for founders, startups and innovative solutions through incubation, capability development and market access.",
    parent_code: "PRESIDENT",
    programme_code: "EIP",
    asset_path: null,
    display_order: 5,
    is_public: true,
    is_active: true,
  },
  {
    id: "00000000-0000-4000-8000-000000000006",
    code: "COORD_EDP",
    layer: "programme_coordinator",
    title: "Economic Development Coordinator",
    person_name: null,
    role_description:
      "Coordinates local industry, enterprise growth, investment and productive economic opportunities across Nigerian and African communities.",
    parent_code: "PRESIDENT",
    programme_code: "EDP",
    asset_path: null,
    display_order: 6,
    is_public: true,
    is_active: true,
  },
  {
    id: "00000000-0000-4000-8000-000000000007",
    code: "COORD_LDP",
    layer: "programme_coordinator",
    title: "Leadership Development Coordinator",
    person_name: null,
    role_description:
      "Oversees leadership learning, ethical development, mentorship and institutional capacity-building for current and emerging leaders.",
    parent_code: "PRESIDENT",
    programme_code: "LDP",
    asset_path: null,
    display_order: 7,
    is_public: true,
    is_active: true,
  },
  {
    id: "00000000-0000-4000-8000-000000000008",
    code: "COORD_SPP",
    layer: "programme_coordinator",
    title: "Strategic Partnership Coordinator",
    person_name: null,
    role_description:
      "Manages the development of credible institutional relationships and ensures collaboration agreements deliver defined public value.",
    parent_code: "PRESIDENT",
    programme_code: "SPP",
    asset_path: null,
    display_order: 8,
    is_public: true,
    is_active: true,
  },
  {
    id: "00000000-0000-4000-8000-000000000009",
    code: "COORD_JCP",
    layer: "programme_coordinator",
    title: "Job Creation Coordinator",
    person_name: null,
    role_description:
      "Leads the 100 million jobs mission, coordinating skills, employers, enterprise, investment and verified employment outcomes beginning in Nigeria.",
    parent_code: "PRESIDENT",
    programme_code: "JCP",
    asset_path: null,
    display_order: 9,
    is_public: true,
    is_active: true,
  },
  {
    id: "00000000-0000-4000-8000-000000000010",
    code: "FOUNDER_AGADA_EDWARD",
    layer: "founder",
    title: "Founder and Group CEO",
    person_name: "Mr. Agada Edward",
    role_description: "Co-founder of ASTI.",
    parent_code: "ZEENACLE_NETWORK",
    programme_code: null,
    asset_path: "/assets/founder-agada-edward.svg",
    display_order: 10,
    is_public: true,
    is_active: true,
  },
  {
    id: "00000000-0000-4000-8000-000000000011",
    code: "FOUNDER_ZINKUR_DASHE",
    layer: "founder",
    title: "Founder and Group CMO",
    person_name: "Mr. Zinkur Dashe",
    role_description: "Co-founder of ASTI.",
    parent_code: "ZEENACLE_NETWORK",
    programme_code: null,
    asset_path: "/assets/founder-zinkur-dashe.svg",
    display_order: 11,
    is_public: true,
    is_active: true,
  },
  {
    id: "00000000-0000-4000-8000-000000000012",
    code: "FOUNDER_JUDE_JACOB",
    layer: "founder",
    title: "Founder and Group COO",
    person_name: "Mr. Jude Jacob",
    role_description: "Co-founder of ASTI.",
    parent_code: "ZEENACLE_NETWORK",
    programme_code: null,
    asset_path: "/assets/founder-jude-jacob.svg",
    display_order: 12,
    is_public: true,
    is_active: true,
  },
  {
    id: "00000000-0000-4000-8000-000000000013",
    code: "FOUNDER_DAVID_YAKUBU",
    layer: "founder",
    title: "Founder and Group CSO",
    person_name: "David Yakubu",
    role_description: "Co-founder of ASTI.",
    parent_code: "ZEENACLE_NETWORK",
    programme_code: null,
    asset_path: "/assets/founder-david-yakubu.svg",
    display_order: 13,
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
      "Skills, employability, mentorship and economic participation for African young people.",
    overview:
      "The Youth Empowerment Programme (YEP) combines technical and digital skills with employability, mentorship, work placement and community engagement.",
    objectives: [
      "Expand vocational and digital capability",
      "Connect young people to apprenticeships and employers",
      "Strengthen mentorship and community participation",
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
      "Enterprise support, startup development and innovation-led opportunity.",
    overview:
      "The Entrepreneurship and Innovation Programme (EIP) supports startups, emerging businesses and innovators to develop viable solutions, strengthen management capability and access enabling partnerships.",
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
      "Local industry, investment, enterprise growth and employment generation.",
    overview:
      "The Economic Development Programme (EDP) supports local industries, enterprise networks, agricultural value chains and investment opportunities that enable people to earn, contribute and build stronger communities.",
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
      "Ethical public, community and institutional leadership for Africa's future.",
    overview:
      "The Leadership Development Programme (LDP) prepares emerging and established leaders to serve with integrity, evidence, inclusion and a clear commitment to development outcomes.",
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
      "Cooperation among governments, universities, businesses and development partners.",
    overview:
      "The Strategic Partnership Programme (SPP) convenes and coordinates institutions around clearly defined development priorities with agreed roles, safeguarding and measurable outputs.",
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
    code: "JCP",
    slug: "job-creation",
    name: "Job Creation Programme",
    tagline:
      "Creating 100 million jobs across Africa—beginning with Nigeria—and building inclusive pathways to decent work and enterprise.",
    summary: "Creating 100 million jobs across Africa, starting with Nigeria.",
    overview:
      "The ASTI Job Creation Programme (JCP) brings together skills development, enterprise support, employers, investors and public institutions around measurable employment outcomes.",
    objectives: [
      "Advance the 100 million jobs mission beginning in Nigeria",
      "Align skills and apprenticeships with verified employer demand",
      "Scale SMEs and digital work pathways with verified impact",
    ],
    intervention_areas: [
      "Skills and employability",
      "Enterprise creation",
      "Industry partnerships",
      "SME growth",
      "Digital and remote work",
      "Inclusive opportunity",
    ],
    flagship_initiatives: [
      "100 Million Jobs Initiative",
      "Work in Nigeria",
      "One Million Small Businesses",
      "Africa Jobs Acceleration Alliance",
    ],
    expected_outcomes: [
      "100 million jobs",
      "Better pathways",
      "Growing employers",
      "Verified impact",
    ],
    status: "active",
    coordinator_leadership_code: "COORD_JCP",
    display_order: 6,
  },
];
