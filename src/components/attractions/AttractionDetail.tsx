'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Reveal } from '@/components/ui/Reveal';
import { OfflineGuideCard, useOfflineDownload } from './OfflineGuideCard';
import { AttractionDetailFromApi } from './AttractionDetailFromApi';

interface ReviewItem {
  author: string;
  role: string;
  rating: number;
  text: string;
  avatarInitials: string;
  avatarBg: string;
}

interface AttractionDetailData {
  id: string;
  name: string;
  region: string;
  score: number;
  readinessPct: number;
  readinessText: string;
  rating: number;
  reviewsCount: string;
  categories: string[];
  descriptionTitle: string;
  paragraphs: string[];
  desktopHeroImage: string;
  mobileHeroImage: string;
  price: string;
  priceUnit: string;
  momoSupported: boolean;
  lowSignal: boolean;
  familyFriendly: boolean;
  highlights: string[];
  proTips: {
    eat: string;
    wear: string;
  };
  etiquette: {
    quote: string;
    items: string[];
  };
  reviews: ReviewItem[];
  mapImage: string;
  locationText: string;
  phone: string;
  estimatedTravel: string;
}

interface AttractionDetailProps {
  id?: string;
}

const ATTRACTIONS_DETAIL_DATA: Record<string, AttractionDetailData> = {
  'cape-coast-castle': {
    id: 'cape-coast-castle',
    name: 'Cape Coast Castle',
    region: 'Central Region',
    score: 9.2,
    readinessPct: 98,
    readinessText: 'Excellent',
    rating: 4.9,
    reviewsCount: '2.4k Reviews',
    categories: ['Heritage', 'Museum', 'Coastal'],
    descriptionTitle: 'A Monument to Human History',
    paragraphs: [
      "Cape Coast Castle is one of about forty 'slave castles', or large commercial forts, built on the Gold Coast of West Africa by European traders. Originally built by the Swedes for the trade in timber and gold, it was later used in the transatlantic slave trade.",
      "Visitors can explore the dark underground dungeons where enslaved people were held before passing through the infamous 'Door of No Return'. Today, the castle stands as a powerful historical museum and educational monument."
    ],
    desktopHeroImage: 'https://lh3.googleusercontent.com/aida-public/AB6AXuD8O36nF3FQWEV3q1ubMPQTfowJJrgnOkE2VDBE1fGjhEwz55wzqmWE5c69TFC7vFp_rw_KvMMKZ5mKV_fkGRMTKCfuVRc9MgUkc8hTCiv5vKuRdf_1ljdxmxhoHLGno6Vh9r6_Qi5ClZqNv0KQM9yu_Mscw4UjEXe6wm-0aFD0Ap24OYhdwYVfaTOLJhNn9TMbmBiMZ897X6p9eHD2MbWjX_PRh32dQFQBLPeSb9BfN6NSYS57z_EM6R7-jIQ4pLJwklvEJ0X5H3JQ',
    mobileHeroImage: 'https://lh3.googleusercontent.com/aida-public/AB6AXuD8O36nF3FQWEV3q1ubMPQTfowJJrgnOkE2VDBE1fGjhEwz55wzqmWE5c69TFC7vFp_rw_KvMMKZ5mKV_fkGRMTKCfuVRc9MgUkc8hTCiv5vKuRdf_1ljdxmxhoHLGno6Vh9r6_Qi5ClZqNv0KQM9yu_Mscw4UjEXe6wm-0aFD0Ap24OYhdwYVfaTOLJhNn9TMbmBiMZ897X6p9eHD2MbWjX_PRh32dQFQBLPeSb9BfN6NSYS57z_EM6R7-jIQ4pLJwklvEJ0X5H3JQ',
    price: 'GHS 40',
    priceUnit: '/ person',
    momoSupported: true,
    lowSignal: false,
    familyFriendly: true,
    highlights: [
      'Walk through the original dungeons where enslaved people were held before the Door of No Return',
      'Explore the historic castle walls and military fortifications overlooking the Atlantic Ocean',
      "Visit the museum with rare artifacts documenting the Gold Coast's colonial and pre-colonial history",
      'Attend the nightly candlelight ceremony honoring the memory of those who passed through',
    ],
    proTips: {
      eat: 'Try fresh lobster and grilled tilapia at the seaside restaurants right next to the castle.',
      wear: 'Cool clothing and comfortable walking shoes. A hat and sunscreen are highly recommended.'
    },
    etiquette: {
      quote: 'Honoring the Memory of the Past.',
      items: [
        'Respect the silence in the dungeons',
        'No flash photography in certain museum sections'
      ]
    },
    reviews: [
      {
        author: 'Ama Osei',
        role: 'Verified Local Traveler',
        rating: 5,
        text: 'A very emotional and educational experience. The tour guides are exceptionally knowledgeable and handle the history with great respect.',
        avatarInitials: 'AO',
        avatarBg: 'bg-primary-fixed'
      },
      {
        author: 'David Miller',
        role: 'Verified International Traveler',
        rating: 5,
        text: 'Moving and historical. Standing in the dungeons and walking through the Door of No Return is something I will never forget.',
        avatarInitials: 'DM',
        avatarBg: 'bg-secondary-fixed'
      }
    ],
    mapImage: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBMQQXhk7MffwE2M0ZjaYktbftVUlRQ-RsEwq6gxwZhXw9jFPhOvV4y7Vi8IwQ4NVjVDw0ABIyCtPIV3-GoZoLjYNb-cKluwu2dAlL22paGO8Q1BPGsENqFqTIti6yxezx9w4IzhKcLXhhP6r3PW6_VsXCfUVb6J7YWgfkx29Lir1SB02KDnxiKV7rjReyJpGfw7Rcjz7HKF1Og3CuQf4mAIJ2MDztOho-I7diL_BeNsSBOhZbhTx3A8Nw75wNVtRGcJn9rwusBQohu',
    locationText: 'Victoria Road, Cape Coast, Central Region',
    phone: '+233 33 213 2526',
    estimatedTravel: '3h from Accra'
  },
  'kakum-national-park': {
    id: 'kakum-national-park',
    name: 'Kakum Canopy Walk',
    region: 'Central Region',
    score: 8.7,
    readinessPct: 94,
    readinessText: 'Excellent',
    rating: 4.8,
    reviewsCount: '1.2k Reviews',
    categories: ['Wildlife', 'Adventure'],
    descriptionTitle: 'A Journey Above the Canopy',
    paragraphs: [
      "Established in 1932, Kakum National Park is home to one of only three canopy walkways in Africa. This pristine rainforest spans 375 square kilometers and serves as a sanctuary for endangered species including forest elephants and Diana monkeys.",
      "The highlight of the park is the suspension bridge, consisting of seven bridges and spanning 330 meters. It offers a unique vantage point to witness the diverse birdlife and lush vegetation of the Guinea-Congolian forest ecosystem. Whether you're an avid hiker or a culture enthusiast, the park offers a transformative experience connecting you to Ghana's natural heritage."
    ],
    desktopHeroImage: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCHCkS-Pw7QHhrP5YBKBQGLUc7TULvmUs1SVn-FRj5cs169Ow44GHNpIHSc2JklUPv_xgfnBc4fLjQFpJkIA0R0i_OoDZWpKIbVgP5vRYHnhXjGjqDR8QY6-ysNztk2yRjg4AG3uGDW5YXV0esFmxo87xhbjVnibRsrDksjYOSFoXRv-g47xuzgwb-kRQenwxuHB8yo4QcVnv-twYzu7f-MfIMeGmff-TKWnnhJAY2TqmOghfTd57piPi7M8SE5GguQbO-MOLM6bms4',
    mobileHeroImage: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAMHA1rMp-33YtPzo31q8fiKKQxDbtLGVSJMf2xgPiNQMutbgjDvc7jBE7DbH6hVRPw3um8CxQ1cnVCu7Zer0EGC5SvxWM2ovQDZXfgsDoVdLjFbGsqClFyEUhol7Vd838DA8Iw_-BKRBAORrtFgLJBq1pcN3fxI6Qo1gyXftSHR4uYnKFB6OjL0jM8jXhGd9gUEhxUXcKsVfGJlSdMs8sUsntxQq1Fxb3w_vWL_-OmYU62Cd5QM0XQbOXIrtnPMZxjkIq1x14Qe2ge',
    price: 'GHS 60',
    priceUnit: '/ person',
    momoSupported: true,
    lowSignal: true,
    familyFriendly: true,
    highlights: [
      'Walk the 330-metre canopy walkway suspended 30 metres above the rainforest floor',
      'Spot forest elephants, Diana monkeys, and over 200 bird species from the treetop vantage point',
      'Take a guided night walk through the forest to hear the sounds of the jungle at dusk',
      'Visit the visitor centre to learn about Ghana rainforest conservation programmes',
    ],
    proTips: {
      eat: 'Try the authentic Fante Kenkey at the nearby roadside stalls for a true Central Region taste.',
      wear: 'Comfortable hiking boots and lightweight, breathable cotton clothing to manage the humidity.'
    },
    etiquette: {
      quote: 'Respect the Silence of the Trees.',
      items: [
        'No littering (Fine enforced)',
        'Commercial filming needs permit'
      ]
    },
    reviews: [
      {
        author: 'Adwoa Mansah',
        role: 'Verified Local Traveler',
        rating: 5,
        text: "The canopy walk is breathtaking. I've been three times and every time I see something new. Highly recommend arriving at 8:00 AM before the crowds.",
        avatarInitials: 'AM',
        avatarBg: 'bg-primary-fixed'
      },
      {
        author: 'John Smith',
        role: 'Verified International Traveler',
        rating: 4,
        text: 'An incredible experience. The guides are very knowledgeable about the plant species. The path is well-maintained and felt very safe.',
        avatarInitials: 'JS',
        avatarBg: 'bg-secondary-fixed'
      }
    ],
    mapImage: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBMQQXhk7MffwE2M0ZjaYktbftVUlRQ-RsEwq6gxwZhXw9jFPhOvV4y7Vi8IwQ4NVjVDw0ABIyCtPIV3-GoZoLjYNb-cKluwu2dAlL22paGO8Q1BPGsENqFqTIti6yxezx9w4IzhKcLXhhP6r3PW6_VsXCfUVb6J7YWgfkx29Lir1SB02KDnxiKV7rjReyJpGfw7Rcjz7HKF1Og3CuQf4mAIJ2MDztOho-I7diL_BeNsSBOhZbhTx3A8Nw75wNVtRGcJn9rwusBQohu',
    locationText: 'Abrafo-Odumase, Cape Coast Road',
    phone: '+233 24 000 0000',
    estimatedTravel: '3h 20m from Accra'
  },
  'bonwire-kente-weaving': {
    id: 'bonwire-kente-weaving',
    name: 'Bonwire Kente Weaving',
    region: 'Ashanti Region',
    score: 8.1,
    readinessPct: 91,
    readinessText: 'Excellent',
    rating: 4.6,
    reviewsCount: '850 Reviews',
    categories: ['Culture', 'Art', 'Workshop'],
    descriptionTitle: "The Birthplace of Ghana's Royal Cloth",
    paragraphs: [
      "Bonwire is the historic town in the Ashanti Region where the art of Kente weaving was first developed in the 17th century. Kente is a hand-woven silk and cotton fabric made of interwoven cloth strips, historically worn by Ashanti royalty.",
      "Visitors can witness local weavers operating traditional wooden looms with remarkable speed and precision. You can even try weaving your own strip or purchase authentic Kente fabrics directly from the local cooperative."
    ],
    desktopHeroImage: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDGC9IbvlqN7aZk8EGsINdc0lS8NMtbkCv6Iqs9TNJzhj0dBs8qCztv65qDuS_yUxWDT3tUcD9kHQrNPezYcQAP8hbEea5S3hTtAKK22nG6ZeYnb7DTeaQ8bR4e7nLDchSKzEstGhZ9-Wb-EX7MFMiLQ3JZRZVnI8OnSIGs_3-jx90-4qxYH3KV7kL1QIIcYbt2iDAPJ2qHhVlj60Qs_5OsQ7obl2xJqLuE5TZ1UsJz-vm2PGggZkBQV8-ZCsZEMAFKLqY0dVuQgLNq',
    mobileHeroImage: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDGC9IbvlqN7aZk8EGsINdc0lS8NMtbkCv6Iqs9TNJzhj0dBs8qCztv65qDuS_yUxWDT3tUcD9kHQrNPezYcQAP8hbEea5S3hTtAKK22nG6ZeYnb7DTeaQ8bR4e7nLDchSKzEstGhZ9-Wb-EX7MFMiLQ3JZRZVnI8OnSIGs_3-jx90-4qxYH3KV7kL1QIIcYbt2iDAPJ2qHhVlj60Qs_5OsQ7obl2xJqLuE5TZ1UsJz-vm2PGggZkBQV8-ZCsZEMAFKLqY0dVuQgLNq',
    price: 'Free',
    priceUnit: 'entry',
    momoSupported: true,
    lowSignal: false,
    familyFriendly: true,
    highlights: [
      'Watch master weavers operate traditional wooden looms with remarkable speed and precision',
      'Try weaving your own strip of Kente cloth under the guidance of an experienced craftsperson',
      'Purchase authentic Kente cloth directly from the cooperative at fair community prices',
      'Learn the symbolic meaning behind different Kente patterns used by Ashanti royalty',
    ],
    proTips: {
      eat: 'Enjoy authentic Ashanti Fufu with Light Soup or Goat Soup at the local eateries in Bonwire.',
      wear: 'Casual clothes. Be prepared for outdoor walking under covered weaving structures.'
    },
    etiquette: {
      quote: 'Preserving the Craft of Kings.',
      items: [
        'Ask before taking photos of weavers',
        'Support the local community by purchasing from authorized weavers'
      ]
    },
    reviews: [
      {
        author: 'Kwabena Boateng',
        role: 'Verified Local Traveler',
        rating: 5,
        text: 'Amazing to see the master weavers at work. They explain the meaning of different patterns and colors. Bought a beautiful stole.',
        avatarInitials: 'KB',
        avatarBg: 'bg-primary-fixed'
      },
      {
        author: 'Sarah Jenkins',
        role: 'Verified International Traveler',
        rating: 4,
        text: 'A wonderful cultural experience! The weavers are extremely welcoming and patient when showing you how the loom works.',
        avatarInitials: 'SJ',
        avatarBg: 'bg-secondary-fixed'
      }
    ],
    mapImage: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBMQQXhk7MffwE2M0ZjaYktbftVUlRQ-RsEwq6gxwZhXw9jFPhOvV4y7Vi8IwQ4NVjVDw0ABIyCtPIV3-GoZoLjYNb-cKluwu2dAlL22paGO8Q1BPGsENqFqTIti6yxezx9w4IzhKcLXhhP6r3PW6_VsXCfUVb6J7YWgfkx29Lir1SB02KDnxiKV7rjReyJpGfw7Rcjz7HKF1Og3CuQf4mAIJ2MDztOho-I7diL_BeNsSBOhZbhTx3A8Nw75wNVtRGcJn9rwusBQohu',
    locationText: 'Bonwire Road, Ejisu-Juaben District, Ashanti Region',
    phone: '+233 24 123 4567',
    estimatedTravel: '4h 30m from Accra'
  },
  'mole-national-park': {
    id: 'mole-national-park',
    name: 'Mole National Park',
    region: 'Northern Region',
    score: 8.9,
    readinessPct: 89,
    readinessText: 'Excellent',
    rating: 4.7,
    reviewsCount: '1.8k Reviews',
    categories: ['Safari', 'Wildlife'],
    descriptionTitle: "Ghana's Largest Wildlife Sanctuary",
    paragraphs: [
      "Mole National Park is Ghana's largest and most prestigious wildlife refuge, covering 4,840 square kilometers. Located in the Savannah Region, it is famous for its population of African savannah elephants, which can be observed at close range.",
      "The park offers both walking safaris and driving safaris guided by armed rangers. Visitors can also spot baboons, monkeys, warthogs, antelopes, and over 300 species of birds, making it a paradise for nature lovers."
    ],
    desktopHeroImage: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCC4xFPjziSkwQ7wl0OE9TjR1XjIl895E-5mYlOQCJtEvoClEEsA0zRtlENb9nFsFmFbk7TbWKpEZn045gVmMQmLy2xv2Q1nAohV-5aCyF7uzNRIR8b9eGI_8yB8Fta9Z0N8444pnyXilzDGZwV2iykp19-2H23LaYHOhMP6YmgjxMFm-EDReVHyPO_RC_Sl3vhphWB4RiPFIpIVOJCP1HnPud5CZvhV338I-WGcyHoXfVl5tMoeOktIWEHJQwWPbdNrXi83mATzMKb',
    mobileHeroImage: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCC4xFPjziSkwQ7wl0OE9TjR1XjIl895E-5mYlOQCJtEvoClEEsA0zRtlENb9nFsFmFbk7TbWKpEZn045gVmMQmLy2xv2Q1nAohV-5aCyF7uzNRIR8b9eGI_8yB8Fta9Z0N8444pnyXilzDGZwV2iykp19-2H23LaYHOhMP6YmgjxMFm-EDReVHyPO_RC_Sl3vhphWB4RiPFIpIVOJCP1HnPud5CZvhV338I-WGcyHoXfVl5tMoeOktIWEHJQwWPbdNrXi83mATzMKb',
    price: 'GHS 120',
    priceUnit: '/ day',
    momoSupported: true,
    lowSignal: true,
    familyFriendly: true,
    highlights: [
      'Go on a morning walking safari with armed rangers right next to elephant herds at the watering holes',
      'Watch elephants, warthogs, baboons and green monkeys from the Mole Motel veranda at sunset',
      'Take a drive safari through the savannah to reach harder-to-access areas of the 4,840 km² park',
      'Visit Larabanga, home to the oldest mosque in Ghana, just 10 km from the park entrance',
    ],
    proTips: {
      eat: "Dine at the Mole Motel restaurant, which overlooks the park's main watering holes where elephants bathe.",
      wear: 'Earth-toned, lightweight clothing and sturdy closed shoes. Avoid bright colors that might startle animals.'
    },
    etiquette: {
      quote: 'Living in Harmony with Wildlife.',
      items: [
        'Always stay behind your guide',
        'Do not feed or tease the animals (especially baboons)'
      ]
    },
    reviews: [
      {
        author: 'Fuseini Adams',
        role: 'Verified Local Traveler',
        rating: 5,
        text: 'Unbelievable experience! We saw a herd of five elephants bathing in the pond just 50 meters away during our walking safari.',
        avatarInitials: 'FA',
        avatarBg: 'bg-primary-fixed'
      },
      {
        author: 'Emily Watson',
        role: 'Verified International Traveler',
        rating: 4,
        text: 'Mole is beautiful. Walking safari is highly recommended. The rangers are excellent and know exactly where the wildlife is.',
        avatarInitials: 'EW',
        avatarBg: 'bg-secondary-fixed'
      }
    ],
    mapImage: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBMQQXhk7MffwE2M0ZjaYktbftVUlRQ-RsEwq6gxwZhXw9jFPhOvV4y7Vi8IwQ4NVjVDw0ABIyCtPIV3-GoZoLjYNb-cKluwu2dAlL22paGO8Q1BPGsENqFqTIti6yxezx9w4IzhKcLXhhP6r3PW6_VsXCfUVb6J7YWgfkx29Lir1SB02KDnxiKV7rjReyJpGfw7Rcjz7HKF1Og3CuQf4mAIJ2MDztOho-I7diL_BeNsSBOhZbhTx3A8Nw75wNVtRGcJn9rwusBQohu',
    locationText: 'Damongo, Savannah Region, Ghana',
    phone: '+233 20 812 3456',
    estimatedTravel: '9h 30m from Accra'
  },
  'boti-falls': {
    id: 'boti-falls',
    name: 'Boti Falls',
    region: 'Eastern Region',
    score: 7.8,
    readinessPct: 85,
    readinessText: 'Very Good',
    rating: 4.5,
    reviewsCount: '620 Reviews',
    categories: ['Nature', 'Hiking'],
    descriptionTitle: 'The Majestic Twin Waterfalls',
    paragraphs: [
      "Boti Falls is a double fall side-by-side during the high flow season. These fall from two distinct rivers and are mythologically referred to by locals as the 'male' and 'female' falls, which create a beautiful rainbow when they merge.",
      "The site also features the famous Umbrella Rock and the three-headed palm tree, which can be reached via a scenic guided hike through the forest. It is a perfect day-trip destination from Accra."
    ],
    desktopHeroImage: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAvGauoKDrHrWvk8wfiO-zKhJIctlFzy8NYjmaTWXVbjZQUUdj9f85M2EVBx8h_0J0guryLZQUhE6dhxE7rLDN1AYCDNtVQFVmXwgs7pA7v6p06rXF-H3fue25hbtmqUcEBrctDImCxm21EusATqDdSituGMsx67QBBoGTlM797uc2JsudmMrvpISkMDTDoZF7TqOrLnTKt9I8gdsQ8iEY5ttz2VRDrkIlUfeY8yFHCQ61iwt2kwgtiHeXQ9OzG63eL0LQTm8lvMOsu',
    mobileHeroImage: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAvGauoKDrHrWvk8wfiO-zKhJIctlFzy8NYjmaTWXVbjZQUUdj9f85M2EVBx8h_0J0guryLZQUhE6dhxE7rLDN1AYCDNtVQFVmXwgs7pA7v6p06rXF-H3fue25hbtmqUcEBrctDImCxm21EusATqDdSituGMsx67QBBoGTlM797uc2JsudmMrvpISkMDTDoZF7TqOrLnTKt9I8gdsQ8iEY5ttz2VRDrkIlUfeY8yFHCQ61iwt2kwgtiHeXQ9OzG63eL0LQTm8lvMOsu',
    price: 'GHS 25',
    priceUnit: '/ person',
    momoSupported: true,
    lowSignal: false,
    familyFriendly: true,
    highlights: [
      'See the twin male and female waterfalls that create a dazzling rainbow when they merge during rainy season',
      'Hike through lush jungle to reach the famous Umbrella Rock balancing precariously at the cliff edge',
      'Find the rare three-headed palm tree, one of the most photographed natural curiosities in Ghana',
      'Swim in the natural pool at the base of the falls during the dry season with your guide',
    ],
    proTips: {
      eat: 'Pack a picnic lunch to enjoy at the falls, or buy street snacks like plantain chips from local vendors.',
      wear: 'Sturdy shoes with good grip for the hike to Umbrella Rock. Bring swimwear and a change of clothes.'
    },
    etiquette: {
      quote: "Appreciating Nature's Wonders.",
      items: [
        'Stick to marked trails',
        'Swimming is only allowed when guided and safe'
      ]
    },
    reviews: [
      {
        author: 'Esi Mensah',
        role: 'Verified Local Traveler',
        rating: 5,
        text: 'Lovely place. The hike to Umbrella Rock is steep but worth it. The twin falls are stunning if you visit during the rainy season.',
        avatarInitials: 'EM',
        avatarBg: 'bg-primary-fixed'
      },
      {
        author: 'Marcus Vance',
        role: 'Verified International Traveler',
        rating: 4,
        text: 'Great escape from the city. The hike was fun and our guide was wonderful, sharing local legends about the three-headed palm tree.',
        avatarInitials: 'MV',
        avatarBg: 'bg-secondary-fixed'
      }
    ],
    mapImage: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBMQQXhk7MffwE2M0ZjaYktbftVUlRQ-RsEwq6gxwZhXw9jFPhOvV4y7Vi8IwQ4NVjVDw0ABIyCtPIV3-GoZoLjYNb-cKluwu2dAlL22paGO8Q1BPGsENqFqTIti6yxezx9w4IzhKcLXhhP6r3PW6_VsXCfUVb6J7YWgfkx29Lir1SB02KDnxiKV7rjReyJpGfw7Rcjz7HKF1Og3CuQf4mAIJ2MDztOho-I7diL_BeNsSBOhZbhTx3A8Nw75wNVtRGcJn9rwusBQohu',
    locationText: 'Boti, Huhunya, Eastern Region, Ghana',
    phone: '+233 24 555 6789',
    estimatedTravel: '2h from Accra'
  },
  'nkrumah-memorial': {
    id: 'nkrumah-memorial',
    name: 'Nkrumah Memorial',
    region: 'Greater Accra',
    score: 9.5,
    readinessPct: 96,
    readinessText: 'Excellent',
    rating: 4.9,
    reviewsCount: '3.1k Reviews',
    categories: ['History', 'Museum', 'Urban'],
    descriptionTitle: 'Honoring the Father of Modern Ghana',
    paragraphs: [
      "The Kwame Nkrumah Memorial Park is dedicated to the prominent Ghanaian leader Kwame Nkrumah, who led the country to independence from British colonial rule in 1957. The park contains his mausoleum and a museum showcasing his life.",
      "The mausoleum itself is a masterpiece of modern architecture, shaped like an upside-down sword, which in Akan culture symbolises peace. Surrounded by beautiful fountains and manicured lawns, it is a serene place of reflection."
    ],
    desktopHeroImage: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCf3xOmwSXPv3JCMVQXIohPDDEuJFQuSfMvqqoX-aVnBnCx0Gvp2UKW9rB-FSo5G_cZRvtN_iy9r9lhUsEtzhjKaZMeP1BYzHKaUONWYXz1BTzP_kb3B7GKFflthKaDNJeHLgmKyUS8u0pGZ_iEiFua1TMoJrR1QUB-F58FYWX1lOWSc5WOXNBZDFFOXvCiTqyUC8wqU14i7PTtQadKTcuyJW9fEMOESD9KiugQZZPyZpmpIq6r_Xs3zACfLgfJxn6aDelA-tWwGL8R',
    mobileHeroImage: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCf3xOmwSXPv3JCMVQXIohPDDEuJFQuSfMvqqoX-aVnBnCx0Gvp2UKW9rB-FSo5G_cZRvtN_iy9r9lhUsEtzhjKaZMeP1BYzHKaUONWYXz1BTzP_kb3B7GKFflthKaDNJeHLgmKyUS8u0pGZ_iEiFua1TMoJrR1QUB-F58FYWX1lOWSc5WOXNBZDFFOXvCiTqyUC8wqU14i7PTtQadKTcuyJW9fEMOESD9KiugQZZPyZpmpIq6r_Xs3zACfLgfJxn6aDelA-tWwGL8R',
    price: 'GHS 50',
    priceUnit: '/ person',
    momoSupported: true,
    lowSignal: false,
    familyFriendly: true,
    highlights: [
      "Visit the mausoleum shaped like an inverted sword - a symbol of peace in Akan culture - where Nkrumah rests",
      "Explore the museum with personal items, speeches, letters and photographs from Ghana's first president",
      'Stroll through the manicured gardens with fountains and elegant sculptures of pan-African leaders',
      'Attend the annual Independence Day ceremony held on March 6th at the adjacent Black Star Square',
    ],
    proTips: {
      eat: 'Try delicious Jollof rice and Kelewele at restaurants in the nearby arts center or downtown Accra.',
      wear: 'Standard casual wear. Walking is mostly on paved paths, so any comfortable shoes are fine.'
    },
    etiquette: {
      quote: 'Paying Homage to History.',
      items: [
        'Speak softly inside the mausoleum',
        'No touching of sensitive exhibits in the museum'
      ]
    },
    reviews: [
      {
        author: 'Yao Dzide',
        role: 'Verified Local Traveler',
        rating: 5,
        text: "Beautifully renovated park! The fountains are spectacular, and the museum houses a fascinating collection of Nkrumah's personal items.",
        avatarInitials: 'YD',
        avatarBg: 'bg-primary-fixed'
      },
      {
        author: 'Chloe Bennett',
        role: 'Verified International Traveler',
        rating: 5,
        text: 'A must-visit in Accra. The tour is quick but very informative. The design of the mausoleum is truly stunning.',
        avatarInitials: 'CB',
        avatarBg: 'bg-secondary-fixed'
      }
    ],
    mapImage: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBMQQXhk7MffwE2M0ZjaYktbftVUlRQ-RsEwq6gxwZhXw9jFPhOvV4y7Vi8IwQ4NVjVDw0ABIyCtPIV3-GoZoLjYNb-cKluwu2dAlL22paGO8Q1BPGsENqFqTIti6yxezx9w4IzhKcLXhhP6r3PW6_VsXCfUVb6J7YWgfkx29Lir1SB02KDnxiKV7rjReyJpGfw7Rcjz7HKF1Og3CuQf4mAIJ2MDztOho-I7diL_BeNsSBOhZbhTx3A8Nw75wNVtRGcJn9rwusBQohu',
    locationText: 'High Street, Accra, Greater Accra, Ghana',
    phone: '+233 30 268 0100',
    estimatedTravel: '15m from Accra'
  },
  'makola-market': {
    id: 'makola-market',
    name: 'Makola Market Tour',
    region: 'Greater Accra',
    score: 8.5,
    readinessPct: 92,
    readinessText: 'Very Good',
    rating: 4.7,
    reviewsCount: '950 Reviews',
    categories: ['Culture', 'Shopping'],
    descriptionTitle: 'The Vibrant Heartbeat of Accra',
    paragraphs: [
      "Makola Market is a renowned marketplace and shopping district in the centre of the city of Accra. It was constructed in 1924 and stands as the epicentre of urban trade in Ghana, dominated by strong, entrepreneurial Ghanaian women.",
      "A guided walking tour through Makola is a rich sensory experience. Visitors can explore stalls filled with colorful wax prints, fresh local produce, traditional medicines, handcrafted beads, and delicious street food, capturing the authentic spirit of Accra."
    ],
    desktopHeroImage: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCiB4aCTpXhhQv7-UKa_xEmGMMapmX4OSiKgPmsuhtrjGIbTu9GlNmItLI6p3JdWwGQkPOfzVSVu3-ZNvvNRcaHfzRKvqMPpi0TgdfJ4_mpFs5QoaUnfbnUwN5-ESi3d3FqpxE8cl2vJS9_5w_joR9H5KyHEMJnxYCaGfHM4bnwoURT-BHz_x3kTO0c3EXU7VtqvP9T3qp3Sqkj8dFSvpR1GRNrNosQeHo3Lipz1UuxnpArV1t2dlAc7mmo7hJf8nO4pYkUvbBYmm7D',
    mobileHeroImage: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCiB4aCTpXhhQv7-UKa_xEmGMMapmX4OSiKgPmsuhtrjGIbTu9GlNmItLI6p3JdWwGQkPOfzVSVu3-ZNvvNRcaHfzRKvqMPpi0TgdfJ4_mpFs5QoaUnfbnUwN5-ESi3d3FqpxE8cl2vJS9_5w_joR9H5KyHEMJnxYCaGfHM4bnwoURT-BHz_x3kTO0c3EXU7VtqvP9T3qp3Sqkj8dFSvpR1GRNrNosQeHo3Lipz1UuxnpArV1t2dlAc7mmo7hJf8nO4pYkUvbBYmm7D',
    price: 'Free',
    priceUnit: 'entry',
    momoSupported: true,
    lowSignal: false,
    familyFriendly: true,
    highlights: [
      'Navigate the labyrinthine stalls with an expert local guide who knows the best fabric vendors',
      "Bargain for vibrant wax-print fabrics worn by everyone from market traders to Accra's fashionistas",
      'Sample street food classics including Kelewele, Waakye, and fresh coconut water from the vendors',
      'Visit the bead and craft section to pick up handmade jewellery straight from the artisans',
    ],
    proTips: {
      eat: 'Try hot Kelewele (spiced fried plantain) or Waakye from the famous food stalls inside the market.',
      wear: 'Casual clothes and secure closed-toe walking shoes. Avoid carrying bulky bags.'
    },
    etiquette: {
      quote: 'Immerse Yourself in the Commerce.',
      items: [
        'Always ask vendors politely before taking photos of them',
        'Bargain with a friendly smile—it is expected and part of the culture'
      ]
    },
    reviews: [
      {
        author: 'Kojo Mensah',
        role: 'Verified Local Traveler',
        rating: 5,
        text: 'The energy in Makola is unmatched. If you want to experience the real Accra, you must go. A guide is highly recommended for first-timers.',
        avatarInitials: 'KM',
        avatarBg: 'bg-primary-fixed'
      },
      {
        author: 'Jessica Taylor',
        role: 'Verified International Traveler',
        rating: 4,
        text: 'An absolute sensory overload in the best way possible! The fabrics are beautiful and cheap. Wear comfortable shoes.',
        avatarInitials: 'JT',
        avatarBg: 'bg-secondary-fixed'
      }
    ],
    mapImage: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBMQQXhk7MffwE2M0ZjaYktbftVUlRQ-RsEwq6gxwZhXw9jFPhOvV4y7Vi8IwQ4NVjVDw0ABIyCtPIV3-GoZoLjYNb-cKluwu2dAlL22paGO8Q1BPGsENqFqTIti6yxezx9w4IzhKcLXhhP6r3PW6_VsXCfUVb6J7YWgfkx29Lir1SB02KDnxiKV7rjReyJpGfw7Rcjz7HKF1Og3CuQf4mAIJ2MDztOho-I7diL_BeNsSBOhZbhTx3A8Nw75wNVtRGcJn9rwusBQohu',
    locationText: 'Kojo Thompson Road, Central Accra, Greater Accra, Ghana',
    phone: '+233 24 999 8888',
    estimatedTravel: '10m from Accra'
  }
};

