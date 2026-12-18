export type AudienceId = 'students' | 'colleges' | 'partners' | 'entrepreneurs';

export interface AudienceOutcome {
  metric: string;
  label: string;
  context: string;
}

export interface AudiencePathwayStep {
  title: string;
  timeline: string;
  detail: string;
}

export interface AudienceProfile {
  id: AudienceId;
  shortLabel: string;
  label: string;
  headline: string;
  summary: string;
  outcomes: AudienceOutcome[];
  actionType: 'student' | 'college' | 'partner' | 'entrepreneur';
  ctaLabel: string;
  pathways: AudiencePathwayStep[];
}

export interface ChapterNode {
  id: string;
  city: string;
  region: string;
  lat: number;
  lon: number;
  chaptersCount: number;
  activeMembers: number;
  flagshipEvent: string;
  accentHex: string;
  cameraPreset: 'national' | 'north' | 'south' | 'global';
}

export interface ProgramItem {
  id: string;
  index: string;
  category: 'Immersion' | 'Leadership' | 'Competitions' | 'Fellowships';
  duration: string;
  format: string;
  title: string;
  summary: string;
  outcomeStat: string;
  image: string;
  imageAlt: string;
  audience: string;
  highlights: string[];
  actionType: 'student' | 'college' | 'partner' | 'entrepreneur';
}

export interface SummitPillar {
  stage: string;
  title: string;
  focus: string;
  deliverable: string;
  outcomeNote: string;
}

export interface ImpactTestimonial {
  category: string;
  quote: string;
  beforeState: string;
  outcome: string;
  name: string;
  role: string;
  organization: string;
}

