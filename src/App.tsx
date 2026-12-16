import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider } from './context/AuthContext';
import { SiteConfigProvider } from './context/SiteConfigContext';
import { PublicLayout } from './components/layout/PublicLayout';

// Public Pages
import { HomePage } from './pages/public/HomePage';
import { CategoryGuidePage, HtmlSitemapPage, NewsletterSignupPage } from './pages/public/CategoryGuidePage';
import { DynamicContentPage } from './pages/public/DynamicContentPage';
import { StoriesPage } from './pages/public/StoriesPage';
import { ThingsToDoPage } from './pages/public/ThingsToDoPage';
import { PlacesPage } from './pages/public/PlacesPage';
import { PlanTripPage } from './pages/public/PlanTripPage';
import { ExperienceProvidersPage } from './pages/public/ExperienceProvidersPage';
import { ListingDetailPage } from './pages/public/ListingDetailPage';
import { EventsDirectoryPage } from './pages/public/EventsDirectoryPage';
import { EventDetailPage } from './pages/public/EventDetailPage';
import { OffersDirectoryPage } from './pages/public/OffersDirectoryPage';
import { OfferDetailPage } from './pages/public/OfferDetailPage';
import { SearchPage } from './pages/public/SearchPage';
import { VideosPage } from './pages/public/VideosPage';
import { ContactPage } from './pages/public/ContactPage';
import { OperatorSubmissionPage } from './pages/public/OperatorSubmissionPage';
import { InformationalPage } from './pages/public/InformationalPage';
import { NotFoundPage } from './pages/public/NotFoundPage';

// CMS Pages
import { CmsAuthGate } from './pages/cms/CmsAuthGate';
import { CmsDashboard } from './pages/cms/CmsDashboard';
import { CmsSubmissionsManager } from './pages/cms/CmsSubmissionsManager';
import { CmsListingsList } from './pages/cms/CmsListingsList';
import { CmsListingEditor } from './pages/cms/CmsListingEditor';
import { CmsEventsManager } from './pages/cms/CmsEventsManager';
import { CmsOffersManager } from './pages/cms/CmsOffersManager';
import { CmsContentList } from './pages/cms/CmsContentList';
import { CmsContentEditor } from './pages/cms/CmsContentEditor';
import { CmsNavigationSettings } from './pages/cms/CmsNavigationSettings';
import { CmsMediaLibrary } from './pages/cms/CmsMediaLibrary';
import { CmsAuditLog } from './pages/cms/CmsAuditLog';
import { CmsUsersRoles } from './pages/cms/CmsUsersRoles';
import { CmsPrivatePreview } from './pages/cms/CmsPrivatePreview';
import { CmsListingPreview } from './pages/cms/CmsListingPreview';

