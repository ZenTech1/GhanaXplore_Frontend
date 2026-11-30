export type BookingStatus = 'confirmed' | 'pending' | 'queued' | 'completed' | 'cancelled';
export type BookingTab = 'upcoming' | 'past' | 'cancelled';

export interface Booking {
  id: string;
  code: string;
  title: string;
  experience: string;
  operator: string;
  region: string;
  place: string;
  image: string | null;
  alt: string;
  /** YYYY-MM-DD */
  date: string;
  /** 24h HH:MM */
  time: string | null;
  duration: string;
  adults: number;
  children: number;
  /** Total in GHS; null when the price is confirmed on sync. */
  total: number | null;
  status: BookingStatus;
  meetingPoint: string;
  coords: [number, number] | null;
  paidWith?: string;
  cancelledOn?: string;
  refund?: number;
  /** Where the record came from — sample data or the on-device offline queue. */
  source?: 'sample' | 'device' | 'server';
  qrCodeToken?: string | null;
  syncError?: string;
}

const IMG = {
  kakum:
    'https://lh3.googleusercontent.com/aida-public/AB6AXuDL0tCoh9nwLwerQivK_Ns-10h31GTOPREYom7WQ7MFuZkGKWVBJvik_rXIilmxjd2vRz_XlpqoCbsWZuRTyK7oGnlIlBVxlc2FLwy7NlpOOM8xNRZ6X0gDwyLOOrbFnINBJrp7lHBZGAaOk8wvcG_xJnv6uEJME4P9hfSGrj4GYtBtIFiWUYHzNOfAsvRyJsMslDcOSdEFcOg_ahAwTE8DmhwXDyAjS1oPnBZk90-6lbKuQmjNgXVtgFiJREmeadpcsoYe7QdXmP7j',
  capeCoast:
    'https://lh3.googleusercontent.com/aida-public/AB6AXuD8O36nF3FQWEV3q1ubMPQTfowJJrgnOkE2VDBE1fGjhEwz55wzqmWE5c69TFC7vFp_rw_KvMMKZ5mKV_fkGRMTKCfuVRc9MgUkc8hTCiv5vKuRdf_1ljdxmxhoHLGno6Vh9r6_Qi5ClZqNv0KQM9yu_Mscw4UjEXe6wm-0aFD0Ap24OYhdwYVfaTOLJhNn9TMbmBiMZ897X6p9eHD2MbWjX_PRh32dQFQBLPeSb9BfN6NSYS57z_EM6R7-jIQ4pLJwklvEJ0X5H3JQ',
  mole:
    'https://lh3.googleusercontent.com/aida-public/AB6AXuCC4xFPjziSkwQ7wl0OE9TjR1XjIl895E-5mYlOQCJtEvoClEEsA0zRtlENb9nFsFmFbk7TbWKpEZn045gVmMQmLy2xv2Q1nAohV-5aCyF7uzNRIR8b9eGI_8yB8Fta9Z0N8444pnyXilzDGZwV2iykp19-2H23LaYHOhMP6YmgjxMFm-EDReVHyPO_RC_Sl3vhphWB4RiPFIpIVOJCP1HnPud5CZvhV338I-WGcyHoXfVl5tMoeOktIWEHJQwWPbdNrXi83mATzMKb',
  volta:
    'https://lh3.googleusercontent.com/aida-public/AB6AXuAakLQGpe6ovUPRw9Hdw6E4FzK-p6-gU6VgFeOrualoXcuyZ_mrhLcdoco6ZpvN6giubA1emK5c1Uk6UzJhqU6b9DhnKTGVGvbaPaWFauFH6RwTOA-OR3NFhOpg37G97_FTuT2hea5A4xjPseFdW3kMBtoHfLfHdZfuhRTPF3eNwZeHp5k6F6YRvIJX2gcC_81QP5lz-fWJ5aVPqDDItSWXyuFUKN8eqpXiQHmAJ73pwgAHUvQ1SNyDlvpKtJnW_IFUF4JHXO_QFqqa',
  bonwire:
    'https://lh3.googleusercontent.com/aida-public/AB6AXuDGC9IbvlqN7aZk8EGsINdc0lS8NMtbkCv6Iqs9TNJzhj0dBs8qCztv65qDuS_yUxWDT3tUcD9kHQrNPezYcQAP8hbEea5S3hTtAKK22nG6ZeYnb7DTeaQ8bR4e7nLDchSKzEstGhZ9-Wb-EX7MFMiLQ3JZRZVnI8OnSIGs_3-jx90-4qxYH3KV7kL1QIIcYbt2iDAPJ2qHhVlj60Qs_5OsQ7obl2xJqLuE5TZ1UsJz-vm2PGggZkBQV8-ZCsZEMAFKLqY0dVuQgLNq',
  jamestown:
    'https://lh3.googleusercontent.com/aida-public/AB6AXuAEA1UsgQSFoCa6pJAgMe1rTKEDAFxR3TbgaFPaThXpJCR5yMLOrKdSxJNb3mMHdRj5UtESH5Zx2A_tM-acZGYZEq1c4Vd8MqO3GZal37Bo-BksS_ReGHfFpu-IlaRlKmG9P8B1beN_ZGPKrXYyTUJG-kn0tkT-A9ouUUMLzlBFS3osirM6azxgdlqLMEPytSKrhGBdSzZV5xNBLG6N03aqTTlpsQnIdExA__DONnbnuX3uqZupt2nzDm1h8cQYVGKLPAPXlviJvjOv',
  boti:
    'https://lh3.googleusercontent.com/aida-public/AB6AXuAvGauoKDrHrWvk8wfiO-zKhJIctlFzy8NYjmaTWXVbjZQUUdj9f85M2EVBx8h_0J0guryLZQUhE6dhxE7rLDN1AYCDNtVQFVmXwgs7pA7v6p06rXF-H3fue25hbtmqUcEBrctDImCxm21EusATqDdSituGMsx67QBBoGTlM797uc2JsudmMrvpISkMDTDoZF7TqOrLnTKt9I8gdsQ8iEY5ttz2VRDrkIlUfeY8yFHCQ61iwt2kwgtiHeXQ9OzG63eL0LQTm8lvMOsu',
  nkrumah:
    'https://lh3.googleusercontent.com/aida-public/AB6AXuCf3xOmwSXPv3JCMVQXIohPDDEuJFQuSfMvqqoX-aVnBnCx0Gvp2UKW9rB-FSo5G_cZRvtN_iy9r9lhUsEtzhjKaZMeP1BYzHKaUONWYXz1BTzP_kb3B7GKFflthKaDNJeHLgmKyUS8u0pGZ_iEiFua1TMoJrR1QUB-F58FYWX1lOWSc5WOXNBZDFFOXvCiTqyUC8wqU14i7PTtQadKTcuyJW9fEMOESD9KiugQZZPyZpmpIq6r_Xs3zACfLgfJxn6aDelA-tWwGL8R',
};

