import { setRequestLocale } from 'next-intl/server';
import { HeaderNav } from '@/components/layout/HeaderNav';
import { MobileBottomNav } from '@/components/layout/MobileBottomNav';
import { Footer } from '@/components/layout/Footer';
import { HeroSection } from '@/components/home/HeroSection';
import { TrustStrip } from '@/components/home/TrustStrip';
import { TopRegions } from '@/components/home/TopRegions';
import { MustSeeAttractions } from '@/components/home/MustSeeAttractions';
import { WhyGhanaXplore } from '@/components/home/WhyGhanaXplore';
import { CommunityExperiences } from '@/components/home/CommunityExperiences';
import { Testimonials } from '@/components/home/Testimonials';
import { OperatorCTA } from '@/components/home/OperatorCTA';
import { OnboardingSplash } from '@/components/home/OnboardingSplash';

export default function HomePage({ params }: { params: { locale: string } }) {
  setRequestLocale(params.locale);

  return (
    <div className="bg-surface text-on-surface font-body min-h-screen">
      <OnboardingSplash />

      {/* Top Navbar */}
      <HeaderNav />

      {/* Main Content Sections */}
      <main>
        <HeroSection />
        <TrustStrip />
        <TopRegions />
        <MustSeeAttractions />
        <WhyGhanaXplore />
        <CommunityExperiences />
        <Testimonials />
        <OperatorCTA />
      </main>

      {/* Footer */}
      <Footer />

      {/* Mobile Bottom Navigation */}
      <MobileBottomNav />
    </div>
  );
}
