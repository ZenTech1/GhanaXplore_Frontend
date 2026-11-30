/** Demo figures for Ghana's sixteen regions, calendar year 2024. */
export interface AnalyticsRegion {
  name: string;
  hub: string;
  /** Visitor arrivals, thousands. */
  visitors: number;
  /** Growth versus 2023, percent. */
  growth: number;
  /** Tourism receipts, GHS millions. */
  revenue: number;
}

export const ANALYTICS_REGIONS: AnalyticsRegion[] = [
  { name: 'Greater Accra', hub: 'Jamestown · Labadi', visitors: 422.5, growth: 12.1, revenue: 1542 },
  { name: 'Ashanti', hub: 'Kumasi · Kejetia', visitors: 196.4, growth: 18.5, revenue: 662 },
  { name: 'Central', hub: 'Cape Coast · Kakum', visitors: 168.9, growth: 15.2, revenue: 571 },
  { name: 'Western', hub: 'Busua · Nzulezo', visitors: 82.6, growth: 4.3, revenue: 296 },
  { name: 'Eastern', hub: 'Boti Falls · Aburi', visitors: 74.2, growth: 9.1, revenue: 221 },
  { name: 'Volta', hub: 'Wli Falls · Ada Foah', visitors: 71.8, growth: 9.8, revenue: 238 },
  { name: 'Northern', hub: 'Tamale', visitors: 52.4, growth: 11.4, revenue: 152 },
  { name: 'Savannah', hub: 'Mole · Larabanga', visitors: 46.1, growth: 21.7, revenue: 171 },
  { name: 'Upper East', hub: 'Paga · Tongo Hills', visitors: 28.7, growth: 7.2, revenue: 74 },
  { name: 'Bono', hub: 'Sunyani', visitors: 24.3, growth: 6.0, revenue: 66 },
  { name: 'Oti', hub: 'Dambai', visitors: 18.9, growth: 24.3, revenue: 48 },
  { name: 'Upper West', hub: 'Wechiau Hippo Sanctuary', visitors: 17.6, growth: 5.1, revenue: 45 },
  { name: 'Western North', hub: 'Sefwi Wiawso', visitors: 14.2, growth: 3.2, revenue: 39 },
  { name: 'Bono East', hub: 'Kintampo Falls', visitors: 13.8, growth: 8.4, revenue: 35 },
  { name: 'Ahafo', hub: 'Goaso', visitors: 9.6, growth: 2.6, revenue: 24 },
  { name: 'North East', hub: 'Nalerigu', visitors: 6.5, growth: -1.8, revenue: 16 },
];

export const ANALYTICS_TOTAL_RECEIPTS = 4200; // GHS millions
export const ANALYTICS_TOTAL_VISITORS = 1248.5; // thousands
