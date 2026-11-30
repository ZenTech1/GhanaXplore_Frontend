export type ApplicationType = 'Independent Guide' | 'Tour Operator';
export type ApplicationStatus = 'Pending' | 'Under Review' | 'Info Requested' | 'Approved' | 'Rejected';
export type VerificationTier = 'Silver' | 'Gold' | 'Platinum';
export type DocumentStatus = 'verified' | 'pending' | 'missing' | 'expired';

export interface ApplicationDocument {
  name: string;
  detail: string;
  status: DocumentStatus;
  preview?: 'card' | 'certificate';
}

export interface RiskFlag {
  label: string;
  detail: string;
  level: 'high' | 'medium' | 'low';
}

export interface Application {
  id: string;
  name: string;
  location: string;
  type: ApplicationType;
  applied: string;
  submittedAgo: string;
  status: ApplicationStatus;
  initials: string;
  tier: VerificationTier;
  cardId: string;
  certification: string;
  portrait: string;
  cardImage: string;
  legalForm: string;
  specialty: string;
  yearsActive: number;
  phone: string;
  email: string;
  documents: ApplicationDocument[];
  risks: RiskFlag[];
}

const PORTRAIT_GUIDE =
  'https://lh3.googleusercontent.com/aida-public/AB6AXuC0ZkzN2xuQodD8zNS5uocwCjaZdTDfnDKycJOVVXNje7tkNNP8sDW_5xbpdafdU35mvaMkDkvvwI8J-GahQ-7oWS3V1swg5MhZxP5RFW8NtHwmhPS91uLwnRzU-15BVKVmTMesz-P08ESTgPXfWEik4uuwDpFPRb7qk4G1D5gigBrDrCURv9_xwKApVGG8bXD238CBVK6-7WYp2KtVUcUJVMLUORouxo26QPpuIiFfQaiicL5AhF-n4OmVUi_TUSSgumcNvBuIo4jO';
const PORTRAIT_OPERATOR =
  'https://lh3.googleusercontent.com/aida-public/AB6AXuA-0G64D3a2LnQAmfuy-qijPcI-JvNvAhZkmnKL5xV07UGoY8O67sEw0YcgCiYONmi0GnlzJ4LkLyJRqCapOma6iQfLOBtID_vJ-p9ggVMyvKf5T9znUXiwiuIDuqzRZFR4nhR_TMhzY8VeXsjwTYcJ6F9o115mHzgR6R2I0bqyT9fBLzxs0ihxNwb7Sg_kkRKKABtCB5lqtByOrkRGkMtNh3sJW9z-eB8B6gxioZpgyryyr3CKgvJaB4lMbM_Ni93l3Prg3aA-jpnI';
const CARD_IMAGE =
  'https://lh3.googleusercontent.com/aida-public/AB6AXuBJsMlZyVPboGEE6FogJl3zXDtPNJB0yTHb9reFQpa0V_1fGYMOykvEZ08RiPkDEmuZk0eq9PugXXagOOllDcj0S78jsDF5s-Nbfd3xdlcInXvjn7b5HTHnB3blBUmiFobuEU0HbIBigWJy_MhhmJiNfmuMIABO6hrjNnu2pNHApWzp96aim5LYgYDvPzD-2XrFVNUo1WvLbNdrvjDkQBpWHgPaRuEJ-rgRQnLFhs3GmbT3mg4KwC6KyTWN-Y2uis4VaMVxOR_d5EJX';