export function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <SiteConfigProvider>
          <BrowserRouter>
            <Routes>
              {/* Public Website Routes */}
              <Route element={<PublicLayout />}>
                <Route path="/" element={<HomePage />} />

                {/* Get Inspired & Stories */}
                <Route path="/get-inspired" element={<CategoryGuidePage guideKey="get-inspired" />} />
                <Route path="/get-inspired/passion-pursuits/*" element={<CategoryGuidePage />} />
                <Route path="/blog" element={<StoriesPage />} />
                <Route path="/blog/:slug" element={<DynamicContentPage backPath="/blog" backLabel="All Sask Stories" />} />
                <Route path="/photo-contest" element={<CategoryGuidePage guideKey="photo-contest" />} />
                <Route path="/videos" element={<VideosPage />} />
                <Route path="/explore-living-skies" element={<CategoryGuidePage guideKey="explore-living-skies" />} />

                {/* Things to Do */}
                <Route path="/things-to-do" element={<ThingsToDoPage />} />
                <Route path="/things-to-do/outdoor-activities" element={<CategoryGuidePage guideKey="outdoor-activities" />} />
                <Route path="/things-to-do/outdoor-activities/biking" element={<CategoryGuidePage guideKey="outdoor-activities/biking" />} />
                <Route path="/things-to-do/*" element={<CategoryGuidePage />} />

                {/* Places to Go */}
                <Route path="/places-to-go" element={<PlacesPage />} />
                <Route path="/places-to-go/travel-zones/:slug" element={<DynamicContentPage backPath="/places-to-go" backLabel="All Travel Zones" />} />
                <Route path="/places-to-go/parks/provincial-parks" element={<CategoryGuidePage guideKey="parks/provincial-parks" />} />
                <Route path="/places-to-go/parks/national-parks" element={<CategoryGuidePage guideKey="parks/national-parks" />} />
                <Route path="/places-to-go/parks/regional-parks" element={<CategoryGuidePage guideKey="parks/regional-parks" />} />
                <Route path="/places-to-go/*" element={<CategoryGuidePage />} />

                {/* Trip Planning & Directories */}
                <Route path="/trip-planning" element={<PlanTripPage />} />
                <Route path="/trip-planning/experience-providers/events" element={<EventsDirectoryPage />} />
                <Route path="/trip-planning/experience-providers/:category" element={<ExperienceProvidersPage />} />
                <Route path="/trip-planning/travel-offers" element={<OffersDirectoryPage />} />
                <Route path="/trip-planning/visitor-info/know-before-you-go" element={<CategoryGuidePage guideKey="visitor-info/know-before-you-go" />} />
                <Route path="/trip-planning/*" element={<CategoryGuidePage />} />

                {/* Entity Detail Pages */}
                <Route path="/listings/:slug" element={<ListingDetailPage />} />
                <Route path="/events/:slug" element={<EventDetailPage />} />
                <Route path="/travel-offers/:slug" element={<OfferDetailPage />} />
                <Route path="/campaigns/:slug" element={<DynamicContentPage backPath="/" backLabel="Home" />} />
                <Route path="/page/:slug" element={<DynamicContentPage backPath="/" backLabel="Home" />} />

                {/* Search & Utility Pages */}
                <Route path="/search" element={<SearchPage />} />
                <Route path="/contact-us" element={<ContactPage />} />
                <Route path="/newsletter-signup" element={<NewsletterSignupPage />} />
                <Route path="/operator-submission" element={<OperatorSubmissionPage />} />
                <Route path="/sitemap" element={<HtmlSitemapPage />} />

                {/* Informational Corporate Pages */}
                <Route
                  path="/about-tourism-saskatchewan"
                  element={
                    <InformationalPage
                      title="About Tourism Saskatchewan"
                      subtitle="Leading destination marketing, visitor services, and tourism industry development across Saskatchewan."
                      canonicalPath="/about-tourism-saskatchewan"
                      sections={[
                        {
                          heading: 'Our Mandate',
                          body: 'Tourism Saskatchewan promotes the province as a premier four-season destination while supporting local operators, parks, and communities.',
                        },
                        {
                          heading: 'Treaty & Heritage Commitment',
                          body: 'We honour Treaties 2, 4, 5, 6, 8, and 10 territories and the homeland of the Métis, and collaborate closely with Indigenous tourism partners.',
                        },
                      ]}
                    />
                  }
                />
                <Route
                  path="/privacy-policy"
                  element={
                    <InformationalPage
                      title="Privacy Policy"
                      subtitle="How Tourism Saskatchewan safeguards visitor inquiries, newsletter preferences, and operator intake submissions."
                      canonicalPath="/privacy-policy"
                      sections={[
                        {
                          heading: 'Information Collection',
                          body: 'Contact and operator submission forms collect only the information required to respond to your travel inquiry or review your tourism listing.',
                        },
                        {
                          heading: 'Security & Retention',
                          body: 'All CMS administrative sessions use salted scrypt hashing and in-memory bearer tokens, with zero client-side storage of credentials.',
                        },
                      ]}
                    />
                  }
                />
                <Route
                  path="/accessibility"
                  element={
                    <InformationalPage
                      title="Accessibility Statement"
                      subtitle="Tourism Saskatchewan is committed to WCAG 2.1 AA digital accessibility across all visitor guides and directories."
                      canonicalPath="/accessibility"
                      sections={[
                        {
                          heading: 'Accessible Standards',
                          body: 'All uploaded media assets enforce descriptive alt text, keyboard navigation, and accessible colour contrast in both light and dark themes.',
                        },
                      ]}
                    />
                  }
                />
                <Route
                  path="/copyright"
                  element={
                    <InformationalPage
                      title="Copyright & Terms of Use"
                      subtitle="Intellectual property, photography usage, and trademark guidelines for Tourism Saskatchewan."
                      canonicalPath="/copyright"
                      sections={[
                        {
                          heading: 'Official Photography & Content',
                          body: 'Photography and editorial content displayed on Tourism Saskatchewan remain the property of Tourism Saskatchewan and its contributing photographers.',
                        },
                      ]}
                    />
                  }
                />
                <Route
                  path="/industry"
                  element={
                    <InformationalPage
                      title="Tourism Industry Resources"
                      subtitle="Marketing programs, operator portal intake, and industry collaboration across Saskatchewan."
                      canonicalPath="/industry"
                      sections={[
                        {
                          heading: 'Update Your Operator Listing',
                          body: 'Use the Operator Intake Portal (/operator-submission) to submit a new listing, update hours, report closure, or submit a seasonal travel offer.',
                        },
                      ]}
                    />
                  }
                />

                {/* Legacy Redirects */}
                <Route path="/events" element={<Navigate to="/trip-planning/experience-providers/events" replace />} />
                <Route path="/offers" element={<Navigate to="/trip-planning/travel-offers" replace />} />
                <Route path="/travel-zones" element={<Navigate to="/places-to-go" replace />} />

                <Route path="*" element={<NotFoundPage />} />
              </Route>

              {/* Private Previews */}
              <Route path="/preview/:id" element={<CmsPrivatePreview />} />
              <Route path="/preview/listing/:id" element={<CmsListingPreview />} />

              {/* Enterprise CMS Admin Portal */}
              <Route path="/admin" element={<CmsAuthGate />}>
                <Route index element={<CmsDashboard />} />
                <Route path="submissions" element={<CmsSubmissionsManager />} />
                <Route path="listings" element={<CmsListingsList />} />
                <Route path="listings/:id" element={<CmsListingEditor />} />
                <Route path="events" element={<CmsEventsManager />} />
                <Route path="offers" element={<CmsOffersManager />} />
                <Route path="content" element={<CmsContentList />} />
                <Route path="content/:id" element={<CmsContentEditor />} />
                <Route path="navigation" element={<CmsNavigationSettings />} />
                <Route path="media" element={<CmsMediaLibrary />} />
                <Route path="audit" element={<CmsAuditLog />} />
                <Route path="users" element={<CmsUsersRoles />} />
              </Route>
            </Routes>
          </BrowserRouter>
        </SiteConfigProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