export const AUDIENCE_PROFILES: AudienceProfile[] = [
  {
    id: 'students',
    shortLabel: 'Students & Youth',
    label: 'Students & Young Professionals',
    headline: 'Eliminate stage hesitation and step into national leadership rooms.',
    summary:
      'Join weekly peer-led Connect Circles, compete in Pan-India case leagues, and build portfolio-grade execution alongside founders and mentors.',
    outcomes: [
      { metric: '120+', label: 'Annual Sessions', context: 'Connect Circles, debates & speaking labs' },
      { metric: '240+', label: 'Fellowships & Roles', context: 'Founders Office & partner internships' },
      { metric: '22 States', label: 'Peer Network', context: 'Across campus hubs & online cohorts' },
    ],
    actionType: 'student',
    ctaLabel: 'Join Youth Network',
    pathways: [
      {
        title: 'Enter a Weekly Connect Circle',
        timeline: 'Weeks 1–3',
        detail:
          'Practice structured 60-second Just-A-Minute speeches, PREP frameworks, and constructive peer feedback inside 12–16 member pods.',
      },
      {
        title: 'Compete in National Case & Innovation Leagues',
        timeline: 'Weeks 4–8',
        detail:
          'Tackle live corporate strategy briefs and entrepreneurship sprints evaluated by industry practitioners.',
      },
      {
        title: 'Advance to Fellowships & Global Summits',
        timeline: 'Months 3+',
        detail:
          'Unlock 8–12 week Founders Office internships, New Delhi immersions, and international youth delegations.',
      },
    ],
  },
  {
    id: 'colleges',
    shortLabel: 'Colleges',
    label: 'Colleges & Educational Institutions',
    headline: 'Launch a self-sustaining campus chapter in fourteen days.',
    summary:
      'Equip student societies with curated speaking curricula, faculty MOU toolkits, inter-college league quotas, and flagship 3-day immersion delegations.',
    outcomes: [
      { metric: '45+', label: 'Campus Chapters', context: 'Active across Tier-1 & Tier-2 institutions' },
      { metric: '14 Days', label: 'Chapter Onboarding', context: 'Turnkey Faculty MOU & core team kit' },
      { metric: '3-Day', label: 'Immersion Quotas', context: 'Dedicated New Delhi & zonal delegation seats' },
    ],
    actionType: 'college',
    ctaLabel: 'Launch a Campus Chapter',
    pathways: [
      {
        title: 'Faculty Coordinator Alignment & MOU',
        timeline: 'Days 1–5',
        detail:
          'Review our registered NGO charter, appoint a faculty advisor, and ratify a zero-friction annual campus calendar.',
      },
      {
        title: 'Founding Student Council Selection',
        timeline: 'Days 6–14',
        detail:
          'Onboard your Chapter President and Connect Circle moderators with weekly playbooks and national branding.',
      },
      {
        title: 'Inter-Campus Leagues & Immersion Delegations',
        timeline: 'Semester-Wide',
        detail:
          'Host zonal rounds on campus and send vetted top student teams to national summits and partner hiring rooms.',
      },
    ],
  },
  {
    id: 'partners',
    shortLabel: 'Companies & Brands',
    label: 'Companies, Brands & Hiring Partners',
    headline: 'Discover execution-vetted youth talent through live problem statements.',
    summary:
      'Go beyond static campus resumes by sponsoring innovation challenges, mentoring regional cohorts, and engaging 18,400+ driven young builders.',
    outcomes: [
      { metric: 'Top 5%', label: 'Pre-Vetted Talent', context: 'Evaluated on live pitch & case delivery' },
      { metric: '45+', label: 'Campus Reach', context: 'Zonal or national challenge distribution' },
      { metric: '100%', label: 'Audited CSR Impact', context: 'Registered national NGO execution reporting' },
    ],
    actionType: 'partner',
    ctaLabel: 'Propose a Partnership',
    pathways: [
      {
        title: 'Define Challenge Brief or Hiring Goal',
        timeline: 'Week 1',
        detail:
          'Co-author a real business, product, or policy problem statement tailored to your engineering, growth, or strategy teams.',
      },
      {
        title: 'National Campus Distribution & Jurying',
        timeline: 'Weeks 2–5',
        detail:
          'Activate student teams across 15 zonal or 45+ national campuses with structured mentor office hours.',
      },
      {
        title: 'Shortlist Hiring & Impact Reporting',
        timeline: 'Weeks 6–8',
        detail:
          'Interview top finalists directly after live demo days and receive a comprehensive youth impact dossier.',
      },
    ],
  },
  {
    id: 'entrepreneurs',
    shortLabel: 'Entrepreneurs',
    label: 'Communities & Aspiring Entrepreneurs',
    headline: 'Stress-test early ventures with founders, operators, and global peers.',
    summary:
      'Move from rough idea to validated venture model inside Network to Net Worth arenas, pitch critiques, and cross-border youth delegations.',
    outcomes: [
      { metric: '280+', label: 'Venture Initiatives', context: 'Mentored across 14 Indian & global hubs' },
      { metric: '90s', label: 'Pitch Stress-Tests', context: 'Weekly founder feedback & unit economics review' },
      { metric: 'Global', label: 'Summit Bridges', context: 'Cross-border youth leadership cohorts' },
    ],
    actionType: 'entrepreneur',
    ctaLabel: 'Join Venture Cohort',
    pathways: [
      {
        title: 'Problem Validation & Narrative Architecture',
        timeline: 'Month 1',
        detail:
          'Sharpen your value proposition, pricing hypotheses, and founder story inside peer entrepreneur circles.',
      },
      {
        title: 'Network to Net Worth Pitch Arenas',
        timeline: 'Month 2',
        detail:
          'Present live before operator juries for candid commercial critique and campus pilot introductions.',
      },
      {
        title: 'Corporate Pilots & Global Summit Showcase',
        timeline: 'Month 3+',
        detail:
          'Connect with corporate innovation leads, fellow chapter founders, and international youth summit showcases.',
      },
    ],
  },
];

