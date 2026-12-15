import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { SITE_CONFIG } from './config/site';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider } from './context/AuthContext';
import { SiteConfigProvider } from './context/SiteConfigContext';
import { PublicLayout } from './components/layout/PublicLayout';
import { HomePage } from './pages/public/HomePage';
import { PlacesPage } from './pages/public/PlacesPage';
import { ThingsToDoPage } from './pages/public/ThingsToDoPage';
import { PlanTripPage } from './pages/public/PlanTripPage';
import { StoriesPage } from './pages/public/StoriesPage';
import { DynamicContentPage } from './pages/public/DynamicContentPage';
import { SearchPage } from './pages/public/SearchPage';
import { ContactPage } from './pages/public/ContactPage';
import { InformationalPage } from './pages/public/InformationalPage';
import { ExperienceProvidersPage } from './pages/public/ExperienceProvidersPage';
import { ListingDetailPage } from './pages/public/ListingDetailPage';
import { EventsDirectoryPage } from './pages/public/EventsDirectoryPage';
import { EventDetailPage } from './pages/public/EventDetailPage';
import { OffersDirectoryPage } from './pages/public/OffersDirectoryPage';
import { OfferDetailPage } from './pages/public/OfferDetailPage';
import { CategoryGuidePage, HtmlSitemapPage, NewsletterSignupPage } from './pages/public/CategoryGuidePage';
import { VideosPage } from './pages/public/VideosPage';
import { OperatorSubmissionPage } from './pages/public/OperatorSubmissionPage';
import { NotFoundPage } from './pages/public/NotFoundPage';
import { CmsAuthGate } from './pages/cms/CmsAuthGate';
import { CmsDashboard } from './pages/cms/CmsDashboard';
import { CmsContentList } from './pages/cms/CmsContentList';
import { CmsContentEditor } from './pages/cms/CmsContentEditor';
import { CmsListingsList } from './pages/cms/CmsListingsList';
import { CmsListingEditor } from './pages/cms/CmsListingEditor';
import { CmsListingPreview } from './pages/cms/CmsListingPreview';
import { CmsEventsManager } from './pages/cms/CmsEventsManager';
import { CmsOffersManager } from './pages/cms/CmsOffersManager';
import { CmsSubmissionsManager } from './pages/cms/CmsSubmissionsManager';
import { CmsMediaLibrary } from './pages/cms/CmsMediaLibrary';
import { CmsAuditLog } from './pages/cms/CmsAuditLog';
import { CmsUsersRoles } from './pages/cms/CmsUsersRoles';
import { CmsNavigationSettings } from './pages/cms/CmsNavigationSettings';
import { CmsPrivatePreview } from './pages/cms/CmsPrivatePreview';