// ---------------------------------------------------------------------------
// Shared assets & helpers
// ---------------------------------------------------------------------------

const FOOD_IMAGE =
  'https://lh3.googleusercontent.com/aida-public/AB6AXuDzqfoUKB-JluYhQRkpZF78-0zcXj7KCpby5g10mX5au4llfw_IL2GNeZmz4C-7mvScYGHObIaY0xMbB8CiieG_ruA8m37MtvE8TjdJnnm1-O0lIFz_oJWurAX3vgwmfCC5lUmchKQVMj-IZtn5SjjQ8efR5Yz7fMEZIJyua5qLCQJt5j9K5Bx4O-_r7DlIV7KmCI4WBxxjbhp_PsFvsz-0r9SsOf5xhA87rSZ5aiav1u7waJAtbwwxppGOe1uq3N4Zkl2GVwBKwtX3';

const TRAVELLER_AVATARS = [
  'https://lh3.googleusercontent.com/aida-public/AB6AXuCfrmUxozhCfkDvByI9bIBYsl8Dyj6E110SARSC2I1A69JurIL89x8GX3oQd1bphWKFEWKBuPuBRUjCaTr-D2FjKEdHzTXakvST-2meyYI4fTi7Tyt7Dd1LuP_-ulXmsPhEBOHZPTYGP225p-CHWQcMav_pTXDYRDvQctZJysLGPYJqeBkpSHEssK3_YwAs83NxJSxeb2PNlp7haeAthQSeQfcN9nWupMeO7leeP0m6FDD_BVY7z36WzcH0uu34NATGMPk8x2Nd7vwT',
  'https://lh3.googleusercontent.com/aida-public/AB6AXuDxBlF6ZVtb-mKB1IfrGGTLuJcN5NRZASkydMHaF8HYHcp10R2_ram0m6URTxUsucPfu8gRs3HOxxAY7wADIziN3KQOORag7ypZO3tcLP7C5fDGhkr-3fkvP5TnSuivo5S47Hn1GrTGLHSNP68a355Xl728i_bPhbKs8kZ84rFVx9GvDvFjDYZFv3kbUtLQTp2dGXCTmE72kyUqbcPHCPcu-Vfyw6e4qcdozyZS5RNAszWNQKCoC7sP5uPwOxtnuOPsaxHDPrfD0Y9P',
];

