import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import type { SiteConfigPayload } from '../types/cms';
import { apiFetch } from '../lib/api';

const FALLBACK_CONFIG: SiteConfigPayload = {
  heroHeading: 'Explore the Unexpected',
  heroSubheading:
    'Discover vast boreal wilderness, vibrant prairie cities, living Indigenous cultures, and four-season adventures across Saskatchewan.',
  heroLocationTag: 'Saskatchewan — Land of Living Skies',
  heroImageUrl: '/official-media/homepage-banner-winter2.jpg',
  heroImageAlt: 'Winter landscape in Saskatchewan under bright northern skies',
  splitBannerEyebrow: 'Winter Campaign',
  splitBannerHeading: 'Explore the Sask Winter 101',
  splitBannerBody:
    'From aurora-lit backcountry lodges and groomed Nordic trails to urban culinary weekends and Indigenous winter storytelling, plan an unforgettable cold-weather escape.',
  splitBannerCtaLabel: 'Explore Winter 101',
  splitBannerCtaHref: '/campaigns/explore-sask-winter-101',
  splitBannerImageUrl: '/official-media/pemiska-winter-2027.png',
  splitBannerImageAlt: 'Winter adventure experience in Saskatchewan',
  zonesHeading: 'Explore Saskatchewan Travel Zones',
  zonesSubheading:
    'Four distinct landscapes stretching from northern shield lakes and boreal forest to rolling parkland, vibrant urban centres, and dramatic southern badlands.',
  ctaBannerHeading: 'Plan Your Saskatchewan Adventure',
  ctaBannerImageUrl: '/official-media/ss00281-large.jpg',
  ctaBannerImageAlt: 'Saskatchewan prairie sky at golden hour',
  exploreSaskTitle: '#ExploreSask',
  exploreSaskSubtitle:
    'Real moments shared across Saskatchewan’s lakes, grasslands, trails, and communities.',
  crowdRiffEmbedId: '',
  newsletterHeading: 'Subscribe Now!',
  newsletterButtonLabel: 'Sign Up for Newsletters',
  treatyAcknowledgement:
    'Tourism Saskatchewan respectfully acknowledges that Saskatchewan is situated on Treaties 2, 4, 5, 6, 8, and 10 territories, and is the homeland of the Métis.',
  footerHelpfulLinks: [
    { label: 'Visitor Information', href: '/trip-planning/visitor-info/know-before-you-go' },
    { label: 'Travel Offers', href: '/trip-planning/travel-offers' },
    { label: 'Upcoming Events', href: '/trip-planning/experience-providers/events' },
    { label: 'Operator Intake Portal', href: '/operator-submission' },
    { label: 'Contact Us', href: '/contact-us' },
  ],
};

interface SiteConfigContextValue {
  config: SiteConfigPayload;
  reloadConfig: () => Promise<void>;
}

const SiteConfigContext = createContext<SiteConfigContextValue>({
  config: FALLBACK_CONFIG,
  reloadConfig: async () => {},
});

export function SiteConfigProvider({ children }: { children: ReactNode }) {
  const [config, setConfig] = useState<SiteConfigPayload>(FALLBACK_CONFIG);

  const reloadConfig = useCallback(async () => {
    try {
      const data = await apiFetch<{ config: SiteConfigPayload }>('/api/public/site-config');
      if (data?.config) setConfig(data.config);
    } catch {
      // retain fallback
    }
  }, []);

  useEffect(() => {
    void reloadConfig();
  }, [reloadConfig]);

  return (
    <SiteConfigContext.Provider value={{ config, reloadConfig }}>
      {children}
    </SiteConfigContext.Provider>
  );
}

export function useSiteConfig() {
  return useContext(SiteConfigContext);
}