export const initialApplications: Application[] = [
  {
    id: 'GTA-V-8821',
    name: 'Kwame Ansah',
    location: 'Accra Region',
    type: 'Independent Guide',
    applied: 'Oct 24, 2023',
    submittedAgo: '2 hours ago',
    status: 'Under Review',
    initials: 'KA',
    tier: 'Silver',
    cardId: '00921-GH-ACC',
    certification: 'GTA-ID-00129',
    portrait: PORTRAIT_GUIDE,
    cardImage: CARD_IMAGE,
    legalForm: 'Sole trader',
    specialty: 'Jamestown & Osu heritage walks',
    yearsActive: 6,
    phone: '+233 24 418 2290',
    email: 'kwame.ansah.guides@gmail.com',
    documents: [
      { name: 'Ghana Card', detail: 'National ID · matches selfie (97%)', status: 'verified', preview: 'card' },
      { name: 'GTA guide certificate', detail: 'GTA-ID-00129 · issued 2018', status: 'verified', preview: 'certificate' },
      { name: 'Police clearance', detail: 'Uploaded Oct 24 · awaiting CID check', status: 'pending' },
      { name: 'First-aid certificate', detail: 'Red Cross Ghana · expired Aug 2023', status: 'expired' },
    ],
    risks: [
      {
        label: 'Expired first-aid certificate',
        detail: 'Required for guides leading groups of more than six.',
        level: 'medium',
      },
    ],
  },
  {
    id: 'GTA-V-8820',
    name: 'West-End Tours Ltd.',
    location: 'Cape Coast',
    type: 'Tour Operator',
    applied: 'Oct 23, 2023',
    submittedAgo: '5 hours ago',
    status: 'Pending',
    initials: 'WT',
    tier: 'Platinum',
    cardId: '00214-GH-CEN',
    certification: 'GTA-OP-00418',
    portrait: PORTRAIT_OPERATOR,
    cardImage: CARD_IMAGE,
    legalForm: 'Limited company · CS-0418-2019',
    specialty: 'Castle route & Kakum day trips',
    yearsActive: 4,
    phone: '+233 33 213 0457',
    email: 'ops@westendtours.com.gh',
    documents: [
      { name: 'Director’s Ghana Card', detail: 'Ama Quaye · matches selfie (94%)', status: 'verified', preview: 'card' },
      { name: 'GTA operator licence', detail: 'GTA-OP-00418 · valid to Dec 2024', status: 'verified', preview: 'certificate' },
      { name: 'Registrar-General certificate', detail: 'CS-0418-2019', status: 'verified' },
      { name: 'Public liability insurance', detail: 'SIC Insurance · policy under verification', status: 'pending' },
      { name: 'Vehicle roadworthiness', detail: '4 buses declared, 0 certificates uploaded', status: 'missing' },
    ],
    risks: [
      {
        label: 'Similar name to a de-listed operator',
        detail: '“West End Travel” was removed in 2021 after refund complaints. Directors differ.',
        level: 'high',
      },
      { label: 'Fleet documents incomplete', detail: 'Cannot list transfers until roadworthiness is on file.', level: 'medium' },
    ],
  },
  {
    id: 'GTA-V-8819',
    name: 'Efua Danso',
    location: 'Cape Coast',
    type: 'Independent Guide',
    applied: 'Oct 22, 2023',
    submittedAgo: 'Yesterday',
    status: 'Pending',
    initials: 'ED',
    tier: 'Gold',
    cardId: '00682-GH-CEN',
    certification: 'GTA-ID-00134',
    portrait: PORTRAIT_GUIDE,
    cardImage: CARD_IMAGE,
    legalForm: 'Sole trader',
    specialty: 'Elmina & Fante coast history',
    yearsActive: 9,
    phone: '+233 20 771 5032',
    email: 'efua@coastwalks.gh',
    documents: [
      { name: 'Ghana Card', detail: 'National ID · matches selfie (99%)', status: 'verified', preview: 'card' },
      { name: 'GTA guide certificate', detail: 'GTA-ID-00134 · issued 2015', status: 'verified', preview: 'certificate' },
      { name: 'Police clearance', detail: 'Cleared Oct 20', status: 'verified' },
      { name: 'First-aid certificate', detail: 'St John Ambulance · valid to 2025', status: 'verified' },
    ],
    risks: [],
  },
  {
    id: 'GTA-V-8818',
    name: 'Savannah Trails Ghana',
    location: 'Tamale Region',
    type: 'Tour Operator',
    applied: 'Oct 21, 2023',
    submittedAgo: '2 days ago',
    status: 'Pending',
    initials: 'ST',
    tier: 'Silver',
    cardId: '00309-GH-NOR',
    certification: 'GTA-OP-00421',
    portrait: PORTRAIT_OPERATOR,
    cardImage: CARD_IMAGE,
    legalForm: 'Business name · pending registration',
    specialty: 'Mole safaris & Larabanga mosque visits',
    yearsActive: 1,
    phone: '+233 55 902 1184',
    email: 'hello@savannahtrails.gh',
    documents: [
      { name: 'Owner’s Ghana Card', detail: 'Selfie match 62% · manual check needed', status: 'pending', preview: 'card' },
      { name: 'GTA operator licence', detail: 'GTA-OP-00421 · provisional', status: 'verified', preview: 'certificate' },
      { name: 'Registrar-General certificate', detail: 'Not uploaded', status: 'missing' },
      { name: 'Public liability insurance', detail: 'Not uploaded', status: 'missing' },
    ],
    risks: [
      { label: 'Low identity match', detail: 'Ghana Card photo matched the selfie at 62% (threshold 85%).', level: 'high' },
      { label: 'New business', detail: 'Domain registered three weeks before applying.', level: 'low' },
    ],
  },
];

export function getRegion(location: string) {
  const value = location.toLowerCase();
  if (value.includes('accra')) return 'Greater Accra';
  if (value.includes('cape coast')) return 'Central Region';
  if (value.includes('tamale')) return 'Northern Region';
  return location;
}