export const CHAPTER_HUBS: ChapterNode[] = [
  {
    id: 'delhi-ncr',
    city: 'New Delhi & NCR',
    region: 'National HQ · North Zone',
    lat: 28.6139,
    lon: 77.209,
    chaptersCount: 14,
    activeMembers: 5200,
    flagshipEvent: 'National Campus Immersion & Youth Summit',
    accentHex: '#F59E0B',
    cameraPreset: 'north',
  },
  {
    id: 'jaipur',
    city: 'Jaipur',
    region: 'Rajasthan · North-West Hub',
    lat: 26.9124,
    lon: 75.7873,
    chaptersCount: 5,
    activeMembers: 1650,
    flagshipEvent: 'Regional Connect Circle Conclave',
    accentHex: '#3B82F6',
    cameraPreset: 'north',
  },
  {
    id: 'mumbai',
    city: 'Mumbai',
    region: 'Maharashtra · West Hub',
    lat: 19.076,
    lon: 72.8777,
    chaptersCount: 7,
    activeMembers: 2900,
    flagshipEvent: 'Network to Net Worth FinTech & Brand Forum',
    accentHex: '#F97316',
    cameraPreset: 'national',
  },
  {
    id: 'pune',
    city: 'Pune',
    region: 'Maharashtra · Campus Tech Cluster',
    lat: 18.5204,
    lon: 73.8567,
    chaptersCount: 6,
    activeMembers: 2150,
    flagshipEvent: 'Inter-Collegiate Product & Strategy League',
    accentHex: '#10B981',
    cameraPreset: 'national',
  },
  {
    id: 'hyderabad',
    city: 'Hyderabad',
    region: 'Telangana · Deccan Hub',
    lat: 17.385,
    lon: 78.4867,
    chaptersCount: 5,
    activeMembers: 1820,
    flagshipEvent: 'Youth Founders & Deep-Tech Lab',
    accentHex: '#38BDF8',
    cameraPreset: 'south',
  },
  {
    id: 'bengaluru',
    city: 'Bengaluru',
    region: 'Karnataka · South Innovation Hub',
    lat: 12.9716,
    lon: 77.5946,
    chaptersCount: 6,
    activeMembers: 2680,
    flagshipEvent: 'Corporate Bridge & Venture Demo Day',
    accentHex: '#A855F7',
    cameraPreset: 'south',
  },
  {
    id: 'chennai',
    city: 'Chennai',
    region: 'Tamil Nadu · South Coastal Hub',
    lat: 13.0827,
    lon: 80.2707,
    chaptersCount: 4,
    activeMembers: 1350,
    flagshipEvent: 'Leadership Speaking & Policy Symposium',
    accentHex: '#EC4899',
    cameraPreset: 'south',
  },
  {
    id: 'global-cohort',
    city: 'Global Youth Bridge',
    region: 'International Online & Delegations',
    lat: 24.4539,
    lon: 54.3773,
    chaptersCount: 8,
    activeMembers: 1950,
    flagshipEvent: 'International Youth Leadership Delegation',
    accentHex: '#FBBF24',
    cameraPreset: 'global',
  },
];

export const PROGRAMS: ProgramItem[] = [
  {
    id: 'campus-immersion',
    index: '01',
    category: 'Immersion',
    duration: '3 Days Intensive',
    format: 'In-Person · New Delhi NCR & Zonal',
    title: 'National Campus Immersion Summits',
    summary:
      'High-intensity three-day experiential residencies combining live corporate boardroom simulations, market strategy labs, and leadership dialogues.',
    outcomeStat: '1,200+ annual delegates across 22 states',
    image: '/src/assets/images/program_campus_immersion_1797347329263.jpg',
    imageAlt: 'University delegates engaging in an experiential boardroom workshop at an InteractUp immersion summit',
    audience: 'College Delegations & Young Leaders',
    highlights: [
      'Live multi-round corporate crisis and market expansion simulations',
      'Direct mentorship roundtables with industry executives and policy leaders',
      'Cross-campus team challenges with verified completion credentials',
    ],
    actionType: 'college',
  },
  {
    id: 'connect-circles',
    index: '02',
    category: 'Leadership',
    duration: 'Ongoing Weekly',
    format: 'Hybrid Pods · 12–16 Peers',
    title: 'Connect Circles & Public Speaking Labs',
    summary:
      'Structured weekly peer speaking pods built around 60-second Just-A-Minute drills, policy debates, and PREP/SCQA storytelling.',
    outcomeStat: '120+ speaking rounds hosted annually',
    image: '/src/assets/images/program_connect_circle_1797347330711.jpg',
    imageAlt: 'Peers seated in a circular InteractUp Connect Circle practicing structured public speaking',
    audience: 'Students & Early-Career Professionals',
    highlights: [
      'Supportive small-group cohorts engineered to eliminate stage anxiety',
      'Senior moderator scorecards tracking clarity, composure, and persuasion',
      'Pathway from participant to Certified Campus Circle Moderator',
    ],
    actionType: 'student',
  },
  {
    id: 'corporate-bridge',
    index: '03',
    category: 'Fellowships',
    duration: '8–12 Weeks',
    format: 'Remote / Hybrid Fellowships',
    title: 'Founders Office & Corporate Bridge',
    summary:
      'Execution fellowships placing standout chapter builders directly inside partner startups, venture teams, and InteractUp national operations.',
    outcomeStat: '240+ fellowships & partner placements',
    image: '/src/assets/images/program_corporate_bridge_1797347330913.jpg',
    imageAlt: 'Young InteractUp fellows collaborating with product and strategy leads in a bright office studio',
    audience: 'Top Performers & Hiring Partners',
    highlights: [
      'Real ownership across growth experiments, community architecture, and strategy',
      'Evaluated on shipped deliverables rather than passive credentials',
      'Direct fast-track interviews with participating brand partners',
    ],
    actionType: 'partner',
  },
  {
    id: 'network-to-net-worth',
    index: '04',
    category: 'Competitions',
    duration: '6-Week League',
    format: 'Pan-India & Global Final',
    title: 'Network to Net Worth & National Case Leagues',
    summary:
      'National-level entrepreneurship and strategy competitions pushing student builders to turn ideas into defensible, real-world execution plans.',
    outcomeStat: '280+ student ventures & case teams mentored',
    image: '/src/assets/images/hero_youth_summit_1797347328180.jpg',
    imageAlt: 'Student teams presenting live business strategy models at the InteractUp national finale',
    audience: 'Aspiring Founders & Case Teams',
    highlights: [
      'Progressive rounds spanning market discovery, prototyping, and live jury defense',
      'Cross-disciplinary mentorship from operators across Bengaluru, Mumbai, and Delhi',
      'Recognition and fast-track entry to International Youth Summits',
    ],
    actionType: 'entrepreneur',
  },
];