function Pub({ children }: { children: React.ReactNode }) {
  return <PublicLayout>{children}</PublicLayout>;
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <SiteConfigProvider>
          <BrowserRouter basename={SITE_CONFIG.basePath || '/'}>
            <Routes>
            {/* Public Tourism Saskatchewan Verified Routes */}
            <Route path="/" element={<Pub><HomePage /></Pub>} />

            {/* Get Inspired */}
            <Route path="/blog" element={<Pub><StoriesPage /></Pub>} />
            <Route path="/blog/:slug" element={<Pub><DynamicContentPage /></Pub>} />
            <Route path="/stories" element={<Navigate to="/blog" replace />} />
            <Route path="/stories/:slug" element={<Pub><DynamicContentPage /></Pub>} />
            <Route path="/photo-contest" element={<Pub><CategoryGuidePage pageKey="photo-contest" /></Pub>} />
            <Route path="/photo-contest/photo-contest-winners" element={<Pub><CategoryGuidePage pageKey="photo-contest" /></Pub>} />
            <Route path="/videos" element={<Pub><VideosPage /></Pub>} />
            <Route path="/get-inspired/passion-pursuits/birding" element={<Pub><CategoryGuidePage pageKey="passion-birding" /></Pub>} />
            <Route path="/get-inspired/passion-pursuits/dark-skies" element={<Pub><CategoryGuidePage pageKey="passion-dark-skies" /></Pub>} />
            <Route path="/get-inspired/passion-pursuits/indigenous-experiences" element={<Pub><CategoryGuidePage pageKey="passion-indigenous" /></Pub>} />
            <Route path="/get-inspired/passion-pursuits/snowmobiling" element={<Pub><CategoryGuidePage pageKey="passion-snowmobiling" /></Pub>} />

            {/* Things to Do */}
            <Route path="/things-to-do" element={<Pub><ThingsToDoPage /></Pub>} />
            <Route path="/things-to-do/outdoor-activities" element={<Pub><CategoryGuidePage pageKey="things-outdoor" /></Pub>} />
            <Route path="/things-to-do/outdoor-activities/*" element={<Pub><CategoryGuidePage pageKey="things-outdoor" /></Pub>} />
            <Route path="/things-to-do/attractions-and-sightseeing" element={<Pub><CategoryGuidePage pageKey="things-attractions" /></Pub>} />
            <Route path="/things-to-do/attractions-and-sightseeing/*" element={<Pub><CategoryGuidePage pageKey="things-attractions" /></Pub>} />
            <Route path="/things-to-do/arts-and-heritage" element={<Pub><CategoryGuidePage pageKey="things-arts" /></Pub>} />
            <Route path="/things-to-do/arts-and-heritage/*" element={<Pub><CategoryGuidePage pageKey="things-arts" /></Pub>} />
            <Route path="/things-to-do/sports" element={<Pub><CategoryGuidePage pageKey="things-sports" /></Pub>} />
            <Route path="/things-to-do/food-and-drink" element={<Pub><CategoryGuidePage pageKey="things-food" /></Pub>} />
            <Route path="/things-to-do/food-and-drink/*" element={<Pub><CategoryGuidePage pageKey="things-food" /></Pub>} />
            <Route path="/things-to-do/spas-and-wellness" element={<Pub><CategoryGuidePage pageKey="things-wellness" /></Pub>} />
            <Route path="/things-to-do/:slug" element={<Pub><DynamicContentPage /></Pub>} />

            {/* Places to Go — Travel Zones & Parks */}
            <Route path="/places-to-go" element={<Pub><PlacesPage /></Pub>} />
            <Route path="/places-to-go/travel-zones/learn-about-travel-zones" element={<Pub><CategoryGuidePage pageKey="learn-about-travel-zones" /></Pub>} />
            <Route path="/places-to-go/travel-zones/:slug" element={<Pub><DynamicContentPage /></Pub>} />
            <Route path="/places-to-go/parks/national-parks" element={<Pub><CategoryGuidePage pageKey="national-parks" /></Pub>} />
            <Route path="/places-to-go/parks/provincial-parks" element={<Pub><CategoryGuidePage pageKey="provincial-parks" /></Pub>} />
            <Route path="/places-to-go/parks/regional-parks" element={<Pub><CategoryGuidePage pageKey="regional-parks" /></Pub>} />
            <Route path="/explore-living-skies" element={<Pub><CategoryGuidePage pageKey="explore-living-skies" /></Pub>} />
            <Route path="/places-to-go/:slug" element={<Pub><DynamicContentPage /></Pub>} />

            {/* Trip Planning — Experience Providers, Events, Travel Offers & Visitor Info */}
            <Route path="/trip-planning" element={<Pub><PlanTripPage /></Pub>} />
            <Route path="/plan-your-trip" element={<Navigate to="/trip-planning" replace />} />
            <Route path="/trip-planning/experience-providers/events" element={<Pub><EventsDirectoryPage /></Pub>} />
            <Route path="/trip-planning/experience-providers/:category" element={<Pub><ExperienceProvidersPage /></Pub>} />
            <Route path="/trip-planning/travel-offers" element={<Pub><OffersDirectoryPage /></Pub>} />
            <Route path="/trip-planning/visitor-info/know-before-you-go" element={<Pub><CategoryGuidePage pageKey="visitor-know" /></Pub>} />
            <Route path="/trip-planning/visitor-info/about-saskatchewan" element={<Pub><CategoryGuidePage pageKey="visitor-about" /></Pub>} />
            <Route path="/trip-planning/visitor-info/accessibility" element={<Pub><CategoryGuidePage pageKey="visitor-accessibility" /></Pub>} />
            <Route path="/trip-planning/visitor-info/faqs" element={<Pub><CategoryGuidePage pageKey="visitor-faqs" /></Pub>} />
            <Route path="/trip-planning/visitor-info/getting-here-and-around" element={<Pub><CategoryGuidePage pageKey="visitor-getting-here" /></Pub>} />
            <Route path="/trip-planning/visitor-info/maps-and-guides" element={<Pub><CategoryGuidePage pageKey="visitor-maps" /></Pub>} />
            <Route path="/trip-planning/visitor-info/visitor-centres" element={<Pub><CategoryGuidePage pageKey="visitor-centres" /></Pub>} />
            <Route path="/trip-planning/visitor-info/weather-and-climate" element={<Pub><CategoryGuidePage pageKey="visitor-weather" /></Pub>} />

            {/* Structured Entity Detail Pages */}
            <Route path="/listings/:slug" element={<Pub><ListingDetailPage /></Pub>} />
            <Route path="/events/:slug" element={<Pub><EventDetailPage /></Pub>} />
            <Route path="/travel-offers/:slug" element={<Pub><OfferDetailPage /></Pub>} />
            <Route path="/campaigns/:slug" element={<Pub><DynamicContentPage /></Pub>} />
            <Route path="/page/:slug" element={<Pub><DynamicContentPage /></Pub>} />

            {/* Search, Newsletter, Industry & Legal */}
            <Route path="/search" element={<Pub><SearchPage /></Pub>} />
            <Route path="/newsletter-signup" element={<Pub><NewsletterSignupPage /></Pub>} />
            <Route path="/operator-submission" element={<Pub><OperatorSubmissionPage /></Pub>} />
            <Route path="/contact-us" element={<Pub><ContactPage /></Pub>} />
            <Route path="/contact" element={<Navigate to="/contact-us" replace />} />
            <Route path="/about-us" element={<Pub><InformationalPage variant="about" /></Pub>} />
            <Route path="/about" element={<Navigate to="/about-us" replace />} />
            <Route path="/privacy-policy" element={<Pub><InformationalPage variant="privacy" /></Pub>} />
            <Route path="/privacy" element={<Navigate to="/privacy-policy" replace />} />
            <Route path="/accessibility" element={<Pub><InformationalPage variant="accessibility" /></Pub>} />
            <Route path="/terms-and-conditions" element={<Pub><InformationalPage variant="terms" /></Pub>} />
            <Route path="/travel-media" element={<Pub><CategoryGuidePage pageKey="travel-media" /></Pub>} />
            <Route path="/travel-trade" element={<Pub><CategoryGuidePage pageKey="travel-trade" /></Pub>} />
            <Route path="/sitemap" element={<Pub><HtmlSitemapPage /></Pub>} />

            {/* Protected Enterprise CMS Administration Routes */}
            <Route path="/admin" element={<CmsAuthGate><CmsDashboard /></CmsAuthGate>} />
            <Route path="/admin/submissions" element={<CmsAuthGate><CmsSubmissionsManager /></CmsAuthGate>} />
            <Route path="/admin/listings" element={<CmsAuthGate><CmsListingsList /></CmsAuthGate>} />
            <Route path="/admin/listings/new" element={<CmsAuthGate><CmsListingEditor /></CmsAuthGate>} />
            <Route path="/admin/listings/:id" element={<CmsAuthGate><CmsListingEditor /></CmsAuthGate>} />
            <Route path="/admin/events" element={<CmsAuthGate><CmsEventsManager /></CmsAuthGate>} />
            <Route path="/admin/offers" element={<CmsAuthGate><CmsOffersManager /></CmsAuthGate>} />
            <Route path="/admin/content" element={<CmsAuthGate><CmsContentList /></CmsAuthGate>} />
            <Route path="/admin/content/new" element={<CmsAuthGate><CmsContentEditor /></CmsAuthGate>} />
            <Route path="/admin/content/:id" element={<CmsAuthGate><CmsContentEditor /></CmsAuthGate>} />
            <Route path="/admin/media" element={<CmsAuthGate><CmsMediaLibrary /></CmsAuthGate>} />
            <Route path="/admin/audit" element={<CmsAuthGate><CmsAuditLog /></CmsAuthGate>} />
            <Route path="/admin/users" element={<CmsAuthGate><CmsUsersRoles /></CmsAuthGate>} />
            <Route path="/admin/navigation" element={<CmsAuthGate><CmsNavigationSettings /></CmsAuthGate>} />
            <Route path="/preview/listing/:id" element={<CmsAuthGate><CmsListingPreview /></CmsAuthGate>} />
            <Route path="/preview/:id" element={<CmsAuthGate><CmsPrivatePreview /></CmsAuthGate>} />

            {/* Fallback 404 */}
            <Route path="*" element={<Pub><NotFoundPage /></Pub>} />
            </Routes>
          </BrowserRouter>
        </SiteConfigProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