/** Lookup used to dress up bookings that come from the on-device offline queue. */
export const ATTRACTION_LOOKUP: Record<string, Pick<Booking, 'title' | 'region' | 'place' | 'image' | 'alt' | 'coords'>> = {
  'kakum-national-park': { title: 'Kakum Canopy Walk', region: 'Central Region', place: 'Abrafo', image: IMG.kakum, alt: 'Kakum canopy walkway above the rainforest', coords: [5.3517, -1.3832] },
  'cape-coast-castle': { title: 'Cape Coast Castle', region: 'Central Region', place: 'Cape Coast', image: IMG.capeCoast, alt: 'Cape Coast Castle at sunset', coords: [5.1053, -1.2412] },
  'mole-national-park': { title: 'Mole National Park', region: 'Savannah Region', place: 'Larabanga', image: IMG.mole, alt: 'Elephants in Mole National Park', coords: [9.2622, -1.8496] },
  'boti-falls': { title: 'Boti Falls', region: 'Eastern Region', place: 'Huhunya', image: IMG.boti, alt: 'Twin waterfalls of Boti Falls', coords: [6.1925, -0.2167] },
  'bonwire-kente-weaving': { title: 'Bonwire Kente Weaving', region: 'Ashanti Region', place: 'Bonwire', image: IMG.bonwire, alt: 'Kente weavers at the loom in Bonwire', coords: [6.7869, -1.4436] },
  'nkrumah-memorial': { title: 'Kwame Nkrumah Memorial Park', region: 'Greater Accra', place: 'Accra', image: IMG.nkrumah, alt: 'Kwame Nkrumah Memorial Park mausoleum', coords: [5.5455, -0.2036] },
};

