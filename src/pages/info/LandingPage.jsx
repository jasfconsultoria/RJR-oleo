import React from 'react';
import LandingHeader from '@/components/landing/LandingHeader';
import LandingHero from '@/components/landing/LandingHero';
import LandingFooter from '@/components/landing/LandingFooter';

const LandingPage = () => (
  <div className="landing-page">
    <LandingHeader />
    <main className="landing-main-shell">
      <LandingHero />
    </main>
    <LandingFooter />
  </div>
);

export default LandingPage;