export const SUMMIT_PILLARS: SummitPillar[] = [
  {
    stage: 'Pillar 01',
    title: 'National Competitions & Innovation Leagues',
    focus:
      'Pan-India multi-stage problem-solving arenas where student teams build real products, case models, and civic impact blueprints.',
    deliverable: 'Zonal qualifiers + National Jury Finale',
    outcomeNote: 'Bridges campus theory directly to live industry challenges',
  },
  {
    stage: 'Pillar 02',
    title: 'Campus Chapters & Experiential Immersions',
    focus:
      'Student-led chapters in 45+ colleges anchored by weekly Connect Circles and 3-day flagship immersions in New Delhi and major cities.',
    deliverable: 'Turnkey Faculty MOU + Immersion Seats',
    outcomeNote: 'Builds sustained confidence, voice, and executive readiness',
  },
  {
    stage: 'Pillar 03',
    title: 'International Youth Summits & Global Cohorts',
    focus:
      'Cross-border leadership exchanges and global youth dialogues connecting Indian changemakers with international peers and institutions.',
    deliverable: 'Global Youth Delegation & Exchange Briefs',
    outcomeNote: 'Extends InteractUp impact beyond borders',
  },
];

export const IMPACT_TESTIMONIALS: ImpactTestimonial[] = [
  {
    category: 'Connect Circles & Fellowship',
    quote:
      'Joining Connect Circles broke my hesitation in front of senior rooms. Six months later I led our regional delegation and joined a fintech Founders Office.',
    beforeState: 'Hesitant first-year speaker with zero corporate network',
    outcome: 'Moderated 18 speaking labs & landed a Founders Office fellowship',
    name: 'Ananya Verma',
    role: 'Former Chapter Lead & Strategy Fellow',
    organization: 'Delhi University',
  },
  {
    category: 'Campus Chapter Partnership',
    quote:
      'InteractUp gave our campus society an actual operating cadence—weekly speaking labs, structured MOUs, and direct seats at national immersions.',
    beforeState: 'Sporadic annual fests without measurable student progression',
    outcome: '310+ active student participants across 14 structured sessions/year',
    name: 'Dr. R. Subramanian',
    role: 'Faculty Advisor, Student Innovation Cell',
    organization: 'Partner Engineering Institute, Pune',
  },
  {
    category: 'Corporate Challenge Partner',
    quote:
      'Instead of sifting through hundreds of generic resumes, we saw how candidate teams reasoned through our actual product retention brief live.',
    beforeState: 'Low signal-to-noise ratio in traditional campus hiring drives',
    outcome: 'Hired 4 finalist builders within 3 weeks of Demo Day',
    name: 'Siddharth Kulkarni',
    role: 'VP of Product & Talent Initiatives',
    organization: 'Partner FinTech Organization, Bengaluru',
  },
];