export const FALLBACK_IMAGE = IMG.volta;

export const SAMPLE_BOOKINGS: Booking[] = [
  {
    id: 'b-1',
    code: 'GXP-K7Q4-2811',
    title: 'Kakum Canopy Walk',
    experience: 'Sunrise canopy walk with ranger',
    operator: 'Kakum Conservation Area',
    region: 'Central Region',
    place: 'Abrafo',
    image: IMG.kakum,
    alt: 'Kakum canopy walkway above the rainforest',
    date: '2026-11-28',
    time: '06:30',
    duration: '2 hrs',
    adults: 2,
    children: 0,
    total: 120,
    status: 'confirmed',
    meetingPoint: 'Visitor centre ticket desk, Kakum main gate',
    coords: [5.3517, -1.3832],
    paidWith: 'MTN MoMo •••• 4821',
  },
  {
    id: 'b-2',
    code: 'GXP-C3CC-2911',
    title: 'Cape Coast Castle',
    experience: 'Guided heritage tour & Door of No Return',
    operator: 'Ghana Museums & Monuments Board',
    region: 'Central Region',
    place: 'Cape Coast',
    image: IMG.capeCoast,
    alt: 'Cape Coast Castle at sunset',
    date: '2026-11-29',
    time: '10:00',
    duration: '1.5 hrs',
    adults: 2,
    children: 1,
    total: 100,
    status: 'confirmed',
    meetingPoint: 'Castle courtyard, beside the museum entrance',
    coords: [5.1053, -1.2412],
    paidWith: 'Visa •••• 0193',
  },
  {
    id: 'b-3',
    code: 'GXP-M0LE-1212',
    title: 'Mole National Park',
    experience: 'Walking safari + Larabanga mosque visit',
    operator: 'Mole Safari Lodge Tours',
    region: 'Savannah Region',
    place: 'Larabanga',
    image: IMG.mole,
    alt: 'Elephants in Mole National Park',
    date: '2026-12-12',
    time: '06:30',
    duration: 'Full day',
    adults: 2,
    children: 0,
    total: 480,
    status: 'pending',
    meetingPoint: 'Mole Motel reception, park HQ',
    coords: [9.2622, -1.8496],
    paidWith: 'Vodafone Cash •••• 7710',
  },
  {
    id: 'b-4',
    code: 'GXP-WL1F-0301',
    title: 'Wli Falls',
    experience: 'Upper falls hike with community guide',
    operator: 'Wli Community Tourism',
    region: 'Volta Region',
    place: 'Wli Afegame',
    image: IMG.volta,
    alt: 'Forested hills of the Volta Region',
    date: '2027-01-03',
    time: '08:00',
    duration: '4 hrs',
    adults: 3,
    children: 1,
    total: 220,
    status: 'queued',
    meetingPoint: 'Wli visitor reception, end of the Hohoe road',
    coords: [7.1219, 0.5915],
  },
  {
    id: 'b-5',
    code: 'GXP-B0NW-1810',
    title: 'Bonwire Kente Weaving',
    experience: 'Half-day weaving workshop',
    operator: 'Bonwire Kente Weavers Association',
    region: 'Ashanti Region',
    place: 'Bonwire',
    image: IMG.bonwire,
    alt: 'Kente weavers at the loom in Bonwire',
    date: '2026-10-18',
    time: '09:30',
    duration: '3 hrs',
    adults: 1,
    children: 0,
    total: 150,
    status: 'completed',
    meetingPoint: 'Bonwire Kente Centre, main hall',
    coords: [6.7869, -1.4436],
    paidWith: 'MTN MoMo •••• 4821',
  },
  {
    id: 'b-6',
    code: 'GXP-J4MS-0410',
    title: 'Fishing Morning in Jamestown',
    experience: 'Dawn with the fishermen + breakfast',
    operator: 'Jamestown Walking Tours',
    region: 'Greater Accra',
    place: 'Jamestown, Accra',
    image: IMG.jamestown,
    alt: 'Fishing boats on the beach at Jamestown',
    date: '2026-10-04',
    time: '05:45',
    duration: '3 hrs',
    adults: 2,
    children: 0,
    total: 170,
    status: 'completed',
    meetingPoint: 'Jamestown Lighthouse gate',
    coords: [5.5326, -0.2125],
    paidWith: 'MTN MoMo •••• 4821',
  },
  {
    id: 'b-7',
    code: 'GXP-B0T1-1309',
    title: 'Boti Falls',
    experience: 'Twin falls & Umbrella Rock trail',
    operator: 'Boti Falls Eco-Tourism',
    region: 'Eastern Region',
    place: 'Huhunya',
    image: IMG.boti,
    alt: 'Twin waterfalls of Boti Falls',
    date: '2026-09-13',
    time: '11:00',
    duration: '3 hrs',
    adults: 3,
    children: 0,
    total: 75,
    status: 'completed',
    meetingPoint: 'Boti Falls entrance pavilion',
    coords: [6.1925, -0.2167],
    paidWith: 'Visa •••• 0193',
  },
  {
    id: 'b-8',
    code: 'GXP-NKM8-2111',
    title: 'Kwame Nkrumah Memorial Park',
    experience: 'Mausoleum & museum entry',
    operator: 'Ghana Museums & Monuments Board',
    region: 'Greater Accra',
    place: 'Accra',
    image: IMG.nkrumah,
    alt: 'Kwame Nkrumah Memorial Park mausoleum',
    date: '2026-11-21',
    time: '14:00',
    duration: '1 hr',
    adults: 2,
    children: 0,
    total: 100,
    status: 'cancelled',
    meetingPoint: 'Main gate, High Street',
    coords: [5.5455, -0.2036],
    paidWith: 'MTN MoMo •••• 4821',
    cancelledOn: '2026-11-02',
    refund: 100,
  },
];