const SECTIONS = [
  { id: 'overview', label: 'Overview' },
  { id: 'highlights', label: 'Highlights' },
  { id: 'know', label: 'What to know' },
  { id: 'location', label: 'Location' },
  { id: 'reviews', label: 'Reviews' },
];

const SAVED_KEY = 'ghx:saved-attractions';
const MAX_GUESTS = 15;
const OFFLINE_SIZE_MB = 12;

interface GalleryItem {
  src: string;
  alt: string;
  caption: string;
}

function parsePrice(price: string) {
  const n = parseInt(price.replace(/[^\d]/g, ''), 10);
  return Number.isFinite(n) ? n : 0;
}

function toISODate(d: Date) {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function formatDate(iso: string) {
  if (!iso) return '';
  return new Date(`${iso}T00:00:00`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
}

function Stars({ rating, className = 'text-[16px]' }: { rating: number; className?: string }) {
  return (
    <span className="inline-flex text-secondary-fixed-dim" aria-label={`${rating} out of 5 stars`}>
      {Array.from({ length: 5 }).map((_, i) => (
        <span
          key={i}
          aria-hidden="true"
          className={`material-symbols-outlined ${className} ${i < Math.round(rating) ? '' : 'text-outline-variant'}`}
          style={i < Math.round(rating) ? { fontVariationSettings: "'FILL' 1" } : undefined}
        >
          star
        </span>
      ))}
    </span>
  );
}

// ---------------------------------------------------------------------------
// Booking pieces
// ---------------------------------------------------------------------------

interface BookingState {
  date: string;
  setDate: (v: string) => void;
  guests: number;
  setGuests: (v: number) => void;
  today: string;
  dateError: boolean;
}

function BookingFields({ booking, dateInputRef, idPrefix }: { booking: BookingState; dateInputRef?: React.Ref<HTMLInputElement>; idPrefix: string }) {
  const { date, setDate, guests, setGuests, today, dateError } = booking;

  const quickDates = useMemo(() => {
    if (!today) return [];
    const base = new Date(`${today}T00:00:00`);
    const tomorrow = new Date(base);
    tomorrow.setDate(base.getDate() + 1);
    const saturday = new Date(base);
    const add = (6 - base.getDay() + 7) % 7 || 7;
    saturday.setDate(base.getDate() + add);
    return [
      { label: 'Today', value: toISODate(base) },
      { label: 'Tomorrow', value: toISODate(tomorrow) },
      { label: `Sat ${saturday.getDate()}`, value: toISODate(saturday) },
    ];
  }, [today]);

  const showError = dateError && !date;

  return (
    <div>
      <div
        className={`overflow-hidden rounded-2xl border bg-surface-container-lowest transition duration-300 focus-within:ring-4 ${
          showError ? 'border-error focus-within:ring-error/10' : 'border-outline-variant focus-within:border-primary focus-within:ring-primary/10'
        }`}
      >
        <label htmlFor={`${idPrefix}-date`} className="block cursor-pointer border-b border-outline-variant/70 px-4 py-3">
          <span className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-on-surface-variant">Visit date</span>
          <input
            ref={dateInputRef}
            id={`${idPrefix}-date`}
            type="date"
            value={date}
            min={today || undefined}
            onChange={(e) => setDate(e.target.value)}
            aria-invalid={showError}
            className="mt-1 block w-full cursor-pointer border-0 bg-transparent p-0 text-[15px] text-on-surface focus:outline-none focus:ring-0"
          />
        </label>
        <div className="flex items-center justify-between px-4 py-3">
          <div>
            <span id={`${idPrefix}-guests`} className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-on-surface-variant">
              Guests
            </span>
            <p className="mt-1 text-[15px] text-on-surface" aria-live="polite">
              <span key={guests} className="tabular inline-block animate-fade-in">
                {guests}
              </span>{' '}
              {guests === 1 ? 'guest' : 'guests'}
            </p>
          </div>
          <div className="flex items-center gap-2" role="group" aria-labelledby={`${idPrefix}-guests`}>
            {[
              { icon: 'remove', label: 'Remove a guest', disabled: guests <= 1, next: guests - 1 },
              { icon: 'add', label: 'Add a guest', disabled: guests >= MAX_GUESTS, next: guests + 1 },
            ].map((b) => (
              <button
                key={b.icon}
                type="button"
                aria-label={b.label}
                disabled={b.disabled}
                onClick={() => setGuests(b.next)}
                className="press flex h-9 w-9 items-center justify-center rounded-full border border-outline-variant text-on-surface transition-colors hover:border-on-surface/40 disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:border-outline-variant"
              >
                <span className="material-symbols-outlined text-[18px]">{b.icon}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {showError && (
        <p role="alert" className="mt-2 flex animate-slide-down items-center gap-1.5 text-[13px] text-error">
          <span className="material-symbols-outlined text-[16px]">error</span>
          Pick a date to check availability.
        </p>
      )}

      {quickDates.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {quickDates.map((q) => {
            const active = date === q.value;
            return (
              <button
                key={q.label}
                type="button"
                aria-pressed={active}
                onClick={() => setDate(q.value)}
                className={`press rounded-full border px-3 py-1.5 text-[13px] font-medium transition-all duration-300 ${
                  active
                    ? 'border-ink bg-ink text-white'
                    : 'border-outline-variant bg-surface-container-lowest text-on-surface-variant hover:border-on-surface/30 hover:text-on-surface'
                }`}
              >
                {q.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function PriceBreakdown({ unitPrice, guests, priceUnit }: { unitPrice: number; guests: number; priceUnit: string }) {
  if (unitPrice === 0) {
    return (
      <div className="flex items-center justify-between text-[14px]">
        <span className="text-on-surface-variant">
          Entry for {guests} {guests === 1 ? 'guest' : 'guests'}
        </span>
        <span className="font-semibold text-primary">Free</span>
      </div>
    );
  }
  const subtotal = unitPrice * guests;
  const fee = Math.round(subtotal * 0.05);
  const unitLabel = priceUnit.replace('/', '').trim();
  return (
    <dl className="space-y-2.5 text-[14px]">
      <div className="flex items-center justify-between">
        <dt className="text-on-surface-variant">
          <span className="tabular">₵{unitPrice}</span> × <span className="tabular">{guests}</span> {guests === 1 ? 'guest' : 'guests'}
          {unitLabel === 'day' && <span className="text-outline"> · per day</span>}
        </dt>
        <dd className="tabular text-on-surface">₵{subtotal}</dd>
      </div>
      <div className="flex items-center justify-between">
        <dt className="text-on-surface-variant" title="Covers secure MoMo/card processing and 24/7 traveller support">
          <span className="underline decoration-outline-variant decoration-dotted underline-offset-4">Service fee</span>
        </dt>
        <dd className="tabular text-on-surface">₵{fee}</dd>
      </div>
      <div className="flex items-center justify-between border-t border-outline-variant/70 pt-3 text-[15px] font-semibold">
        <dt>Total</dt>
        <dd key={subtotal} className="tabular animate-fade-in">
          ₵{subtotal + fee}
        </dd>
      </div>
    </dl>
  );
}

// ---------------------------------------------------------------------------
// Lightbox
// ---------------------------------------------------------------------------

function Lightbox({
  items,
  index,
  onClose,
  onIndex,
}: {
  items: GalleryItem[];
  index: number;
  onClose: () => void;
  onIndex: (i: number) => void;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const touchX = useRef<number | null>(null);
  const count = items.length;
  const go = useCallback((delta: number) => onIndex((index + delta + count) % count), [index, count, onIndex]);

  useEffect(() => {
    closeRef.current?.focus();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') go(1);
      if (e.key === 'ArrowLeft') go(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go, onClose]);

  const item = items[index];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Photo gallery"
      className="fixed inset-0 z-[80] flex animate-fade-in flex-col bg-ink/95 text-white"
      style={{ animationDuration: '0.35s' }}
    >
      <div className="flex items-center justify-between px-4 py-4 md:px-8">
        <p className="tabular text-[14px] text-white/70">
          {index + 1} / {count}
        </p>
        <button
          ref={closeRef}
          onClick={onClose}
          className="press inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-[14px] font-medium text-white/90 transition-colors hover:bg-white/10"
        >
          <span className="material-symbols-outlined text-[20px]">close</span>
          Close
        </button>
      </div>

      <div
        className="relative flex min-h-0 flex-1 items-center justify-center px-4 md:px-24"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
        onTouchStart={(e) => {
          touchX.current = e.touches[0].clientX;
        }}
        onTouchEnd={(e) => {
          if (touchX.current === null) return;
          const dx = e.changedTouches[0].clientX - touchX.current;
          if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
          touchX.current = null;
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img key={index} src={item.src} alt={item.alt} className="max-h-full max-w-full animate-scale-in rounded-xl object-contain shadow-lift" />

        {count > 1 && (
          <>
            <button
              onClick={() => go(-1)}
              aria-label="Previous photo"
              className="press absolute left-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20 md:left-8 md:h-12 md:w-12"
            >
              <span className="material-symbols-outlined">chevron_left</span>
            </button>
            <button
              onClick={() => go(1)}
              aria-label="Next photo"
              className="press absolute right-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20 md:right-8 md:h-12 md:w-12"
            >
              <span className="material-symbols-outlined">chevron_right</span>
            </button>
          </>
        )}
      </div>

      <p key={`cap-${index}`} className="mx-auto max-w-2xl animate-fade-in px-6 pt-4 text-center text-[14px] leading-relaxed text-white/75">
        {item.caption}
      </p>

      <div className="flex justify-center gap-2 overflow-x-auto px-4 py-4 hide-scrollbar" style={{ paddingBottom: 'calc(1rem + env(safe-area-inset-bottom))' }}>
        {items.map((g, i) => (
          <button
            key={g.src + i}
            onClick={() => onIndex(i)}
            aria-label={`Show photo ${i + 1}`}
            aria-current={i === index}
            className={`h-14 w-20 shrink-0 overflow-hidden rounded-lg transition-all duration-300 ${
              i === index ? 'opacity-100 ring-2 ring-white ring-offset-2 ring-offset-ink' : 'opacity-45 hover:opacity-80'
            }`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={g.src} alt="" className="h-full w-full object-cover" />
          </button>
        ))}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

export function AttractionDetail({ id = 'kakum-national-park' }: AttractionDetailProps) {
  return <AttractionDetailFromApi id={id} />;
}

function CuratedAttractionDetail({ id = 'kakum-national-park' }: AttractionDetailProps) {
  const router = useRouter();
  const [isFavorite, setIsFavorite] = useState(false);

  // Normalize id or fallback to kakum if not found
  const normalizedId = ATTRACTIONS_DETAIL_DATA[id] ? id : 'kakum-national-park';
  const data = ATTRACTIONS_DETAIL_DATA[normalizedId];
  const unitPrice = parsePrice(data.price);
  const isFree = unitPrice === 0;

  // Booking
  const [date, setDate] = useState('');
  const [guests, setGuests] = useState(2);
  const [today, setToday] = useState('');
  const [dateError, setDateError] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const dateInputRef = useRef<HTMLInputElement>(null);
  const booking: BookingState = { date, setDate, guests, setGuests, today, dateError };
  const subtotal = unitPrice * guests;
  const total = isFree ? 0 : subtotal + Math.round(subtotal * 0.05);

  // Gallery
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [slide, setSlide] = useState(0);
  const carouselRef = useRef<HTMLDivElement>(null);

  const [activeSection, setActiveSection] = useState(SECTIONS[0].id);
  const [toast, setToast] = useState<{ id: number; text: string } | null>(null);

  const offline = useOfflineDownload({
    id: data.id,
    description: data.paragraphs.join('\n\n'),
    foodGuide: data.proTips.eat,
    languageTips: data.etiquette.items.join('\n'),
    images: [data.desktopHeroImage],
    sizeMB: OFFLINE_SIZE_MB,
  });

  const gallery = useMemo<GalleryItem[]>(() => {
    const items: GalleryItem[] = [{ src: data.desktopHeroImage, alt: data.name, caption: `${data.name} — ${data.region}` }];
    if (data.mobileHeroImage !== data.desktopHeroImage) {
      items.push({ src: data.mobileHeroImage, alt: `${data.name}, another view`, caption: data.descriptionTitle });
    }
    items.push({ src: FOOD_IMAGE, alt: `Local dishes near ${data.name}`, caption: `Eat nearby — ${data.proTips.eat}` });
    items.push({ src: data.mapImage, alt: `Map of the area around ${data.name}`, caption: `${data.locationText} · ${data.estimatedTravel}` });
    return items;
  }, [data]);

  const recommendations = useMemo(
    () => Object.values(ATTRACTIONS_DETAIL_DATA).filter((item) => item.id !== normalizedId).slice(0, 3),
    [normalizedId],
  );

  useEffect(() => {
    setToday(toISODate(new Date()));
  }, []);

  // Share the saved list with the catalog hearts.
  useEffect(() => {
    try {
      const saved = JSON.parse(window.localStorage.getItem(SAVED_KEY) || '{}') as Record<string, boolean>;
      setIsFavorite(!!saved[data.id]);
    } catch {
      /* ignore */
    }
  }, [data.id]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Lock page scroll behind overlays.
  useEffect(() => {
    if (!sheetOpen && lightboxIndex === null) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [sheetOpen, lightboxIndex]);

  useEffect(() => {
    if (!sheetOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSheetOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [sheetOpen]);

  // Section nav: highlight whichever section sits in the reading band.
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const els = SECTIONS.map((s) => document.getElementById(s.id)).filter((el): el is HTMLElement => !!el);
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActiveSection(entry.target.id);
        });
      },
      { rootMargin: '-30% 0px -60% 0px' },
    );
    els.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const toggleFavorite = () => {
    const next = !isFavorite;
    setIsFavorite(next);
    try {
      const saved = JSON.parse(window.localStorage.getItem(SAVED_KEY) || '{}') as Record<string, boolean>;
      saved[data.id] = next;
      window.localStorage.setItem(SAVED_KEY, JSON.stringify(saved));
    } catch {
      /* ignore */
    }
    setToast({ id: Date.now(), text: next ? 'Saved to your trip list' : 'Removed from your trip list' });
  };

  const handleShare = () => {
    if (typeof window === 'undefined') return;
    if (navigator.share) {
      navigator
        .share({
          title: `${data.name} — GhanaXplore`,
          url: window.location.href,
        })
        .catch(() => {});
    } else {
      navigator.clipboard?.writeText(window.location.href);
      setToast({ id: Date.now(), text: 'Link copied to clipboard' });
    }
  };

  const handleBookNow = () => {
    if (!date) {
      setDateError(true);
      if (window.matchMedia('(min-width: 1024px)').matches) {
        dateInputRef.current?.focus();
      } else {
        setSheetOpen(true);
      }
      return;
    }
    setSheetOpen(false);
    alert(
      `Booking initiated for ${data.name} on ${formatDate(date)} for ${guests} ${guests === 1 ? 'guest' : 'guests'}! We are redirecting you to our secure payment gateway.`,
    );
  };

  const onCarouselScroll = () => {
    const el = carouselRef.current;
    if (!el) return;
    setSlide(Math.round(el.scrollLeft / el.clientWidth));
  };

  const scrollToSection = (e: React.MouseEvent<HTMLAnchorElement>, sectionId: string) => {
    e.preventDefault();
    document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setActiveSection(sectionId);
  };

  const directionsHref = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${data.name}, ${data.locationText}`)}`;
  const container = 'mx-auto max-w-7xl px-container-padding-mobile md:px-10 lg:px-container-padding-desktop';
  const restTiles = gallery.slice(1, 4);
  const features = [
    { show: true, icon: 'download_for_offline', label: 'Offline guide' },
    { show: data.momoSupported, icon: 'account_balance_wallet', label: 'MoMo accepted' },
    { show: data.lowSignal, icon: 'signal_cellular_off', label: 'Low signal area' },
    { show: data.familyFriendly, icon: 'family_restroom', label: 'Family friendly' },
  ].filter((f) => f.show);

  const saveIcon = (
    <span
      key={isFavorite ? 'on' : 'off'}
      className={`material-symbols-outlined text-[20px] ${isFavorite ? 'animate-scale-in text-clay' : ''}`}
      style={isFavorite ? { fontVariationSettings: "'FILL' 1" } : undefined}
    >
      favorite
    </span>
  );

  return (
    <div className="w-full bg-background text-on-surface">
      {/* ============================================================ */}
      {/* Mobile gallery — swipeable, full-bleed                        */}
      {/* ============================================================ */}
      <section className="relative md:hidden" aria-label="Photos">
        <div
          ref={carouselRef}
          onScroll={onCarouselScroll}
          className="flex h-[58vh] min-h-[360px] snap-x snap-mandatory overflow-x-auto hide-scrollbar"
        >
          {gallery.map((g, i) => (
            <button
              key={g.src + i}
              type="button"
              onClick={() => setLightboxIndex(i)}
              aria-label={`Open photo ${i + 1} of ${gallery.length}`}
              className="relative h-full w-full shrink-0 snap-center"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={g.src} alt={g.alt} loading={i === 0 ? 'eager' : 'lazy'} className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
        <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-ink/45 to-transparent" />

        <div className="absolute inset-x-0 top-0 flex items-center justify-between px-4 pt-4" style={{ paddingTop: 'calc(1rem + env(safe-area-inset-top))' }}>
          <button
            onClick={() => router.push('/attractions')}
            aria-label="Back to attractions"
            className="press flex h-10 w-10 items-center justify-center rounded-full bg-white/95 text-on-surface shadow-soft"
          >
            <span className="material-symbols-outlined text-[20px]">arrow_back</span>
          </button>
          <div className="flex gap-2">
            <button
              onClick={handleShare}
              aria-label="Share"
              className="press flex h-10 w-10 items-center justify-center rounded-full bg-white/95 text-on-surface shadow-soft"
            >
              <span className="material-symbols-outlined text-[20px]">ios_share</span>
            </button>
            <button
              onClick={toggleFavorite}
              aria-pressed={isFavorite}
              aria-label={isFavorite ? 'Remove from saved' : 'Save'}
              className="press flex h-10 w-10 items-center justify-center rounded-full bg-white/95 text-on-surface shadow-soft"
            >
              {saveIcon}
            </button>
          </div>
        </div>

        <span className="tabular absolute bottom-10 right-4 rounded-full bg-ink/70 px-2.5 py-1 text-[12px] font-medium text-white">
          {slide + 1} / {gallery.length}
        </span>
      </section>

      {/* ============================================================ */}
      {/* Title + desktop mosaic                                        */}
      {/* ============================================================ */}
      <div className={container}>
        <header className="relative -mt-6 rounded-t-3xl bg-background pt-6 md:mt-0 md:rounded-none md:pt-8">
          <nav aria-label="Breadcrumb" className="hidden animate-fade-in text-[13px] text-on-surface-variant md:block">
            <ol className="flex items-center gap-1.5">
              <li>
                <Link href="/attractions" className="link-underline hover:text-on-surface">
                  Explore
                </Link>
              </li>
              <li aria-hidden="true" className="text-outline-variant">
                /
              </li>
              <li>{data.region}</li>
              <li aria-hidden="true" className="text-outline-variant">
                /
              </li>
              <li aria-current="page" className="text-on-surface">
                {data.name}
              </li>
            </ol>
          </nav>

          <div className="flex flex-col gap-5 md:mt-6 md:flex-row md:items-end md:justify-between">
            <div className="min-w-0">
              <p className="eyebrow animate-fade-up text-primary">{data.categories.join(' · ')}</p>
              <h1
                className="mt-3 animate-fade-up font-display text-[36px] font-normal leading-[1.05] tracking-tight md:text-[56px]"
                style={{ animationDelay: '70ms' }}
              >
                {data.name}
              </h1>
              <div
                className="mt-3 flex animate-fade-up flex-wrap items-center gap-x-3 gap-y-1 text-[14px] text-on-surface-variant"
                style={{ animationDelay: '140ms' }}
              >
                <span className="inline-flex items-center gap-1 font-medium text-on-surface">
                  <span className="material-symbols-outlined text-[17px] text-secondary-fixed-dim" style={{ fontVariationSettings: "'FILL' 1" }}>
                    star
                  </span>
                  <span className="tabular">{data.rating.toFixed(1)}</span>
                </span>
                <a href="#reviews" onClick={(e) => scrollToSection(e, 'reviews')} className="link-underline">
                  {data.reviewsCount}
                </a>
                <span aria-hidden="true" className="text-outline-variant">
                  ·
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="material-symbols-outlined text-[17px]">location_on</span>
                  {data.region}
                </span>
                <span aria-hidden="true" className="text-outline-variant">
                  ·
                </span>
                <span className="inline-flex items-center gap-1.5 text-primary">
                  <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                  <span className="tabular">{data.readinessPct}%</span> ready
                </span>
              </div>
            </div>

            <div className="hidden shrink-0 animate-fade-in gap-2 md:flex" style={{ animationDelay: '200ms' }}>
              <button
                onClick={handleShare}
                className="press inline-flex items-center gap-2 rounded-full border border-outline-variant bg-surface-container-lowest px-4 py-2.5 text-[14px] font-medium transition-colors hover:border-on-surface/30"
              >
                <span className="material-symbols-outlined text-[20px]">ios_share</span>
                Share
              </button>
              <button
                onClick={toggleFavorite}
                aria-pressed={isFavorite}
                className="press inline-flex items-center gap-2 rounded-full border border-outline-variant bg-surface-container-lowest px-4 py-2.5 text-[14px] font-medium transition-colors hover:border-on-surface/30"
              >
                {saveIcon}
                {isFavorite ? 'Saved' : 'Save'}
              </button>
            </div>
          </div>
        </header>

        <div
          className="relative mt-8 hidden h-[440px] animate-fade-in grid-cols-4 grid-rows-2 gap-2 overflow-hidden rounded-3xl md:grid lg:h-[500px]"
          style={{ animationDelay: '180ms', animationDuration: '0.9s' }}
        >
          <button
            type="button"
            onClick={() => setLightboxIndex(0)}
            aria-label="Open photo 1"
            className="img-zoom group relative col-span-2 row-span-2 bg-surface-container"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={gallery[0].src} alt={gallery[0].alt} className="h-full w-full object-cover" />
            <span className="absolute inset-0 bg-ink/0 transition-colors duration-500 group-hover:bg-ink/10" />
          </button>
          {restTiles.map((g, i) => (
            <button
              key={g.src + i}
              type="button"
              onClick={() => setLightboxIndex(i + 1)}
              aria-label={`Open photo ${i + 2}`}
              className={`img-zoom group relative bg-surface-container ${restTiles.length === 3 ? (i === 0 ? 'col-span-2' : '') : 'col-span-2'}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={g.src} alt={g.alt} className="h-full w-full object-cover" />
              <span className="absolute inset-0 bg-ink/0 transition-colors duration-500 group-hover:bg-ink/10" />
            </button>
          ))}
          <button
            type="button"
            onClick={() => setLightboxIndex(0)}
            className="press absolute bottom-4 right-4 inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-[14px] font-medium text-on-surface shadow-card transition-colors hover:bg-surface-container-low"
          >
            <span className="material-symbols-outlined text-[18px]">grid_view</span>
            Show all {gallery.length} photos
          </button>
        </div>
      </div>

      {/* ============================================================ */}
      {/* Sticky section nav + content                                  */}
      {/* ============================================================ */}
      <div className="mt-6 md:mt-10">
        <nav
          aria-label="On this page"
          className="sticky top-0 z-30 border-y border-outline-variant/70 bg-surface/95 backdrop-blur-md md:top-[64px]"
        >
          <div className={`${container} flex items-center justify-between gap-6`}>
            <ul className="-mx-container-padding-mobile flex gap-6 overflow-x-auto px-container-padding-mobile hide-scrollbar md:mx-0 md:gap-8 md:px-0">
              {SECTIONS.map((s) => {
                const active = activeSection === s.id;
                return (
                  <li key={s.id} className="shrink-0">
                    <a
                      href={`#${s.id}`}
                      onClick={(e) => scrollToSection(e, s.id)}
                      aria-current={active ? 'true' : undefined}
                      className={`relative block py-4 text-[14px] font-medium transition-colors duration-300 ${
                        active ? 'text-on-surface' : 'text-on-surface-variant hover:text-on-surface'
                      }`}
                    >
                      {s.label}
                      <span
                        className={`absolute inset-x-0 -bottom-px h-[2px] origin-left rounded-full bg-primary transition-transform duration-500 ease-out-expo ${
                          active ? 'scale-x-100' : 'scale-x-0'
                        }`}
                      />
                    </a>
                  </li>
                );
              })}
            </ul>
            <p className="tabular hidden shrink-0 text-[14px] text-on-surface-variant lg:block">
              {isFree ? (
                <span className="font-semibold text-on-surface">Free entry</span>
              ) : (
                <>
                  <span className="font-semibold text-on-surface">₵{unitPrice}</span> {data.priceUnit}
                </>
              )}
            </p>
          </div>
        </nav>

        <div className={`${container} grid gap-x-16 lg:grid-cols-[minmax(0,1fr)_380px]`}>
          <div className="min-w-0">
            {/* Overview ------------------------------------------------ */}
            <Reveal as="section" id="overview" className="scroll-mt-20 border-b border-outline-variant/60 py-10 md:scroll-mt-36 md:py-14">
              <p className="eyebrow text-primary">Overview</p>
              <h2 className="mt-4 font-display text-[28px] font-normal leading-tight tracking-tight md:text-[36px]">{data.descriptionTitle}</h2>
              <div className="mt-6 space-y-5 text-[16px] leading-[1.75] text-on-surface-variant md:text-[17px]">
                {data.paragraphs.map((para, idx) => (
                  <p
                    key={idx}
                    className={
                      idx === 0
                        ? 'first-letter:float-left first-letter:mr-2.5 first-letter:mt-1.5 first-letter:font-display first-letter:text-[60px] first-letter:leading-[0.8] first-letter:text-primary'
                        : ''
                    }
                  >
                    {para}
                  </p>
                ))}
              </div>

              <dl className="mt-10 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-outline-variant/70 bg-outline-variant/70 sm:grid-cols-4">
                {[
                  { label: 'Entry', value: isFree ? 'Free' : `₵${unitPrice}`, sub: isFree ? 'no ticket needed' : data.priceUnit.replace('/', 'per') },
                  { label: 'Readiness', value: `${data.readinessPct}%`, sub: data.readinessText },
                  { label: 'From Accra', value: data.estimatedTravel.replace(' from Accra', ''), sub: 'by road' },
                  { label: 'Rating', value: data.rating.toFixed(1), sub: data.reviewsCount.toLowerCase() },
                ].map((f) => (
                  <div key={f.label} className="bg-surface-container-lowest px-4 py-4">
                    <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-on-surface-variant">{f.label}</dt>
                    <dd className="mt-1.5">
                      <span className="tabular block font-display text-[24px] leading-none tracking-tight text-on-surface">{f.value}</span>
                      <span className="mt-1 block text-[12px] text-on-surface-variant">{f.sub}</span>
                    </dd>
                  </div>
                ))}
              </dl>

              <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-3 text-[14px] text-on-surface">
                {features.map((f) => (
                  <li key={f.label} className="inline-flex items-center gap-2">
                    <span className="material-symbols-outlined text-[20px] text-primary">{f.icon}</span>
                    {f.label}
                  </li>
                ))}
              </ul>
            </Reveal>

            {/* Highlights ---------------------------------------------- */}
            <Reveal as="section" id="highlights" className="scroll-mt-20 border-b border-outline-variant/60 py-10 md:scroll-mt-36 md:py-14">
              <p className="eyebrow text-primary">Highlights</p>
              <h2 className="mt-4 font-display text-[28px] font-normal leading-tight tracking-tight md:text-[36px]">What you&apos;ll remember</h2>
              <ol className="mt-8">
                {data.highlights.map((h, i) => (
                  <li key={i} className="grid grid-cols-[3.25rem_1fr] gap-4 border-t border-outline-variant/60 py-5 first:border-t-0 first:pt-0">
                    <span className="tabular font-display text-[30px] leading-none text-sunset">{String(i + 1).padStart(2, '0')}</span>
                    <p className="pt-1 text-[16px] leading-relaxed text-on-surface md:text-[17px]">{h}</p>
                  </li>
                ))}
              </ol>
            </Reveal>

            {/* What to know -------------------------------------------- */}
            <Reveal as="section" id="know" className="scroll-mt-20 border-b border-outline-variant/60 py-10 md:scroll-mt-36 md:py-14">
              <p className="eyebrow text-ocean">What to know</p>
              <h2 className="mt-4 font-display text-[28px] font-normal leading-tight tracking-tight md:text-[36px]">Before you go</h2>

              <div className="mt-8 grid gap-8 md:grid-cols-2 md:gap-10">
                <div>
                  <h3 className="text-[15px] font-semibold">From our local guides</h3>
                  <dl className="mt-5 space-y-5">
                    {[
                      { icon: 'restaurant', term: 'Eat', text: data.proTips.eat, iconCls: 'text-sunset' },
                      { icon: 'checkroom', term: 'Wear', text: data.proTips.wear, iconCls: 'text-brown' },
                      ...(data.lowSignal
                        ? [{ icon: 'signal_cellular_off', term: 'Signal', text: 'Coverage drops out on site. Save the offline guide while you still have data.', iconCls: 'text-ocean' }]
                        : []),
                      ...(data.momoSupported
                        ? [{ icon: 'account_balance_wallet', term: 'Pay', text: 'Mobile money is accepted at the gate — carry a little cash for vendors.', iconCls: 'text-gold-deep' }]
                        : []),
                    ].map((tip) => (
                      <div key={tip.term} className="grid grid-cols-[2rem_1fr] gap-3">
                        <span className={`material-symbols-outlined text-[22px] ${tip.iconCls}`}>{tip.icon}</span>
                        <div>
                          <dt className="text-[14px] font-semibold text-ink">{tip.term}</dt>
                          <dd className="mt-0.5 text-[15px] leading-relaxed text-on-surface-variant">{tip.text}</dd>
                        </div>
                      </div>
                    ))}
                  </dl>
                  <p className="mt-6 inline-flex items-center gap-1.5 text-[12px] text-on-surface-variant">
                    <span className="material-symbols-outlined text-[16px] text-primary" style={{ fontVariationSettings: "'FILL' 1" }}>
                      verified
                    </span>
                    Verified by Ghana Tourism Authority
                  </p>
                </div>

                <figure className="grain rounded-2xl border border-brown/15 bg-sand p-6 md:p-7">
                  <p className="eyebrow text-brown">Etiquette</p>
                  <blockquote className="mt-4 font-display text-[24px] italic leading-snug tracking-tight text-ink">
                    “{data.etiquette.quote}”
                  </blockquote>
                  <ul className="mt-6 space-y-3 border-t border-brown/15 pt-5 text-[14px] leading-relaxed text-on-surface">
                    {[
                      ...data.etiquette.items,
                      'Greet guides and elders before asking questions — a simple “Good morning” goes a long way.',
                    ].map((item, idx) => (
                      <li key={idx} className="flex gap-3">
                        <span className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-sunset" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </figure>
              </div>

              <OfflineGuideCard
                className="mt-8 lg:hidden"
                status={offline.status}
                progress={offline.progress}
                onDownload={offline.start}
                sizeMB={OFFLINE_SIZE_MB}
                lowSignal={data.lowSignal}
              />
            </Reveal>

            {/* Location ------------------------------------------------ */}
            <Reveal as="section" id="location" className="scroll-mt-20 border-b border-outline-variant/60 py-10 md:scroll-mt-36 md:py-14">
              <p className="eyebrow text-primary">Location</p>
              <h2 className="mt-4 font-display text-[28px] font-normal leading-tight tracking-tight md:text-[36px]">Getting there</h2>

              <div className="img-zoom relative mt-8 aspect-[16/11] overflow-hidden rounded-3xl border border-outline-variant/70 bg-surface-container sm:aspect-[16/9]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={data.mapImage} alt={`Map of the area around ${data.name}`} loading="lazy" className="h-full w-full object-cover" />
                <span className="absolute left-1/2 top-1/2 flex h-5 w-5 -translate-x-1/2 -translate-y-1/2 items-center justify-center">
                  <span className="h-4 w-4 animate-pulse-ring rounded-full border-[3px] border-white bg-clay shadow-soft" />
                </span>
                <div className="absolute bottom-3 left-3 rounded-2xl bg-white px-4 py-3 shadow-card md:bottom-4 md:left-4">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-on-surface-variant">Estimated travel</p>
                  <p className="mt-0.5 text-[15px] font-semibold text-on-surface">{data.estimatedTravel}</p>
                </div>
              </div>

              <div className="mt-6 flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
                <address className="space-y-2 text-[15px] not-italic text-on-surface">
                  <p className="flex items-start gap-2.5">
                    <span className="material-symbols-outlined text-[20px] text-primary">location_on</span>
                    {data.locationText}
                  </p>
                  <p className="flex items-center gap-2.5">
                    <span className="material-symbols-outlined text-[20px] text-primary">call</span>
                    <a href={`tel:${data.phone.replace(/\s/g, '')}`} className="link-underline tabular">
                      {data.phone}
                    </a>
                  </p>
                </address>
                <div className="flex shrink-0 gap-2">
                  <a
                    href={directionsHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="press group inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-[14px] font-medium text-white transition-colors hover:bg-primary"
                  >
                    <span className="material-symbols-outlined text-[18px]">directions</span>
                    Directions
                  </a>
                  <button
                    onClick={handleShare}
                    className="press inline-flex items-center gap-2 rounded-full border border-outline-variant bg-surface-container-lowest px-4 py-2.5 text-[14px] font-medium transition-colors hover:border-on-surface/30"
                  >
                    <span className="material-symbols-outlined text-[18px]">share</span>
                    Share
                  </button>
                </div>
              </div>
            </Reveal>

            {/* Reviews ------------------------------------------------- */}
            <Reveal as="section" id="reviews" className="scroll-mt-20 py-10 md:scroll-mt-36 md:py-14">
              <p className="eyebrow text-primary">Reviews</p>
              <h2 className="mt-4 font-display text-[28px] font-normal leading-tight tracking-tight md:text-[36px]">Traveller voices</h2>

              <div className="mt-8 grid gap-8 md:grid-cols-[180px_minmax(0,1fr)]">
                <div className="flex items-end gap-4 md:block">
                  <p className="tabular font-display text-[64px] leading-none tracking-tight">{data.rating.toFixed(1)}</p>
                  <div className="pb-1 md:mt-3 md:pb-0">
                    <Stars rating={data.rating} />
                    <p className="mt-1 text-[13px] text-on-surface-variant">{data.reviewsCount}</p>
                  </div>
                </div>

                <ul className="grid gap-4 sm:grid-cols-2">
                  {data.reviews.map((rev, idx) => (
                    <li key={idx}>
                      <figure className="flex h-full flex-col rounded-2xl border border-outline-variant/70 bg-surface-container-lowest p-5">
                        <Stars rating={rev.rating} className="text-[15px]" />
                        <blockquote className="mt-3 flex-1 text-[15px] leading-relaxed text-on-surface">“{rev.text}”</blockquote>
                        <figcaption className="mt-5 flex items-center gap-3 border-t border-outline-variant/60 pt-4">
                          <span
                            className={`flex h-9 w-9 items-center justify-center rounded-full ${rev.avatarBg} text-[12px] font-semibold text-on-surface`}
                          >
                            {rev.avatarInitials}
                          </span>
                          <span>
                            <span className="block text-[14px] font-semibold">{rev.author}</span>
                            <span className="block text-[12px] text-on-surface-variant">{rev.role}</span>
                          </span>
                        </figcaption>
                      </figure>
                    </li>
                  ))}
                </ul>
              </div>

              <button className="press group mt-8 inline-flex items-center gap-2 rounded-full border border-outline-variant bg-surface-container-lowest px-5 py-2.5 text-[14px] font-medium transition-colors hover:border-on-surface/30 md:ml-[212px]">
                Read all {data.reviewsCount.toLowerCase()}
                <span className="material-symbols-outlined text-[18px] transition-transform duration-300 group-hover:translate-x-0.5">arrow_forward</span>
              </button>
            </Reveal>
          </div>

          {/* Sticky booking card (desktop) ------------------------------ */}
          <aside className="hidden pt-10 lg:block md:pt-14" aria-label="Booking">
            <div className="sticky top-[148px] space-y-4 pb-10">
              <div className="animate-fade-up overflow-hidden rounded-3xl border border-outline-variant/75 bg-surface-container-lowest shadow-card" style={{ animationDelay: '240ms' }}>
                <div className="kente-rule h-[3px]" aria-hidden="true" />
                <div className="p-6">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    {isFree ? (
                      <p className="font-display text-[30px] leading-none tracking-tight">Free entry</p>
                    ) : (
                      <p>
                        <span className="tabular font-display text-[32px] leading-none tracking-tight">₵{unitPrice}</span>{' '}
                        <span className="text-[14px] text-on-surface-variant">{data.priceUnit}</span>
                      </p>
                    )}
                    <p className="mt-2 inline-flex items-center gap-1 text-[13px] text-on-surface-variant">
                      <span className="material-symbols-outlined text-[15px] text-sunset" style={{ fontVariationSettings: "'FILL' 1" }}>
                        star
                      </span>
                      <span className="tabular font-medium text-on-surface">{data.rating.toFixed(1)}</span> · {data.reviewsCount}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-[12px] font-semibold text-primary">
                    <span className="material-symbols-outlined text-[15px] text-sunset">bolt</span>
                    Instant
                  </span>
                </div>

                <div className="mt-6">
                  <BookingFields booking={booking} dateInputRef={dateInputRef} idPrefix="desk" />
                </div>

                <button
                  onClick={handleBookNow}
                  className="press group mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary py-3.5 text-[15px] font-medium text-on-primary shadow-soft transition-all hover:bg-primary-container hover:shadow-lift"
                >
                  {isFree ? 'Register your visit' : date ? 'Reserve' : 'Check availability'}
                  <span className="material-symbols-outlined text-[18px] text-gold transition-transform duration-300 group-hover:translate-x-0.5">
                    arrow_forward
                  </span>
                </button>
                <p className="mt-3 text-center text-[12px] text-on-surface-variant">
                  You won&apos;t be charged yet{data.momoSupported ? ' · MoMo or card' : ''}
                </p>

                <div className="mt-5 border-t border-outline-variant/70 pt-5">
                  <PriceBreakdown unitPrice={unitPrice} guests={guests} priceUnit={data.priceUnit} />
                </div>

                <button
                  onClick={toggleFavorite}
                  aria-pressed={isFavorite}
                  className="press mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full border border-outline-variant bg-surface-container-lowest py-3 text-[14px] font-medium transition-colors hover:border-sunset/50"
                >
                  {saveIcon}
                  {isFavorite ? 'Saved to your trip list' : 'Save to trip list'}
                </button>

                <div className="mt-5 flex items-center gap-3 text-[13px] text-on-surface-variant">
                  <div className="flex -space-x-2">
                    {TRAVELLER_AVATARS.map((src) => (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img key={src} src={src} alt="" className="h-7 w-7 rounded-full border-2 border-white object-cover" />
                    ))}
                    <span className="tabular flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-surface-container text-[10px] font-semibold text-on-surface">
                      +8
                    </span>
                  </div>
                  Travellers on tours here right now
                </div>
                </div>
              </div>

              <OfflineGuideCard
                status={offline.status}
                progress={offline.progress}
                onDownload={offline.start}
                sizeMB={OFFLINE_SIZE_MB}
                lowSignal={data.lowSignal}
              />
            </div>
          </aside>
        </div>
      </div>

      {/* ============================================================ */}
      {/* Continue your journey                                         */}
      {/* ============================================================ */}
      <section className="border-t border-outline-variant/60 bg-surface-container-low py-14 md:py-20">
        <Reveal className={container}>
          <div className="flex items-end justify-between gap-6">
            <div>
              <p className="eyebrow text-primary">Continue your journey</p>
              <h2 className="mt-4 font-display text-[28px] font-normal leading-tight tracking-tight md:text-[36px]">Pair it with</h2>
            </div>
            <span className="hidden text-[12px] text-on-surface-variant sm:block">Powered by ReloM8</span>
          </div>

          <ul className="-mx-container-padding-mobile mt-8 flex snap-x snap-mandatory gap-5 overflow-x-auto px-container-padding-mobile pb-2 hide-scrollbar md:mx-0 md:grid md:grid-cols-3 md:gap-6 md:overflow-visible md:px-0">
            {recommendations.map((rec) => {
              const recPrice = parsePrice(rec.price);
              return (
                <li key={rec.id} className="w-[78%] shrink-0 snap-start sm:w-[45%] md:w-auto">
                  <Link href={`/attractions/${rec.id}`} className="group block">
                    <div className="img-zoom relative aspect-[4/3] overflow-hidden rounded-2xl bg-surface-container">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={rec.desktopHeroImage} alt={rec.name} loading="lazy" className="h-full w-full object-cover" />
                      <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-[12px] font-medium text-on-surface">
                        {rec.estimatedTravel.split(' from ')[0]} from Accra
                      </span>
                    </div>
                    <div className="mt-4 flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="font-display text-[21px] leading-tight tracking-tight transition-colors duration-300 group-hover:text-primary">
                          {rec.name}
                        </h3>
                        <p className="mt-1 text-[13px] text-on-surface-variant">
                          {rec.region} · {rec.categories.join(', ')}
                        </p>
                      </div>
                      <p className="tabular shrink-0 pt-1 text-[14px] font-semibold">{recPrice === 0 ? 'Free' : `₵${recPrice}`}</p>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        </Reveal>
      </section>

      {/* ============================================================ */}
      {/* Mobile booking bar (replaces the floating bottom nav here)     */}
      {/* ============================================================ */}
      <div
        className="fixed inset-x-0 bottom-0 z-[60] animate-fade-up border-t border-outline-variant/70 bg-surface/95 shadow-[0_-12px_32px_-20px_rgba(18,32,25,0.35)] backdrop-blur-xl lg:hidden"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)', animationDelay: '400ms' }}
      >
        <div className={`${container} flex items-center justify-between gap-4 py-3`}>
          <button type="button" onClick={() => setSheetOpen(true)} className="min-w-0 text-left">
            <p className="text-on-surface">
              {isFree ? (
                <span className="text-[17px] font-semibold">Free entry</span>
              ) : date ? (
                <>
                  <span className="tabular text-[17px] font-semibold">₵{total}</span>{' '}
                  <span className="text-[13px] text-on-surface-variant">total</span>
                </>
              ) : (
                <>
                  <span className="tabular text-[17px] font-semibold">₵{unitPrice}</span>{' '}
                  <span className="text-[13px] text-on-surface-variant">{data.priceUnit}</span>
                </>
              )}
            </p>
            <p className="truncate text-[13px] text-on-surface-variant underline decoration-outline-variant decoration-dotted underline-offset-4">
              {date ? `${formatDate(date)} · ${guests} ${guests === 1 ? 'guest' : 'guests'}` : 'Choose a date'}
            </p>
          </button>
          <button
            onClick={date ? handleBookNow : () => setSheetOpen(true)}
            className="press shrink-0 rounded-full bg-primary px-6 py-3 text-[15px] font-medium text-on-primary transition-colors hover:bg-primary-container"
          >
            {date ? (isFree ? 'Register' : 'Reserve') : 'Check dates'}
          </button>
        </div>
      </div>

      {/* Mobile booking sheet */}
      <div className={`fixed inset-0 z-[70] lg:hidden ${sheetOpen ? 'pointer-events-auto' : 'pointer-events-none'}`} aria-hidden={!sheetOpen}>
        <div
          onClick={() => setSheetOpen(false)}
          className={`absolute inset-0 bg-ink/40 transition-opacity duration-500 ${sheetOpen ? 'opacity-100' : 'opacity-0'}`}
        />
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="sheet-title"
          className={`absolute inset-x-0 bottom-0 max-h-[90vh] overflow-y-auto rounded-t-3xl bg-surface shadow-lift transition-all duration-500 ease-out-expo ${
            sheetOpen ? 'visible translate-y-0' : 'invisible translate-y-full'
          }`}
        >
          <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-outline-variant" aria-hidden="true" />
          <div className="flex items-center justify-between px-6 pb-2 pt-4">
            <div>
              <h2 id="sheet-title" className="font-display text-[22px] tracking-tight">
                Plan your visit
              </h2>
              <p className="text-[13px] text-on-surface-variant">{data.name}</p>
            </div>
            <button
              onClick={() => setSheetOpen(false)}
              aria-label="Close"
              className="press flex h-9 w-9 items-center justify-center rounded-full transition-colors hover:bg-surface-container"
            >
              <span className="material-symbols-outlined">close</span>
            </button>
          </div>
          <div className="space-y-5 px-6 pb-6 pt-3" style={{ paddingBottom: 'calc(1.5rem + env(safe-area-inset-bottom))' }}>
            <BookingFields booking={booking} idPrefix="sheet" />
            <div className="border-t border-outline-variant/70 pt-5">
              <PriceBreakdown unitPrice={unitPrice} guests={guests} priceUnit={data.priceUnit} />
            </div>
            <button
              onClick={handleBookNow}
              className="press inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary py-3.5 text-[15px] font-medium text-on-primary transition-colors hover:bg-primary-container"
            >
              {isFree ? 'Register your visit' : 'Reserve'}
            </button>
            <p className="text-center text-[12px] text-on-surface-variant">
              You won&apos;t be charged yet{data.momoSupported ? ' · MoMo or card' : ''}
            </p>
          </div>
        </div>
      </div>

      {lightboxIndex !== null && (
        <Lightbox items={gallery} index={lightboxIndex} onIndex={setLightboxIndex} onClose={() => setLightboxIndex(null)} />
      )}

      {/* Toast */}
      <div className="pointer-events-none fixed inset-x-0 bottom-28 z-[65] flex justify-center px-4 lg:bottom-8" aria-live="polite">
        {toast && (
          <div key={toast.id} className="inline-flex animate-fade-up items-center gap-2.5 rounded-full bg-ink px-4 py-2.5 text-[14px] text-white shadow-lift">
            <span className="material-symbols-outlined text-[18px] text-secondary-container">check_circle</span>
            {toast.text}
          </div>
        )}
      </div>
    </div>
  );
}