export function tabFor(status: BookingStatus): BookingTab {
  if (status === 'completed') return 'past';
  if (status === 'cancelled') return 'cancelled';
  return 'upcoming';
}

/* ---------- formatting (locale-stable so server and client render the same) ---------- */

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function parseDate(iso: string) {
  const [y, m, d] = iso.split('-').map(Number);
  const weekday = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return { year: y, month: MONTHS[m - 1], day: d, weekday: WEEKDAYS[weekday] };
}

export function formatDate(iso: string) {
  const p = parseDate(iso);
  return `${p.weekday} ${p.day} ${p.month} ${p.year}`;
}

export function formatTime(hhmm: string) {
  const [h, m] = hhmm.split(':').map(Number);
  const suffix = h >= 12 ? 'pm' : 'am';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${suffix}`;
}

export function formatCedi(n: number) {
  return `₵${n.toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`;
}

export function guestsLabel(b: Pick<Booking, 'adults' | 'children'>) {
  const parts = [`${b.adults} adult${b.adults === 1 ? '' : 's'}`];
  if (b.children) parts.push(`${b.children} child${b.children === 1 ? '' : 'ren'}`);
  return parts.join(' · ');
}

export function directionsUrl(coords: [number, number]) {
  return `https://www.google.com/maps/dir/?api=1&destination=${coords[0]},${coords[1]}`;
}
