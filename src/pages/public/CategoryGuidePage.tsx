import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, CheckCircle2, ChevronDown, ExternalLink, Mail } from 'lucide-react';
import { SeoHead } from '../../components/public/SeoHead';
import { MediaImage } from '../../components/public/MediaImage';
import { OfficialLilyIcon } from '../../components/layout/OfficialLogos';
import {
  OFFICIAL_EXPLORE_LIVING_SKIES,
  OFFICIAL_NEWSLETTER,
  OFFICIAL_PHOTO_CONTEST,
  OFFICIAL_SITEMAP,
  OFFICIAL_TRAVEL_MEDIA,
  OFFICIAL_TRAVEL_TRADE,
} from '../../data/officialPagesData';
import { OFFICIAL_GUIDE_PAGES } from '../../data/officialGuidePagesData';
import { OFFICIAL_FULL_PAGES } from '../../data/officialFullPagesData';
import { OfficialFullPageRenderer } from '../../components/public/OfficialFullPageRenderer';
import { DEMO_IMAGES, resolveAssetUrl, SITE_CONFIG, TRAVEL_ZONES } from '../../config/site';
import { submitNewsletterSignup } from '../../lib/api';

export interface GuidePageConfig {
  pathname: string;
  eyebrow: string;
  title: string;
  description: string;
  heroImage: string;
  heroAlt: string;
  sections: Array<{ heading: string; body: string }>;
  relatedLinks: Array<{ label: string; to?: string; href?: string }>;
}

export const GUIDE_PAGES: Record<string, GuidePageConfig> = {
  'learn-about-travel-zones': {
    pathname: '/places-to-go/travel-zones/learn-about-travel-zones',
    eyebrow: 'Places to Go',
    title: 'Learn about Travel Zones',
    description:
      'Saskatchewan is organized into four distinctive Travel Zones — from northern boreal waterways to southern grasslands and badlands.',
    heroImage: '/official-media/oa02960-large.jpg',
    heroAlt: 'Panoramic view of Saskatchewan Travel Zones landscapes',
    sections: [
      {
        heading: 'Four Landscapes, One Province',
        body: 'Tourism Saskatchewan groups the province into Northern Lights & Waterways (northern Canadian Shield), Unlimited Lakes & Parkland (central-north boreal parkland belt), Prairie Life & City Lights (central & southeast cities and valleys), and Living Skies & Badlands (southwest grasslands and sand hills).',
      },
      {
        heading: 'Using Travel Zones to Plan Your Route',
        body: 'Every Experience Provider listing, Event, Travel Offer, and Sask Story in this platform is tagged by Travel Zone so you can filter stays, tours, and dining along your itinerary.',
      },
    ],
    relatedLinks: TRAVEL_ZONES.map((z) => ({ label: z.name, to: z.route })),
  },
  'explore-living-skies': {
    pathname: '/explore-living-skies',
    eyebrow: 'Saskatchewan Signature Experience',
    title: 'Explore our Living Skies',
    description:
      'From crimson prairie sunsets and sweeping summer storm shelves to northern aurora ribbons and Dark-Sky Preserves, Saskatchewan is renowned as the Land of Living Skies.',
    heroImage: '/official-media/dark-skies-photography-saskatchewan1.png',
    heroAlt: 'Radiant Saskatchewan living skies and night stars over the prairies',
    sections: [
      {
        heading: 'Endless Horizons & Golden Hour',
        body: 'With unobstructed 360-degree views across southern mixed-grass prairie and calm northern shield lakes, sunrises and sunsets paint the Saskatchewan sky in shifting colour palettes every season.',
      },
      {
        heading: 'Dark-Sky Preserves & Northern Lights',
        body: 'Visit Cypress Hills Interprovincial Park and Grasslands National Park for protected Milky Way stargazing, or head north into Northern Lights & Waterways from late August through April for frequent aurora borealis displays.',
      },
    ],
    relatedLinks: [
      { label: 'Dark Skies Passion Pursuit', to: '/get-inspired/passion-pursuits/dark-skies' },
      { label: '10 Amazing Spots for Sunrise or Sunset', to: '/blog/10-amazing-spots-for-sunrise-or-sunset' },
      { label: 'Grasslands Dark Skies Story', to: '/blog/photographing-the-darkest-skies-in-canada-at-grasslands-national-park' },
      { label: 'Living Skies & Badlands', to: '/places-to-go/travel-zones/living-skies-and-badlands' },
    ],
  },
  'national-parks': {
    pathname: '/places-to-go/parks/national-parks',
    eyebrow: 'Parks',
    title: 'National Parks in Saskatchewan',
    description:
      'Explore Grasslands National Park in the southwest and Prince Albert National Park in the boreal parkland.',
    heroImage: '/official-media/tourism-saskatchewan_grasslands_astrophotography-2-large.jpg',
    heroAlt: 'Grasslands National Park landscapes under expansive Saskatchewan skies',
    sections: [
      {
        heading: 'Grasslands National Park',
        body: 'Home to one of North America’s largest remaining tracts of native mixed-grass prairie, free-roaming plains bison, black-tailed prairie dogs, dinosaur fossil beds, and a designated Dark-Sky Preserve.',
      },
      {
        heading: 'Prince Albert National Park',
        body: 'Where aspen parkland meets the boreal forest around Waskesiu Lake. Visitors explore Grey Owl’s Cabin, backcountry canoe routes, wildlife viewing, and four-season trail networks.',
      },
    ],
    relatedLinks: [
      { label: 'Living Skies & Badlands', to: '/places-to-go/travel-zones/living-skies-and-badlands' },
      { label: 'Unlimited Lakes & Parkland', to: '/places-to-go/travel-zones/unlimited-lakes-and-parkland' },
      { label: 'Camping Listings', to: '/trip-planning/experience-providers/camping' },
    ],
  },
  'provincial-parks': {
    pathname: '/places-to-go/parks/provincial-parks',
    eyebrow: 'Parks',
    title: 'Saskatchewan Provincial Parks',
    description:
      'More than 35 provincial parks spanning sand dunes, cypress plateaus, prairie lakes, and northern canoe country.',
    heroImage: '/official-media/pp00004-large.jpg',
    heroAlt: 'Saskatchewan Provincial Parks shoreline and forested lake view',
    sections: [
      {
        heading: 'Signature Provincial Parks',
        body: 'Highlights include Cypress Hills Interprovincial Park, Meadow Lake Provincial Park, Lac La Ronge Provincial Park, Douglas Provincial Park, Narrow Hills, Moose Mountain, and Duck Mountain.',
      },
      {
        heading: 'Reservations & Camp-Easy Stays',
        body: 'Provincial parks offer electric and non-electric campsites, Camp-Easy yurts and tents, sandy beaches, interpretive programs, and winter groomed trails.',
      },
    ],
    relatedLinks: [
      { label: 'Camping Experience Providers', to: '/trip-planning/experience-providers/camping' },
      { label: 'Outdoor Adventure Operators', to: '/trip-planning/experience-providers/outdoor-adventure' },
      { label: 'Saskatchewan Parks Official Portal', href: 'https://parks.saskatchewan.ca/' },
    ],
  },
  'regional-parks': {
    pathname: '/places-to-go/parks/regional-parks',
    eyebrow: 'Parks',
    title: 'Saskatchewan Regional Parks',
    description:
      'Nearly 100 community-operated regional parks across Saskatchewan offering welcoming family campgrounds, sandy beaches, golf courses, and lakeside recreation.',
    heroImage: '/official-media/regional-parks-summer-box.jpg',
    heroAlt: 'Saskatchewan Regional Parks family lake and forested campsite',
    sections: [
      {
        heading: 'Community-Run Outdoor Gateways',
        body: 'Saskatchewan’s Regional Parks system connects travellers with hidden-gem lakes, swimming pools, picnic areas, nine- and eighteen-hole golf courses, and affordable seasonal camping in every travel zone.',
      },
      {
        heading: 'Regional Park Passes & Planning',
        body: 'A single annual Saskatchewan Regional Parks vehicle pass grants access to participating regional parks province-wide. Explore official park listings or search local campground operators below.',
      },
    ],
    relatedLinks: [
      { label: 'Camping Experience Providers', to: '/trip-planning/experience-providers/camping' },
      { label: 'Golf Courses Directory', to: '/trip-planning/experience-providers/golf' },
      { label: 'Saskatchewan Regional Parks Official Site', href: 'https://saskregionalparks.ca/' },
    ],
  },
  'passion-birding': {
    pathname: '/get-inspired/passion-pursuits/birding',
    eyebrow: 'Passion Pursuits',
    title: 'Birding in Saskatchewan',
    description:
      'Positioned on the Central Flyway, Saskatchewan wetlands and grasslands welcome hundreds of migratory and breeding bird species.',
    heroImage: DEMO_IMAGES.birdingWetlands,
    heroAlt: 'Sandhill cranes wading in a glowing Saskatchewan prairie wetland marsh',
    sections: [
      {
        heading: 'Key Birding Corridors',
        body: 'Last Mountain Lake National Wildlife Area, Quill Lakes, Chaplin Lake (a Western Hemisphere Shorebird Reserve Network site), Redberry Lake Biosphere, and Grasslands National Park offer premier viewing.',
      },
      {
        heading: 'Spring & Autumn Migrations',
        body: 'May through early June brings warblers, piping plovers, and burrowing owls, while September and October feature vast flocks of sandhill cranes and snow geese.',
      },
    ],
    relatedLinks: [
      { label: 'Birdwatching Guide', to: '/things-to-do/outdoor-activities/birdwatching' },
      { label: 'Tours & Sightseeing', to: '/trip-planning/experience-providers/tours-and-sightseeing' },
      { label: 'National Parks', to: '/places-to-go/parks/national-parks' },
    ],
  },
  'passion-dark-skies': {
    pathname: '/get-inspired/passion-pursuits/dark-skies',
    eyebrow: 'Passion Pursuits',
    title: 'Dark Skies & Aurora Viewing',
    description:
      'Stargaze inside Cypress Hills and Grasslands Dark-Sky Preserves or watch aurora borealis ripple across northern lakes.',
    heroImage: DEMO_IMAGES.darkSkies,
    heroAlt: 'Milky Way galaxy arching across dark Saskatchewan night skies',
    sections: [
      {
        heading: 'Dark-Sky Preserves',
        body: 'Cypress Hills Interprovincial Park and Grasslands National Park protect some of Canada’s darkest night skies, hosting annual star parties and guided astrophotography evenings.',
      },
      {
        heading: 'Northern Lights Season',
        body: 'From late August through April, clear nights across Northern Lights & Waterways and Unlimited Lakes & Parkland deliver frequent geomagnetic aurora displays.',
      },
    ],
    relatedLinks: [
      { label: 'Stargazing Activity Guide', to: '/things-to-do/outdoor-activities/stargazing' },
      { label: 'Grasslands Dark Skies Story', to: '/blog/photographing-the-darkest-skies-in-canada-at-grasslands-national-park' },
      { label: 'Northern Lights & Waterways', to: '/places-to-go/travel-zones/northern-lights-and-waterways' },
      { label: 'Outdoor Adventure Operators', to: '/trip-planning/experience-providers/outdoor-adventure' },
    ],
  },
  'passion-indigenous': {
    pathname: '/get-inspired/passion-pursuits/indigenous-experiences',
    eyebrow: 'Passion Pursuits',
    title: 'Indigenous Experiences',
    description:
      'Connect with First Nations and Métis heritage, living storytelling, powwows, cuisine, and cultural centres across Saskatchewan.',
    heroImage: DEMO_IMAGES.indigenousHeritage,
    heroAlt: 'Plains tipis overlooking a sunlit Saskatchewan river valley',
    sections: [
      {
        heading: 'Cultural Centres & Gathering Places',
        body: 'Visit Wanuskewin Heritage Park near Saskatoon, Batoche National Historic Site, Dakota Dunes Resort, and Indigenous-led culinary, craft, and storytelling experiences across Treaties 2, 4, 5, 6, 8, and 10.',
      },
      {
        heading: 'Respectful Cultural Travel',
        body: 'Travel with curiosity and respect: follow photography guidance at ceremonies and powwows, support authentic Indigenous artists, and book directly with Indigenous-owned tourism operators.',
      },
    ],
    relatedLinks: [
      { label: 'Attractions Listings', to: '/trip-planning/experience-providers/attractions' },
      { label: 'Upcoming Cultural Events', to: '/trip-planning/experience-providers/events' },
    ],
  },
  'passion-snowmobiling': {
    pathname: '/get-inspired/passion-pursuits/snowmobiling',
    eyebrow: 'Passion Pursuits',
    title: 'Snowmobiling in Saskatchewan',
    description:
      'Ride over 10,000 kilometres of signed and groomed snowmobile trails spanning aspen parkland, river valleys, and northern boreal forest.',
    heroImage: DEMO_IMAGES.winterSnowmobile,
    heroAlt: 'Snowmobilers riding along a freshly groomed Saskatchewan boreal forest trail',
    sections: [
      {
        heading: 'Groomed Trail Network',
        body: 'Maintained by local clubs across the Saskatchewan Snowmobile Association network, trails connect warming shelters, northern communities, and lakefront resorts.',
      },
      {
        heading: 'Winter Planning & Safety',
        body: 'Verify trail conditions, ice thickness, and provincial registration requirements before departing, and reserve winter cabins early.',
      },
    ],
    relatedLinks: [
      { label: 'Explore the Sask Winter 101', to: '/campaigns/explore-sask-winter-101' },
      { label: 'Accommodations', to: '/trip-planning/experience-providers/accommodations' },
    ],
  },
  'things-outdoor': {
    pathname: '/things-to-do/outdoor-activities',
    eyebrow: 'Things to Do',
    title: 'Outdoor Activities',
    description:
      'Paddling, hiking, cycling, camping, golf, wildlife viewing, stargazing, snowmobiling, and four-season backcountry exploration.',
    heroImage: '/official-media/screenshot-2025-02-19-at-43305-pm.png',
    heroAlt: 'Outdoor activities across Saskatchewan lakes and trails',
    sections: [
      {
        heading: 'Waterways & Trails',
        body: 'With roughly 100,000 lakes and rivers, Saskatchewan is built for canoeing, kayaking, stand-up paddleboarding, and multi-day shield expeditions along the Churchill River.',
      },
      {
        heading: 'Prairie to Boreal Hiking & Four-Season Adventures',
        body: 'Hike eroded badlands valleys in Grasslands, sandstone cliffs in Cypress Hills, or Boreal Trail loops in Meadow Lake Provincial Park — then return in winter for skiing, snowshoeing, dog sledding, and snowmobiling.',
      },
    ],
    relatedLinks: [
      { label: 'Outdoor Adventure Operators', to: '/trip-planning/experience-providers/outdoor-adventure' },
      { label: 'Camping Directory', to: '/trip-planning/experience-providers/camping' },
      { label: 'Golf Courses', to: '/trip-planning/experience-providers/golf' },
    ],
  },
  'things-attractions': {
    pathname: '/things-to-do/attractions-and-sightseeing',
    eyebrow: 'Things to Do',
    title: 'Attractions & Sightseeing',
    description:
      'Iconic heritage sites, natural wonders, games and recreation, shopping, guided tours, and scenic road-trip stops.',
    heroImage: '/official-media/ch00586-large.jpg',
    heroAlt: 'Saskatchewan attractions, heritage sites, and sightseeing landmarks',
    sections: [
      {
        heading: 'Museums, Natural Attractions & Guided Tours',
        body: 'Explore the Remai Modern, Royal Saskatchewan Museum, RCMP Heritage Centre, Tunnels of Moose Jaw, Great Sand Hills, Western Development Museums, and Wanuskewin Heritage Park.',
      },
    ],
    relatedLinks: [
      { label: 'Attractions Directory', to: '/trip-planning/experience-providers/attractions' },
      { label: 'Tours & Sightseeing', to: '/trip-planning/experience-providers/tours-and-sightseeing' },
      { label: 'Shopping Directory', to: '/trip-planning/experience-providers/shopping' },
    ],
  },
  'things-arts': {
    pathname: '/things-to-do/arts-and-heritage',
    eyebrow: 'Things to Do',
    title: 'Arts & Heritage',
    description:
      'Art galleries, museums and heritage sites, theatre and performing arts, Indigenous artistry, and storied prairie architecture.',
    heroImage: '/official-media/rcmp-2019-0010-large.jpg',
    heroAlt: 'Saskatchewan arts, museums, and cultural heritage landmarks',
    sections: [
      {
        heading: 'Living Culture Across Communities',
        body: 'Discover contemporary exhibitions at Remai Modern and MacKenzie Art Gallery, summer Shakespeare on the Saskatchewan, regional artisan trails, and heritage preservation centres.',
      },
    ],
    relatedLinks: [
      { label: 'Art Galleries', to: '/things-to-do/arts-and-heritage/art-galleries' },
      { label: 'Museums & Heritage Sites', to: '/things-to-do/arts-and-heritage/museums-and-heritage-sites' },
      { label: 'Theatre & Performing Arts', to: '/things-to-do/arts-and-heritage/theatre-and-performing-arts' },
    ],
  },
  'things-sports': {
    pathname: '/things-to-do/sports',
    eyebrow: 'Things to Do',
    title: 'Sports & Spectator Events',
    description:
      'From Mosaic Stadium Roughriders game days to curling championships, hockey, and community tournaments.',
    heroImage: '/official-media/at00043-large.jpg',
    heroAlt: 'Saskatchewan sports stadiums and spectator venues',
    sections: [
      {
        heading: 'Year-Round Sporting Tradition',
        body: 'Saskatchewan hosts CFL football, WHL hockey, NLL lacrosse, national curling events, and collegiate championships in Regina, Saskatoon, Moose Jaw, and Prince Albert.',
      },
    ],
    relatedLinks: [
      { label: 'Upcoming Events', to: '/trip-planning/experience-providers/events' },
      { label: 'Prairie Life & City Lights', to: '/places-to-go/travel-zones/prairie-life-and-city-lights' },
    ],
  },
  'things-food': {
    pathname: '/things-to-do/food-and-drink',
    eyebrow: 'Things to Do',
    title: 'Food & Drink',
    description:
      'Prairie-to-plate restaurants, craft breweries, small-batch distilleries, local roasters, and farmers markets.',
    heroImage: DEMO_IMAGES.culinaryDining,
    heroAlt: 'Saskatchewan prairie-to-plate dish and local craft beer flight',
    sections: [
      {
        heading: 'Saskatchewan Flavours',
        body: 'Taste dishes built on local lentils, wild boreal mushrooms, Saskatoon berries, heritage grains, and craft spirits across Saskatoon, Regina, and rural tasting rooms.',
      },
    ],
    relatedLinks: [
      { label: 'Breweries & Distilleries', to: '/things-to-do/food-and-drink/breweries-and-distilleries' },
      { label: 'Restaurants', to: '/things-to-do/food-and-drink/restaurants' },
      { label: 'Food & Entertainment Listings', to: '/trip-planning/experience-providers/food-and-entertainment' },
    ],
  },
  'things-wellness': {
    pathname: '/things-to-do/spas-and-wellness',
    eyebrow: 'Things to Do',
    title: 'Spas & Wellness',
    description:
      'Buoyant mineral waters at Manitou Beach, Nordic thermal circuits, and tranquil prairie and forest retreats.',
    heroImage: DEMO_IMAGES.mineralSpa,
    heroAlt: 'Steaming outdoor geothermal mineral spa pool surrounded by Saskatchewan evergreens',
    sections: [
      {
        heading: 'Restorative Waters & Thermal Circuits',
        body: 'Experience the legendary mineral buoyancy of Little Manitou Lake or unwind in geothermal and Nordic-inspired spa retreats near Saskatoon and Moose Jaw.',
      },
    ],
    relatedLinks: [
      { label: 'Spas & Wellness Directory', to: '/trip-planning/experience-providers/spas-and-wellness' },
      { label: 'Accommodations', to: '/trip-planning/experience-providers/accommodations' },
    ],
  },
  'visitor-know': {
    pathname: '/trip-planning/visitor-info/know-before-you-go',
    eyebrow: 'Visitor Info',
    title: 'Know Before You Go',
    description:
      'Essential travel tips for visiting Saskatchewan: time zone (Central Standard Time year-round), driving distances, parks passes, and wildlife safety.',
    heroImage: '/official-media/co00348-large.jpg',
    heroAlt: 'Know Before You Go — travelling across Saskatchewan',
    sections: [
      {
        heading: 'Time Zone & Currency',
        body: 'Most of Saskatchewan stays on Central Standard Time (UTC-6) all year without daylight saving clock changes. Canadian Dollar (CAD) is accepted everywhere.',
      },
      {
        heading: 'Driving & Fuel Planning',
        body: 'Saskatchewan highways span long scenic stretches; refuel before heading into Grasslands National Park or northern shield routes and check Saskatchewan Highway Hotline for winter conditions.',
      },
    ],
    relatedLinks: [
      { label: 'Getting Here & Around', to: '/trip-planning/visitor-info/getting-here-and-around' },
      { label: 'Weather & Climate', to: '/trip-planning/visitor-info/weather-and-climate' },
      { label: 'FAQs', to: '/trip-planning/visitor-info/faqs' },
    ],
  },
  'visitor-about': {
    pathname: '/trip-planning/visitor-info/about-saskatchewan',
    eyebrow: 'Visitor Info',
    title: 'About Saskatchewan',
    description:
      'Canada’s sunniest province, home to 100,000 lakes, vibrant cities, diverse cultures, and welcoming communities.',
    heroImage: '/official-media/dsc4441-hdr-medium.jpg',
    heroAlt: 'About Saskatchewan — vast prairies, lakes, and living skies',
    sections: [
      {
        heading: 'Geography & Sunshine',
        body: 'Half of Saskatchewan is covered by boreal forest and northern shield lakes, while the southern half blends rolling grasslands, river valleys, sand hills, and fertile farmland.',
      },
    ],
    relatedLinks: [
      { label: 'Learn about Travel Zones', to: '/places-to-go/travel-zones/learn-about-travel-zones' },
      { label: 'Sask Stories', to: '/blog' },
    ],
  },
  'visitor-accessibility': {
    pathname: '/trip-planning/visitor-info/accessibility',
    eyebrow: 'Visitor Info',
    title: 'Accessible Travel in Saskatchewan',
    description:
      'Planning information for accessible parks, barrier-free trails, accommodations, and operator accessibility notes.',
    heroImage: '/official-media/img_8051-medium.jpg',
    heroAlt: 'Accessible travel experiences across Saskatchewan',
    sections: [
      {
        heading: 'Checking Operator Accessibility Details',
        body: 'Every Business Listing detail page includes a dedicated Accessibility Information field managed directly in our CMS so visitors can review barrier-free access before booking.',
      },
    ],
    relatedLinks: [
      { label: 'Accommodations', to: '/trip-planning/experience-providers/accommodations' },
      { label: 'Website Accessibility Statement', to: '/accessibility' },
    ],
  },
  'visitor-faqs': {
    pathname: '/trip-planning/visitor-info/faqs',
    eyebrow: 'Visitor Info',
    title: 'Visitor Frequently Asked Questions',
    description: 'Answers to common questions about seasons, aurora viewing, park entry permits, and travel logistics.',
    heroImage: '/official-media/fh00235-medium.jpg',
    heroAlt: 'Saskatchewan visitor FAQs and travel tips',
    sections: [
      {
        heading: 'When is the best time to see the Northern Lights?',
        body: 'Clear dark nights from September through April offer the highest aurora visibility, especially in Northern Lights & Waterways and Dark-Sky Preserves.',
      },
      {
        heading: 'Do I need a pass for Provincial and National Parks?',
        body: 'Yes. Parks Canada passes apply at Grasslands and Prince Albert National Parks, while Saskatchewan Provincial Parks require a separate daily or annual vehicle entry permit.',
      },
    ],
    relatedLinks: [
      { label: 'Contact Us', to: '/contact-us' },
      { label: 'Know Before You Go', to: '/trip-planning/visitor-info/know-before-you-go' },
    ],
  },
  'visitor-getting-here': {
    pathname: '/trip-planning/visitor-info/getting-here-and-around',
    eyebrow: 'Visitor Info',
    title: 'Getting Here & Around',
    description: 'Airports in Saskatoon (YXE) and Regina (YQR), Trans-Canada Highway 1, Yellowhead Highway 16, and scenic road trips.',
    heroImage: '/official-media/np00281-medium.jpg',
    heroAlt: 'Getting here and travelling across Saskatchewan scenic highways',
    sections: [
      {
        heading: 'Air & Highway Gateways',
        body: 'Direct flights connect Saskatoon John G. Diefenbaker International Airport and Regina International Airport to major Canadian and seasonal U.S. hubs. Highways 1, 11, and 16 anchor provincial road travel.',
      },
    ],
    relatedLinks: [
      { label: 'Interactive Map', href: 'https://maps.tourismsaskatchewan.com' },
      { label: 'Maps & Guides', to: '/trip-planning/visitor-info/maps-and-guides' },
    ],
  },
  'visitor-maps': {
    pathname: '/trip-planning/visitor-info/maps-and-guides',
    eyebrow: 'Visitor Info',
    title: 'Maps & Travel Guides',
    description: 'Interactive Saskatchewan highway maps, travel zone guides, and digital trip planning tools.',
    heroImage: '/official-media/oa00329-small.jpg',
    heroAlt: 'Maps and travel guides for exploring Saskatchewan',
    sections: [
      {
        heading: 'Digital Trip Planning Resources',
        body: 'Explore the official interactive Tourism Saskatchewan Map online or filter Experience Providers by Travel Zone across this platform.',
      },
    ],
    relatedLinks: [
      { label: 'Open Interactive Map', href: 'https://maps.tourismsaskatchewan.com' },
      { label: 'All Experience Providers', to: '/trip-planning/experience-providers/accommodations' },
    ],
  },
  'visitor-centres': {
    pathname: '/trip-planning/visitor-info/visitor-centres',
    eyebrow: 'Visitor Info',
    title: 'Visitor Information Centres',
    description: 'Connect with local visitor centres in Saskatoon, Regina, Moose Jaw, Swift Current, Prince Albert, and border gateways.',
    heroImage: '/official-media/np00146-small.jpg',
    heroAlt: 'Saskatchewan Visitor Information Centres',
    sections: [
      {
        heading: 'Local Advice on the Road',
        body: 'Community visitor centres provide local maps, trail condition updates, event calendars, and recommendations tailored to your travel zone.',
      },
    ],
    relatedLinks: [
      { label: 'Contact Tourism Saskatchewan', to: '/contact-us' },
      { label: 'Events Directory', to: '/trip-planning/experience-providers/events' },
    ],
  },
  'visitor-weather': {
    pathname: '/trip-planning/visitor-info/weather-and-climate',
    eyebrow: 'Visitor Info',
    title: 'Weather & Climate',
    description: 'Four distinct seasons with abundant sunshine: warm summers, golden autumns, crisp winters, and vibrant springs.',
    heroImage: '/official-media/np00258-medium.jpg',
    heroAlt: 'Saskatchewan four-season weather and living skies',
    sections: [
      {
        heading: 'Packing for Four Seasons',
        body: 'Summer days average 24–28°C with cool evenings; autumn brings crisp mornings and clear skies; winter calls for insulated layers for outdoor sports and aurora viewing.',
      },
    ],
    relatedLinks: [
      { label: 'Explore the Sask Winter 101', to: '/campaigns/explore-sask-winter-101' },
      { label: 'Know Before You Go', to: '/trip-planning/visitor-info/know-before-you-go' },
    ],
  },
  'photo-contest': {
    pathname: '/photo-contest',
    eyebrow: 'Get Inspired',
    title: 'ExploreSask Photo Contest',
    description: 'Celebrating Saskatchewan landscapes, wildlife, people, and four-season moments captured by photographers across the province.',
    heroImage: '/official-media/exploresask-photo-contest-grand-prize-winner-2024.jpg',
    heroAlt: 'ExploreSask Photo Contest Grand Prize Winner photograph',
    sections: [
      {
        heading: 'Annual Community Photography Showcase',
        body: 'Each year photographers share perspectives across Saskatchewan’s four travel zones using #ExploreSask, celebrating landscapes, wildlife, prairie skies, and communities across all four seasons.',
      },
    ],
    relatedLinks: [
      { label: 'Sask Stories', to: '/blog' },
      { label: 'Dark Skies', to: '/get-inspired/passion-pursuits/dark-skies' },
    ],
  },
  videos: {
    pathname: '/videos',
    eyebrow: 'Get Inspired',
    title: 'Saskatchewan Travel Videos',
    description: 'Visual stories highlighting prairie horizons, boreal waterways, winter adventures, and welcoming communities.',
    heroImage: DEMO_IMAGES.northernAurora,
    heroAlt: 'Northern lights reflected on calm lake water',
    sections: [
      {
        heading: 'Explore by Story & Zone',
        body: 'Browse destination profiles across our four Travel Zones, watch official videos on Tourism Saskatchewan’s YouTube channel, or read in-depth Sask Stories published through the CMS.',
      },
    ],
    relatedLinks: [
      { label: 'Explore Travel Zones', to: '/places-to-go/travel-zones/learn-about-travel-zones' },
      { label: 'Sask Stories', to: '/blog' },
      { label: 'Tourism Saskatchewan YouTube', href: 'https://www.youtube.com/user/TourismSaskatchewan' },
    ],
  },
  'travel-media': {
    pathname: '/travel-media',
    eyebrow: 'Press & Editorial',
    title: 'Travel Media',
    description: 'Story ideas, press inquiries, and editorial resources for journalists and content creators covering Saskatchewan.',
    heroImage: DEMO_IMAGES.badlandsSandhills,
    heroAlt: 'Saskatchewan badlands vista',
    sections: [
      {
        heading: 'Media Support & Story Pitching',
        body: 'Media professionals can explore published Sask Stories, regional Travel Zones, and contact Tourism Saskatchewan’s communications team directly via the Contact Us page.',
      },
    ],
    relatedLinks: [
      { label: 'Contact Us', to: '/contact-us' },
      { label: 'Sask Stories', to: '/blog' },
      { label: 'Learn about Travel Zones', to: '/places-to-go/travel-zones/learn-about-travel-zones' },
    ],
  },
  'travel-trade': {
    pathname: '/travel-trade',
    eyebrow: 'Travel Partners',
    title: 'Travel Trade',
    description: 'Resources for domestic and international tour operators, receptive operators, and travel advisors packaging Saskatchewan itineraries.',
    heroImage: DEMO_IMAGES.lakesParkland,
    heroAlt: 'Boreal lake canoeing destination in Saskatchewan',
    sections: [
      {
        heading: 'Market-Ready Saskatchewan Experiences',
        body: 'Discover commissionable accommodations, Indigenous cultural experiences, guided wildlife and aurora tours, and regional packages across all four Travel Zones.',
      },
    ],
    relatedLinks: [
      { label: 'Tours & Sightseeing Listings', to: '/trip-planning/experience-providers/tours-and-sightseeing' },
      { label: 'Accommodations Directory', to: '/trip-planning/experience-providers/accommodations' },
      { label: 'Contact Tourism Saskatchewan', to: '/contact-us' },
    ],
  },
  'terms-and-conditions': {
    pathname: '/terms-and-conditions',
    eyebrow: 'Legal',
    title: 'Terms & Conditions',
    description: 'Terms of use and demonstration platform disclaimers for this independent Tourism Saskatchewan prototype.',
    heroImage: DEMO_IMAGES.prairieCities,
    heroAlt: 'Saskatchewan riverfront bridge',
    sections: [
      {
        heading: 'Independent Demonstration Notice',
        body: 'This platform is an independently engineered website replica and Enterprise CMS demonstration modeled exclusively on the public architecture of tourismsaskatchewan.com. Operator listings, events, and offers shown here are demonstration records managed in an isolated SQLite database.',
      },
      {
        heading: 'External Links & Accuracy',
        body: 'Links to official external services (such as interactive maps, provincial park portals, and municipal destination websites) open in a new tab. Always confirm schedules, pricing, and policies directly with operators.',
      },
    ],
    relatedLinks: [
      { label: 'Privacy Policy', to: '/privacy-policy' },
      { label: 'Accessibility', to: '/accessibility' },
    ],
  },
};

// Specific overrides for all 25 verified Things to Do subcategory routes from tourismsaskatchewan.com
const SUBCATEGORY_OVERRIDES: Record<string, GuidePageConfig> = {
  '/things-to-do/outdoor-activities/biking': {
    pathname: '/things-to-do/outdoor-activities/biking',
    eyebrow: 'Outdoor Activities',
    title: 'Biking in Saskatchewan',
    description: 'Single-track mountain biking in Cypress Hills, riverside pathways in Saskatoon and Regina, and scenic gravel touring across prairie valleys.',
    heroImage: '/official-media/oa00106-large.jpg',
    heroAlt: 'Person biking along the Badlands Parkway in Grasslands National Park',
    sections: [
      { heading: 'Mountain, River Valley & Fat Biking', body: 'Ride the Meewasin Valley Trail in Saskatoon, Wascana Centre paths in Regina, flowing single-track in Buffalo Pound Provincial Park and Cypress Hills, or groomed winter fat-bike trails.' },
    ],
    relatedLinks: [
      { label: 'Outdoor Adventure Operators', to: '/trip-planning/experience-providers/outdoor-adventure' },
      { label: 'Provincial Parks', to: '/places-to-go/parks/provincial-parks' },
    ],
  },
  '/things-to-do/outdoor-activities/birdwatching': {
    pathname: '/things-to-do/outdoor-activities/birdwatching',
    eyebrow: 'Outdoor Activities',
    title: 'Birdwatching',
    description: 'Spot migrating shorebirds, sandhill cranes, white pelicans, burrowing owls, and boreal songbirds along the Central Flyway.',
    heroImage: '/official-media/2310-western-meadowlark-010-large.jpg',
    heroAlt: 'Western Meadowlark standing on a wooden post in Saskatchewan',
    sections: [
      { heading: 'Premier Birdwatching Habitats', body: 'Explore Chaplin Lake, Last Mountain Lake National Wildlife Area, Redberry Lake Biosphere, and Cypress Hills spruce forests for year-round birding.' },
    ],
    relatedLinks: [
      { label: 'Birding Passion Pursuit', to: '/get-inspired/passion-pursuits/birding' },
      { label: 'Tours & Sightseeing', to: '/trip-planning/experience-providers/tours-and-sightseeing' },
    ],
  },
  '/things-to-do/outdoor-activities/camping': {
    pathname: '/things-to-do/outdoor-activities/camping',
    eyebrow: 'Outdoor Activities',
    title: 'Camping in Saskatchewan',
    description: 'Pitch a tent beneath prairie stars, park your RV beside a boreal beach, or book a Camp-Easy yurt in provincial, national, and regional parks.',
    heroImage: DEMO_IMAGES.campgroundTwilight,
    heroAlt: 'Glowing canvas tent beside a campfire at a lakeside Saskatchewan campground',
    sections: [
      { heading: 'Backcountry to Comfort Camping', body: 'Choose from serviced family campgrounds, backcountry canoe-in sites along the Churchill River, or comfort camping yurts and oTENTiks in national and provincial parks.' },
    ],
    relatedLinks: [
      { label: 'Camping Directory', to: '/trip-planning/experience-providers/camping' },
      { label: 'Provincial Parks', to: '/places-to-go/parks/provincial-parks' },
    ],
  },
  '/things-to-do/outdoor-activities/canoe-and-paddling': {
    pathname: '/things-to-do/outdoor-activities/canoe-and-paddling',
    eyebrow: 'Outdoor Activities',
    title: 'Canoe & Paddling',
    description: 'Explore historic fur-trade waterways along the Churchill River, tranquil boreal lakes in Prince Albert National Park, and urban paddleboarding.',
    heroImage: '/official-media/canoepaddlingheader.jpg',
    heroAlt: 'Canoeing and paddling across clear Saskatchewan northern waters',
    sections: [
      { heading: '100,000 Lakes to Paddle', body: 'From beginner day paddles around Waskesiu Lake and Saskatoon’s South Saskatchewan River to multi-day guided whitewater trips out of Missinipe, Saskatchewan is world-renowned paddling country.' },
    ],
    relatedLinks: [
      { label: 'Outdoor Adventure Operators', to: '/trip-planning/experience-providers/outdoor-adventure' },
      { label: 'Northern Lights & Waterways', to: '/places-to-go/travel-zones/northern-lights-and-waterways' },
    ],
  },
  '/things-to-do/outdoor-activities/dog-sledding': {
    pathname: '/things-to-do/outdoor-activities/dog-sledding',
    eyebrow: 'Outdoor Activities',
    title: 'Dog Sledding',
    description: 'Glide across snow-covered boreal trails with experienced northern mushers and enthusiastic sled dog teams.',
    heroImage: '/official-media/dogsledding_header.jpg',
    heroAlt: 'Dog sledding team gliding across snow-covered Saskatchewan boreal trails',
    sections: [
      { heading: 'Guided Winter Sled Excursions', body: 'Bundle up near Prince Albert National Park and the northern parkland belt for half-day, full-day, or multi-day guided dog sledding adventures.' },
    ],
    relatedLinks: [
      { label: 'Explore the Sask Winter 101', to: '/campaigns/explore-sask-winter-101' },
      { label: 'Outdoor Adventure Operators', to: '/trip-planning/experience-providers/outdoor-adventure' },
    ],
  },
  '/things-to-do/outdoor-activities/extreme-adventures': {
    pathname: '/things-to-do/outdoor-activities/extreme-adventures',
    eyebrow: 'Outdoor Activities',
    title: 'Extreme Adventures',
    description: 'Ziplining over forested valleys, skydiving above big prairie horizons, wakeboarding, and remote backcountry expeditions.',
    heroImage: '/official-media/oa00960-medium.jpg',
    heroAlt: 'Extreme outdoor adventure thrills in Saskatchewan',
    sections: [
      { heading: 'Adrenaline Across Four Seasons', body: 'Soar across treetop zipline courses in Cypress Hills, navigate Class III rapids in northern Saskatchewan, or tackle backcountry winter treks.' },
    ],
    relatedLinks: [
      { label: 'Outdoor Adventure Operators', to: '/trip-planning/experience-providers/outdoor-adventure' },
      { label: 'Tours & Sightseeing', to: '/trip-planning/experience-providers/tours-and-sightseeing' },
    ],
  },
  '/things-to-do/outdoor-activities/golf': {
    pathname: '/things-to-do/outdoor-activities/golf',
    eyebrow: 'Outdoor Activities',
    title: 'Golf in Saskatchewan',
    description: 'Play over 200 courses ranging from iconic Stanley Thompson parkland layouts to boreal forest resort fairways and prairie links.',
    heroImage: DEMO_IMAGES.golfParkland,
    heroAlt: 'Championship boreal forest golf fairway overlooking a Saskatchewan lake',
    sections: [
      { heading: 'Signature Saskatchewan Courses', body: 'Tee off at Waskesiu Golf Course, Elk Ridge Resort, Dakota Dunes Golf Links, Cooke Municipal, and scenic regional park courses bathed in long northern summer daylight.' },
    ],
    relatedLinks: [
      { label: 'Golf Courses Directory', to: '/trip-planning/experience-providers/golf' },
      { label: 'Accommodations', to: '/trip-planning/experience-providers/accommodations' },
    ],
  },
  '/things-to-do/outdoor-activities/hiking': {
    pathname: '/things-to-do/outdoor-activities/hiking',
    eyebrow: 'Outdoor Activities',
    title: 'Hiking in Saskatchewan',
    description: 'Trek the 135-km Boreal Trail, Grasslands badlands overlooks, Grey Owl’s Cabin trail, and Qu’Appelle Valley ridges.',
    heroImage: '/official-media/np00293-large.jpg',
    heroAlt: 'Hiking trails through Grasslands National Park badlands in Saskatchewan',
    sections: [
      { heading: 'Prairie Coulees to Boreal Forests', body: 'Whether you want a family boardwalk loop at Cypress Hills Conglomerate Cliffs or a multi-day backpacking trip in Meadow Lake Provincial Park, trails span every elevation and landscape.' },
    ],
    relatedLinks: [
      { label: 'National Parks', to: '/places-to-go/parks/national-parks' },
      { label: 'Provincial Parks', to: '/places-to-go/parks/provincial-parks' },
    ],
  },
  '/things-to-do/outdoor-activities/horseback-riding': {
    pathname: '/things-to-do/outdoor-activities/horseback-riding',
    eyebrow: 'Outdoor Activities',
    title: 'Horseback Riding',
    description: 'Saddle up for guided trail rides through Cypress Hills pine plateaus, historic ranch country, and prairie river valleys.',
    heroImage: '/official-media/tscypresshills20250564hr.jpg',
    heroAlt: 'Horseback riding across Cypress Hills trails in Saskatchewan',
    sections: [
      { heading: 'Ranch Heritage & Guided Trail Rides', body: 'Experience Saskatchewan’s western ranching culture with hourly trail rides, overnight pack trips, and family guest ranches across the southwest and parkland.' },
    ],
    relatedLinks: [
      { label: 'Tours & Sightseeing', to: '/trip-planning/experience-providers/tours-and-sightseeing' },
      { label: 'Living Skies & Badlands', to: '/places-to-go/travel-zones/living-skies-and-badlands' },
    ],
  },
  '/things-to-do/outdoor-activities/ice-skating': {
    pathname: '/things-to-do/outdoor-activities/ice-skating',
    eyebrow: 'Outdoor Activities',
    title: 'Ice Skating',
    description: 'Glide along illuminated riverbank rinks, forested Skate the Park trails, and frozen lakes across Saskatchewan.',
    heroImage: '/official-media/crossmount-dec-74-large.jpg',
    heroAlt: 'Outdoor winter ice skating at Crossmount in Saskatchewan',
    sections: [
      { heading: 'Outdoor Winter Rinks & Ice Trails', body: 'Lace up at the Cameco Meewasin Skating Rink in Saskatoon, Regina’s Victoria Park, or forested ice skating loops in Echo Valley and Pike Lake Provincial Parks.' },
    ],
    relatedLinks: [
      { label: 'Explore the Sask Winter 101', to: '/campaigns/explore-sask-winter-101' },
      { label: 'Provincial Parks', to: '/places-to-go/parks/provincial-parks' },
    ],
  },
  '/things-to-do/outdoor-activities/skiing-and-snowboarding': {
    pathname: '/things-to-do/outdoor-activities/skiing-and-snowboarding',
    eyebrow: 'Outdoor Activities',
    title: 'Skiing & Snowboarding',
    description: 'Carve downhill runs in river valleys or stride across hundreds of kilometres of groomed Nordic cross-country ski trails.',
    heroImage: '/official-media/wt00409-large.jpg',
    heroAlt: 'Skiing and snowboarding across Saskatchewan winter hills and Nordic trails',
    sections: [
      { heading: 'Downhill Hills & Cross-Country Networks', body: 'Visit Mission Ridge Winter Park, Table Mountain, Timber Ridge, and Duck Mountain for alpine runs, or explore groomed Nordic loops in Prince Albert National Park and Cypress Hills.' },
    ],
    relatedLinks: [
      { label: 'Explore the Sask Winter 101', to: '/campaigns/explore-sask-winter-101' },
      { label: 'Accommodations', to: '/trip-planning/experience-providers/accommodations' },
    ],
  },
  '/things-to-do/outdoor-activities/snowmobiling': {
    pathname: '/things-to-do/outdoor-activities/snowmobiling',
    eyebrow: 'Outdoor Activities',
    title: 'Snowmobiling',
    description: 'Over 10,000 km of groomed club trails linking warming shelters, boreal forests, and winter resort lodges.',
    heroImage: '/official-media/wt00499-large.jpg',
    heroAlt: 'Snowmobilers gliding along groomed Saskatchewan boreal forest trails',
    sections: [
      { heading: 'Provincial Trail System', body: 'Ride signed snowmobile corridors across Unlimited Lakes & Parkland and Northern Lights & Waterways with full trail staging and lakeside resort access.' },
    ],
    relatedLinks: [
      { label: 'Snowmobiling Passion Pursuit', to: '/get-inspired/passion-pursuits/snowmobiling' },
      { label: 'Explore the Sask Winter 101', to: '/campaigns/explore-sask-winter-101' },
    ],
  },
  '/things-to-do/outdoor-activities/snowshoeing': {
    pathname: '/things-to-do/outdoor-activities/snowshoeing',
    eyebrow: 'Outdoor Activities',
    title: 'Snowshoeing',
    description: 'Step off the beaten track onto hushed snow-covered spruce trails and starlit winter meadows.',
    heroImage: '/official-media/dji_0584-large.jpg',
    heroAlt: 'Snowshoeing across pristine winter powder trails in Saskatchewan',
    sections: [
      { heading: 'Peaceful Winter Exploration', body: 'Rent snowshoes at provincial park visitor centres and resort lodges for daytime wildlife tracking or guided lantern-lit evening walks.' },
    ],
    relatedLinks: [
      { label: 'Explore the Sask Winter 101', to: '/campaigns/explore-sask-winter-101' },
      { label: 'Provincial Parks', to: '/places-to-go/parks/provincial-parks' },
    ],
  },
  '/things-to-do/outdoor-activities/stargazing': {
    pathname: '/things-to-do/outdoor-activities/stargazing',
    eyebrow: 'Outdoor Activities',
    title: 'Stargazing',
    description: 'Witness brilliant Milky Way skies and northern aurora from designated Dark-Sky Preserves and remote lakefronts.',
    heroImage: '/official-media/jholowatuik-large.jpg',
    heroAlt: 'Stargazing beneath brilliant Saskatchewan night skies and aurora',
    sections: [
      { heading: 'Protected Night Skies', body: 'Cypress Hills and Grasslands National Park offer minimal light pollution, guided astronomy programs, and annual star parties.' },
    ],
    relatedLinks: [
      { label: 'Dark Skies Passion Pursuit', to: '/get-inspired/passion-pursuits/dark-skies' },
      { label: 'Grasslands Dark Skies Story', to: '/blog/photographing-the-darkest-skies-in-canada-at-grasslands-national-park' },
    ],
  },
  '/things-to-do/outdoor-activities/water-activities': {
    pathname: '/things-to-do/outdoor-activities/water-activities',
    eyebrow: 'Outdoor Activities',
    title: 'Water Activities',
    description: 'Boating, houseboating on Lake Diefenbaker, sailing, floating on Little Manitou Lake, and sandy northern beaches.',
    heroImage: '/official-media/oa00042-large.jpg',
    heroAlt: 'Summer water activities and boating across Saskatchewan lakes',
    sections: [
      { heading: 'Beaches, Sailing & Houseboating', body: 'Spend summer days swimming along Candle Lake’s Purple Sands, sailing on Lake Diefenbaker, or effortlessly floating in the mineral waters of Manitou Beach.' },
    ],
    relatedLinks: [
      { label: 'Outdoor Adventure Operators', to: '/trip-planning/experience-providers/outdoor-adventure' },
      { label: 'Unlimited Lakes & Parkland', to: '/places-to-go/travel-zones/unlimited-lakes-and-parkland' },
    ],
  },
  '/things-to-do/outdoor-activities/wildlife-viewing': {
    pathname: '/things-to-do/outdoor-activities/wildlife-viewing',
    eyebrow: 'Outdoor Activities',
    title: 'Wildlife Viewing',
    description: 'Observe plains bison, pronghorn, moose, elk, black-tailed prairie dogs, and migratory waterfowl across protected habitats.',
    heroImage: '/official-media/wl00021-large.jpg',
    heroAlt: 'Wildlife viewing in Saskatchewan parks and natural grasslands',
    sections: [
      { heading: 'Ethical Wildlife Encounters', body: 'Enjoy safe viewing distances along Grasslands Ecotour Scenic Drive, Prince Albert National Park’s Narrows Road, and Wanuskewin’s bison conservation pastures.' },
    ],
    relatedLinks: [
      { label: 'Birding Passion Pursuit', to: '/get-inspired/passion-pursuits/birding' },
      { label: 'National Parks', to: '/places-to-go/parks/national-parks' },
    ],
  },
  '/things-to-do/attractions-and-sightseeing/games-and-recreation': {
    pathname: '/things-to-do/attractions-and-sightseeing/games-and-recreation',
    eyebrow: 'Attractions & Sightseeing',
    title: 'Games and Recreation',
    description: 'Family fun centres, escape rooms, waterparks, indoor climbing, and entertainment venues across Saskatchewan communities.',
    heroImage: '/official-media/co00128-large.jpg',
    heroAlt: 'Family games and indoor recreation venues in Saskatchewan',
    sections: [
      { heading: 'Family Fun in Every Season', body: 'Pair outdoor adventures with indoor recreation hubs, amusement attractions, bowling, and interactive family entertainment across Saskatoon, Regina, and Moose Jaw.' },
    ],
    relatedLinks: [
      { label: 'Attractions Directory', to: '/trip-planning/experience-providers/attractions' },
      { label: 'Food & Entertainment', to: '/trip-planning/experience-providers/food-and-entertainment' },
    ],
  },
  '/things-to-do/attractions-and-sightseeing/natural-attractions': {
    pathname: '/things-to-do/attractions-and-sightseeing/natural-attractions',
    eyebrow: 'Attractions & Sightseeing',
    title: 'Natural Attractions',
    description: 'Marvel at the Athabasca Sand Dunes, Great Sand Hills, Castle Butte, Crooked Bush, and Little Manitou Lake.',
    heroImage: '/official-media/castle-butteaug-2024--11-large.jpg',
    heroAlt: 'Castle Butte rising above the Big Muddy Badlands in Saskatchewan',
    sections: [
      { heading: 'Geological Wonders of Saskatchewan', body: 'Explore active sand dune fields, prehistoric eroded buttes, ancient glacial valleys, and mineral lakes found nowhere else in Canada.' },
    ],
    relatedLinks: [
      { label: 'Living Skies & Badlands', to: '/places-to-go/travel-zones/living-skies-and-badlands' },
      { label: 'Attractions Directory', to: '/trip-planning/experience-providers/attractions' },
    ],
  },
  '/things-to-do/attractions-and-sightseeing/shopping': {
    pathname: '/things-to-do/attractions-and-sightseeing/shopping',
    eyebrow: 'Attractions & Sightseeing',
    title: 'Shopping in Saskatchewan',
    description: 'Browse independent boutiques, Indigenous artisan galleries, farmers markets, and local craft studios.',
    heroImage: '/official-media/at00160-large.jpg',
    heroAlt: 'Independent shopping districts and local boutiques in Saskatchewan',
    sections: [
      { heading: 'Local Makers & Main Streets', body: 'Discover Saskatoon’s Broadway Avenue and Riversdale, Regina’s Cathedral Village, and rural pottery and woodworking studios.' },
    ],
    relatedLinks: [
      { label: 'Shopping Directory', to: '/trip-planning/experience-providers/shopping' },
      { label: 'Art Galleries', to: '/things-to-do/arts-and-heritage/art-galleries' },
    ],
  },
  '/things-to-do/attractions-and-sightseeing/tours': {
    pathname: '/things-to-do/attractions-and-sightseeing/tours',
    eyebrow: 'Attractions & Sightseeing',
    title: 'Guided Tours',
    description: 'Join local storytellers for underground tunnel tours, Indigenous heritage walks, aurora photography trips, and culinary tastings.',
    heroImage: '/official-media/at00430-large.jpg',
    heroAlt: 'Guided sightseeing tours across Saskatchewan',
    sections: [
      { heading: 'Expert Local Guides', body: 'Explore Saskatchewan deeper with guided historical tours in Moose Jaw, guided canoe expeditions in the north, and craft brewery and food walking tours.' },
    ],
    relatedLinks: [
      { label: 'Tours & Sightseeing Directory', to: '/trip-planning/experience-providers/tours-and-sightseeing' },
      { label: 'Attractions Directory', to: '/trip-planning/experience-providers/attractions' },
    ],
  },
  '/things-to-do/arts-and-heritage/art-galleries': {
    pathname: '/things-to-do/arts-and-heritage/art-galleries',
    eyebrow: 'Arts & Heritage',
    title: 'Art Galleries',
    description: 'Experience contemporary international collections, Indigenous fine art, and community galleries across the province.',
    heroImage: '/official-media/remai-modern-large.jpg',
    heroAlt: 'Remai Modern contemporary art gallery in Saskatoon',
    sections: [
      { heading: 'Visual Arts Across Saskatchewan', body: 'Visit Remai Modern in Saskatoon, MacKenzie Art Gallery in Regina, Moose Jaw Museum & Art Gallery, and independent artist studios.' },
    ],
    relatedLinks: [
      { label: 'Attractions Directory', to: '/trip-planning/experience-providers/attractions' },
      { label: 'Shopping & Galleries', to: '/trip-planning/experience-providers/shopping' },
    ],
  },
  '/things-to-do/arts-and-heritage/museums-and-heritage-sites': {
    pathname: '/things-to-do/arts-and-heritage/museums-and-heritage-sites',
    eyebrow: 'Arts & Heritage',
    title: 'Museums & Heritage Sites',
    description: 'Walk through 6,400 years of Northern Plains history, dinosaur fossils, RCMP history, and historic Métis settlements.',
    heroImage: '/official-media/ch00478-large.jpg',
    heroAlt: 'Saskatchewan museums and historic heritage sites',
    sections: [
      { heading: 'Stories Preserved Across Time', body: 'Tour Wanuskewin Heritage Park, Royal Saskatchewan Museum (home of Scotty the T. rex), Batoche National Historic Site, and the four Western Development Museums.' },
    ],
    relatedLinks: [
      { label: 'Attractions Directory', to: '/trip-planning/experience-providers/attractions' },
      { label: 'Indigenous Experiences', to: '/get-inspired/passion-pursuits/indigenous-experiences' },
    ],
  },
  '/things-to-do/arts-and-heritage/theatre-and-performing-arts': {
    pathname: '/things-to-do/arts-and-heritage/theatre-and-performing-arts',
    eyebrow: 'Arts & Heritage',
    title: 'Theatre & Performing Arts',
    description: 'Live plays, symphony orchestras, riverside summer Shakespeare, and vibrant prairie music stages.',
    heroImage: '/official-media/ev00096-large.jpg',
    heroAlt: 'Live theatre and performing arts in Saskatchewan',
    sections: [
      { heading: 'Live Stages Year-Round', body: 'Enjoy Globe Theatre in Regina, Persephone Theatre and Shakespeare on the Saskatchewan in Saskatoon, and historic opera houses across the province.' },
    ],
    relatedLinks: [
      { label: 'Upcoming Events', to: '/trip-planning/experience-providers/events' },
      { label: 'Food & Entertainment', to: '/trip-planning/experience-providers/food-and-entertainment' },
    ],
  },
  '/things-to-do/food-and-drink/breweries-and-distilleries': {
    pathname: '/things-to-do/food-and-drink/breweries-and-distilleries',
    eyebrow: 'Food & Drink',
    title: 'Breweries & Distilleries',
    description: 'Sample grain-to-glass craft beers, small-batch prairie gins, whiskies, and ciders poured in welcoming taprooms.',
    heroImage: '/official-media/ev00080-large.jpg',
    heroAlt: 'Saskatchewan craft breweries and small-batch distilleries',
    sections: [
      { heading: 'Grain-to-Glass Craftsmanship', body: 'Built on world-renowned Saskatchewan barley, wheat, and botanicals, local taprooms and craft distilleries welcome travellers from Regina and Saskatoon to Swift Current and Lumsden.' },
    ],
    relatedLinks: [
      { label: 'Food & Entertainment Directory', to: '/trip-planning/experience-providers/food-and-entertainment' },
      { label: 'Restaurants', to: '/things-to-do/food-and-drink/restaurants' },
    ],
  },
  '/things-to-do/food-and-drink/restaurants': {
    pathname: '/things-to-do/food-and-drink/restaurants',
    eyebrow: 'Food & Drink',
    title: 'Restaurants in Saskatchewan',
    description: 'Chef-driven prairie-to-plate dining, Indigenous-inspired menus, cozy small-town cafés, and lakeside patios.',
    heroImage: '/official-media/fd00039-large.jpg',
    heroAlt: 'Saskatchewan restaurants and local culinary dining',
    sections: [
      { heading: 'A Growing Culinary Destination', body: 'Savour seasonal menus celebrating Saskatchewan bison, walleye, heirloom pulses, Saskatoon berries, and artisan sourdough across urban districts and scenic small towns.' },
    ],
    relatedLinks: [
      { label: 'Food & Entertainment Directory', to: '/trip-planning/experience-providers/food-and-entertainment' },
      { label: 'Breweries & Distilleries', to: '/things-to-do/food-and-drink/breweries-and-distilleries' },
    ],
  },
};

const PHOTO_CONTEST_GALLERY = [
  { src: '/official-media/exploresask-photo-contest-grand-prize-winner-2024.jpg', alt: 'Dragonfly resting on a stalk of wheat in Saskatchewan' },
  { src: '/official-media/tourism-saskatchewan_grasslands_astrophotography-2-large.jpg', alt: 'Astrophotography over Grasslands National Park' },
  { src: '/official-media/nistowiak-falls-milky-way-horizontal-medium.jpg', alt: 'Milky Way arching above Nistowiak Falls in northern Saskatchewan' },
  { src: '/official-media/cree-lake-lodge-39-medium.jpg', alt: 'Northern Lights glowing above Cree Lake Lodge' },
  { src: '/official-media/949a4036-large.jpg', alt: 'Mother bison and calf on the Saskatchewan prairie' },
  { src: '/official-media/oa00197-large.jpg', alt: 'Robertson Falls in northern Saskatchewan' },
  { src: '/official-media/ss00176-large.jpg', alt: 'Valley of 1,000 Devils in Grasslands National Park East Block' },
  { src: '/official-media/places-honourable-mention-large.jpg', alt: 'Prairie Lily cruising the South Saskatchewan River in Saskatoon' },
];

function useSpaLinkHandler() {
  const navigate = useNavigate();
  return (e: React.MouseEvent<HTMLDivElement>) => {
    const anchor = (e.target as HTMLElement).closest('a');
    if (!anchor) return;
    const href = anchor.getAttribute('href');
    if (href && href.startsWith('/') && !href.startsWith('//') && !href.endsWith('.xml')) {
      e.preventDefault();
      const base = SITE_CONFIG.basePath;
      const normalized =
        base && (href === base || href.startsWith(`${base}/`))
          ? href.slice(base.length) || '/'
          : href;
      navigate(normalized);
    }
  };
}

function TravelMediaOfficialView() {
  const handleRichTextClick = useSpaLinkHandler();
  const data = OFFICIAL_TRAVEL_MEDIA;
  return (
    <>
      <SeoHead
        title={data.heading}
        description="Official Tourism Saskatchewan Travel Media & Content Creators hub: curated Media Hub, story ideas, media trip support, press coverage, and media team contacts."
        pathname="/travel-media"
      />

      <section className="relative flex min-h-[340px] items-center justify-center overflow-hidden border-b border-gray-200 bg-[#003457] text-white sm:min-h-[420px] dark:border-[#1E3246]">
        <div className="absolute inset-0">
          <MediaImage src={data.heroImage} alt={data.heroAlt} loading="eager" className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-black/45 to-black/75" />
        </div>
        <div className="relative mx-auto flex max-w-4xl flex-col items-center px-4 py-14 text-center sm:px-6 lg:px-8">
          <OfficialLilyIcon className="mb-3 h-10 w-10 text-white drop-shadow" />
          <h1 className="tsask-heading-1 text-white drop-shadow">{data.heading}</h1>
          <nav aria-label="Breadcrumb" className="mt-4 text-xs font-semibold text-white/85">
            <Link to="/" className="hover:text-white hover:underline">Home</Link>
            <span className="mx-2">/</span>
            <span className="text-white">Travel Media</span>
          </nav>
        </div>
      </section>

      {/* Official TextBanner */}
      <section className="bg-white py-12 text-center sm:py-16 dark:bg-[#081018]">
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          <h2 className="font-display text-3xl font-bold text-[#003457] sm:text-4xl dark:text-white">
            {data.introHeading}
          </h2>
          <div
            className="mt-4 space-y-3 text-base leading-relaxed text-slate-700 sm:text-lg dark:text-slate-300"
            dangerouslySetInnerHTML={{ __html: data.introSubheading }}
          />
        </div>
      </section>

      {/* Official Media Hub & Media Trip Request Split Blocks */}
      <section className="bg-[#F5F7FA] py-14 dark:bg-[#0A131C]">
        <div className="mx-auto max-w-7xl space-y-10 px-4 sm:px-6 lg:px-8">
          {data.richBlocks.map((html, idx) => {
            const img = data.featureImages[idx];
            return (
              <div
                key={idx}
                className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs lg:grid lg:grid-cols-12 dark:border-[#1E3246] dark:bg-[#0D1824]"
              >
                {img && (
                  <div className={`aspect-[16/10] bg-slate-100 lg:col-span-6 lg:aspect-auto ${idx % 2 === 1 ? 'lg:order-2' : ''}`}>
                    <MediaImage src={img.src} alt={img.alt} className="h-full w-full object-cover" />
                  </div>
                )}
                <div
                  onClick={handleRichTextClick}
                  className="flex flex-col justify-center p-6 sm:p-10 lg:col-span-6 [&_a]:font-bold [&_a]:text-[#00558C] [&_a]:underline dark:[&_a]:text-[#41B6E6] [&_h2]:font-display [&_h2]:text-2xl [&_h2]:font-bold [&_h2]:text-[#003457] dark:[&_h2]:text-white [&_h3]:mt-5 [&_h3]:font-display [&_h3]:text-base [&_h3]:font-bold [&_h3]:text-slate-900 dark:[&_h3]:text-slate-100 [&_p]:mt-2.5 [&_p]:text-sm [&_p]:leading-relaxed [&_p]:text-slate-700 dark:[&_p]:text-slate-300"
                  dangerouslySetInnerHTML={{ __html: html }}
                />
              </div>
            );
          })}
        </div>
      </section>

      {/* Official Travel Media Newsletter Banner */}
      <section className="relative overflow-hidden bg-[#003457] text-white">
        <div className="absolute inset-0">
          <MediaImage src={data.newsletterBanner.image} alt={data.newsletterBanner.heading} className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#00233B]/90 via-[#00233B]/75 to-[#00233B]/50" />
        </div>
        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2 className="font-display text-3xl font-bold text-white sm:text-4xl">
              {data.newsletterBanner.heading}
            </h2>
            <div
              className="mt-4 text-base leading-relaxed text-white/90"
              dangerouslySetInnerHTML={{ __html: data.newsletterBanner.bodyHtml }}
            />
            <a
              href={data.newsletterBanner.href}
              className="mt-6 inline-flex items-center gap-2 rounded-md bg-white px-6 py-3 text-sm font-bold text-[#003457] hover:bg-[#ECF8FD]"
            >
              <span>{data.newsletterBanner.ctaText}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>
        </div>
      </section>

      {/* Official Story Ideas 5-Card Grid */}
      <section className="bg-white py-14 dark:bg-[#081018]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="font-display text-3xl font-bold text-[#003457] dark:text-white">Story Ideas</h2>
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-5">
            {data.storyIdeas.map((card) => (
              <Link
                key={card.heading}
                to={card.href}
                className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition-all hover:-translate-y-0.5 hover:shadow-lg dark:border-[#1E3246] dark:bg-[#0D1824]"
              >
                <div className="aspect-[4/3] overflow-hidden bg-slate-100">
                  <MediaImage
                    src={card.image}
                    alt={card.alt}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="flex flex-1 flex-col justify-between p-4">
                  <h3 className="font-display text-lg font-bold text-slate-900 group-hover:text-[#00558C] dark:text-white dark:group-hover:text-[#41B6E6]">
                    {card.heading}
                  </h3>
                  <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-[#00558C] dark:text-[#41B6E6]">
                    <span>{card.ctaText}</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Official Staff Profiles (Our Team) */}
      <section className="border-t border-slate-200 bg-[#F5F7FA] py-14 dark:border-[#1E3246] dark:bg-[#0A131C]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="font-display text-3xl font-bold text-[#003457] dark:text-white">Our Team</h2>
          <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-2">
            {data.staff.map((member) => (
              <div
                key={member.name}
                className="flex flex-col gap-6 rounded-2xl border border-slate-200 bg-white p-6 sm:flex-row dark:border-[#1E3246] dark:bg-[#0D1824]"
              >
                <div className="h-36 w-36 shrink-0 overflow-hidden rounded-xl bg-slate-100 sm:h-40 sm:w-40">
                  <MediaImage src={member.image} alt={member.name} className="h-full w-full object-cover" />
                </div>
                <div className="flex-1">
                  <h3 className="font-display text-xl font-bold text-[#003457] dark:text-white">{member.name}</h3>
                  <p className="mt-0.5 text-sm font-semibold text-[#00558C] dark:text-[#41B6E6]">{member.role}</p>
                  <a
                    href={`mailto:${member.email}`}
                    className="mt-1 inline-block text-xs font-semibold text-slate-600 underline hover:text-[#00558C] dark:text-slate-300"
                  >
                    {member.email}
                  </a>
                  <p className="mt-3 text-sm leading-relaxed text-slate-700 dark:text-slate-300">{member.bio}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Official "The Word on the Street" Press Coverage */}
      <section className="border-t border-slate-200 bg-white py-14 dark:border-[#1E3246] dark:bg-[#081018]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="font-display text-3xl font-bold text-[#003457] dark:text-white">
            The Word on the Street
          </h2>
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {data.pressCards.map((press) => (
              <a
                key={press.heading}
                href={press.href}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition-all hover:-translate-y-0.5 hover:shadow-lg dark:border-[#1E3246] dark:bg-[#0D1824]"
              >
                <div className="aspect-[16/10] overflow-hidden bg-slate-100">
                  <MediaImage
                    src={press.image}
                    alt={press.alt}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#00558C] dark:text-[#41B6E6]">
                      {press.publication}
                    </p>
                    <h3 className="mt-1.5 font-display text-base font-bold text-slate-900 group-hover:text-[#00558C] dark:text-white dark:group-hover:text-[#41B6E6]">
                      {press.heading}
                    </h3>
                  </div>
                  <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-[#00558C] dark:text-[#41B6E6]">
                    <span>{press.ctaText}</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </div>
              </a>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

function TravelTradeOfficialView() {
  const handleRichTextClick = useSpaLinkHandler();
  const data = OFFICIAL_TRAVEL_TRADE;
  return (
    <>
      <SeoHead
        title={data.heading}
        description="Official Tourism Saskatchewan Travel Trade hub for tour operators, travel advisors, receptive operators, and product managers."
        pathname="/travel-trade"
      />

      <section className="relative flex min-h-[340px] items-center justify-center overflow-hidden border-b border-gray-200 bg-[#003457] text-white sm:min-h-[420px] dark:border-[#1E3246]">
        <div className="absolute inset-0">
          <MediaImage src={data.heroImage} alt={data.heroAlt} loading="eager" className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-black/45 to-black/75" />
        </div>
        <div className="relative mx-auto flex max-w-4xl flex-col items-center px-4 py-14 text-center sm:px-6 lg:px-8">
          <OfficialLilyIcon className="mb-3 h-10 w-10 text-white drop-shadow" />
          <h1 className="tsask-heading-1 text-white drop-shadow">{data.heading}</h1>
          <nav aria-label="Breadcrumb" className="mt-4 text-xs font-semibold text-white/85">
            <Link to="/" className="hover:text-white hover:underline">Home</Link>
            <span className="mx-2">/</span>
            <span className="text-white">Travel Trade</span>
          </nav>
        </div>
      </section>

      <section className="bg-white py-12 text-center sm:py-16 dark:bg-[#081018]">
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          <h2 className="font-display text-3xl font-bold text-[#003457] sm:text-4xl dark:text-white">
            {data.introHeading}
          </h2>
          <div
            className="mt-4 text-base leading-relaxed text-slate-700 sm:text-lg dark:text-slate-300"
            dangerouslySetInnerHTML={{ __html: data.introSubheading }}
          />
        </div>
      </section>

      {/* Official Split Banners */}
      <section className="bg-[#F5F7FA] py-14 dark:bg-[#0A131C]">
        <div className="mx-auto max-w-7xl space-y-10 px-4 sm:px-6 lg:px-8">
          {data.splitBanners.map((banner, idx) => (
            <div
              key={banner.heading}
              className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs lg:grid lg:grid-cols-12 dark:border-[#1E3246] dark:bg-[#0D1824]"
            >
              <div className={`aspect-[16/10] bg-slate-100 lg:col-span-6 lg:aspect-auto ${idx % 2 === 1 ? 'lg:order-2' : ''}`}>
                <MediaImage src={banner.image} alt={banner.alt} className="h-full w-full object-cover" />
              </div>
              <div className="flex flex-col justify-center p-6 sm:p-10 lg:col-span-6">
                <h2 className="font-display text-2xl font-bold text-[#003457] sm:text-3xl dark:text-white">
                  {banner.heading}
                </h2>
                <div
                  onClick={handleRichTextClick}
                  className="mt-4 text-sm leading-relaxed text-slate-700 sm:text-base dark:text-slate-300 [&_a]:font-bold [&_a]:text-[#00558C] [&_a]:underline dark:[&_a]:text-[#41B6E6]"
                  dangerouslySetInnerHTML={{ __html: banner.bodyHtml }}
                />
                <div className="mt-6">
                  {banner.external ? (
                    <a
                      href={banner.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-md bg-[#00558C] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#003457] dark:bg-[#41B6E6] dark:text-slate-950"
                    >
                      <span>{banner.ctaText}</span>
                      <ExternalLink className="h-4 w-4" aria-hidden="true" />
                    </a>
                  ) : (
                    <Link
                      to={banner.href}
                      className="inline-flex items-center gap-1.5 rounded-md bg-[#00558C] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#003457] dark:bg-[#41B6E6] dark:text-slate-950"
                    >
                      <span>{banner.ctaText}</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Official Travel Trade Staff Profiles */}
      <section className="border-t border-slate-200 bg-white py-14 dark:border-[#1E3246] dark:bg-[#081018]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="font-display text-3xl font-bold text-[#003457] dark:text-white">Our Team</h2>
          <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-2">
            {data.staff.map((member) => (
              <div
                key={member.name}
                className="flex flex-col gap-6 rounded-2xl border border-slate-200 bg-[#F5F7FA] p-6 sm:flex-row dark:border-[#1E3246] dark:bg-[#0D1824]"
              >
                <div className="h-36 w-36 shrink-0 overflow-hidden rounded-xl bg-slate-100 sm:h-40 sm:w-40">
                  <MediaImage src={member.image} alt={member.name} className="h-full w-full object-cover" />
                </div>
                <div className="flex-1">
                  <h3 className="font-display text-xl font-bold text-[#003457] dark:text-white">{member.name}</h3>
                  <p className="mt-0.5 text-sm font-semibold text-[#00558C] dark:text-[#41B6E6]">{member.role}</p>
                  <a
                    href={`mailto:${member.email}`}
                    className="mt-1 inline-block text-xs font-semibold text-slate-600 underline hover:text-[#00558C] dark:text-slate-300"
                  >
                    {member.email}
                  </a>
                  <p className="mt-3 text-sm leading-relaxed text-slate-700 dark:text-slate-300">{member.bio}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

function PhotoContestOfficialView() {
  const handleRichTextClick = useSpaLinkHandler();
  const data = OFFICIAL_PHOTO_CONTEST;
  return (
    <>
      <SeoHead
        title="ExploreSask Photo Contest"
        description="Official ExploreSask Photo Contest categories, prizes, and photography gallery celebrating Saskatchewan landscapes, wildlife, winter, and communities."
        pathname="/photo-contest"
      />

      <section className="relative flex min-h-[340px] items-center justify-center overflow-hidden border-b border-gray-200 bg-[#003457] text-white sm:min-h-[420px] dark:border-[#1E3246]">
        <div className="absolute inset-0">
          <MediaImage src={data.heroImage} alt={data.heroAlt} loading="eager" className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-black/40 to-black/70" />
        </div>
        <div className="relative mx-auto flex max-w-4xl flex-col items-center px-4 py-14 text-center sm:px-6 lg:px-8">
          <OfficialLilyIcon className="mb-3 h-10 w-10 text-white drop-shadow" />
          <h1 className="tsask-heading-1 text-white drop-shadow">{data.heading.trim()}</h1>
          <nav aria-label="Breadcrumb" className="mt-4 text-xs font-semibold text-white/85">
            <Link to="/" className="hover:text-white hover:underline">Home</Link>
            <span className="mx-2">/</span>
            <span className="text-white">Photo Contest</span>
          </nav>
        </div>
      </section>

      <section className="bg-white py-12 sm:py-16 dark:bg-[#081018]">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div
            onClick={handleRichTextClick}
            className="ts-prose text-slate-800 dark:text-slate-200 [&_a]:font-bold [&_a]:text-[#00558C] [&_a]:underline dark:[&_a]:text-[#41B6E6] [&_h1]:mb-4 [&_h1]:font-display [&_h1]:text-3xl [&_h1]:font-bold [&_h1]:text-[#003457] dark:[&_h1]:text-white [&_h3]:mb-2 [&_h3]:mt-8 [&_h3]:font-display [&_h3]:text-xl [&_h3]:font-bold [&_h3]:text-[#003457] dark:[&_h3]:text-white [&_p]:mb-4 [&_p]:leading-relaxed [&_ul]:mb-5 [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-6"
            dangerouslySetInnerHTML={{ __html: data.bodyHtml }}
          />
        </div>
      </section>

      {/* #ExploreSask Official Photo Showcase */}
      <section className="border-t border-slate-200 bg-[#F5F7FA] py-14 dark:border-[#1E3246] dark:bg-[#0A131C]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col items-start justify-between gap-2 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#00558C] dark:text-[#41B6E6]">
                #ExploreSask Gallery
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold text-[#003457] sm:text-3xl dark:text-white">
                Captured Across Saskatchewan
              </h2>
            </div>
            <Link to="/blog" className="text-sm font-semibold text-[#00558C] hover:underline dark:text-[#41B6E6]">
              Explore Sask Stories &rarr;
            </Link>
          </div>
          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {PHOTO_CONTEST_GALLERY.map((photo) => (
              <figure
                key={photo.src}
                className="group overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-[#1E3246] dark:bg-[#0D1824]"
              >
                <div className="aspect-[4/3] overflow-hidden bg-slate-100">
                  <MediaImage
                    src={photo.src}
                    alt={photo.alt}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
                <figcaption className="px-3.5 py-2.5 text-xs text-slate-600 dark:text-slate-300">
                  {photo.alt}
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

function ExploreLivingSkiesOfficialView() {
  const data = OFFICIAL_EXPLORE_LIVING_SKIES;
  return (
    <>
      <SeoHead
        title="Explore our Living Skies"
        description="Explore Living Skies in Saskatchewan: Dark-Sky Preserves, astrophotography, northern lights, birding, unique accommodations, and travel offers."
        pathname="/explore-living-skies"
      />

      <section className="relative flex min-h-[380px] items-center justify-center overflow-hidden border-b border-gray-200 bg-[#003457] text-white sm:min-h-[460px] dark:border-[#1E3246]">
        <div className="absolute inset-0">
          <MediaImage src={data.heroImage} alt={data.heroAlt} loading="eager" className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-black/45 to-black/75" />
        </div>
        <div className="relative mx-auto flex max-w-4xl flex-col items-center px-4 py-16 text-center sm:px-6 lg:px-8">
          <OfficialLilyIcon className="mb-3 h-10 w-10 text-white drop-shadow" />
          <h1 className="tsask-heading-1 text-white drop-shadow">{data.heading}</h1>
          <div
            className="mt-3 text-lg font-medium text-[#A5DCF4] sm:text-xl"
            dangerouslySetInnerHTML={{ __html: data.subheading }}
          />
        </div>
      </section>

      {/* Official TextBanner */}
      <section className="bg-white py-14 text-center dark:bg-[#081018]">
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          <h2 className="font-display text-3xl font-bold text-[#003457] sm:text-4xl dark:text-white">
            {data.introHeading}
          </h2>
          <div
            className="mt-5 space-y-4 text-base leading-relaxed text-slate-700 sm:text-lg dark:text-slate-300"
            dangerouslySetInnerHTML={{ __html: data.introSubheading }}
          />
        </div>
      </section>

      {/* Official ContentBanner: Find Unique Accommodations */}
      <section className="relative overflow-hidden bg-[#003457] text-white">
        <div className="absolute inset-0">
          <MediaImage src={data.contentBanner.image} alt={data.contentBanner.heading} className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#001F35]/90 via-[#001F35]/70 to-black/30" />
        </div>
        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="max-w-xl">
            <h2 className="font-display text-3xl font-bold text-white sm:text-4xl">{data.contentBanner.heading}</h2>
            <div
              className="mt-4 space-y-3 text-base leading-relaxed text-white/90"
              dangerouslySetInnerHTML={{ __html: data.contentBanner.bodyHtml }}
            />
            <Link
              to="/trip-planning/experience-providers/accommodations"
              className="mt-6 inline-flex items-center gap-2 rounded-md bg-white px-6 py-3 text-sm font-bold text-[#003457] hover:bg-[#ECF8FD]"
            >
              <span>Browse Accommodations</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {/* Official 6 Living Skies Inspiration Cards */}
      <section className="bg-white py-14 dark:bg-[#081018]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="font-display text-3xl font-bold text-[#003457] dark:text-white">Get Inspired</h2>
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {data.cards.map((card) => (
              <Link
                key={card.heading}
                to={card.href}
                className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition-all hover:-translate-y-0.5 hover:shadow-lg dark:border-[#1E3246] dark:bg-[#0D1824]"
              >
                <div className="aspect-[16/10] overflow-hidden bg-slate-100">
                  <MediaImage
                    src={card.image}
                    alt={card.alt}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="flex flex-1 flex-col justify-between p-5">
                  <h3 className="font-display text-xl font-bold text-slate-900 group-hover:text-[#00558C] dark:text-white dark:group-hover:text-[#41B6E6]">
                    {card.heading}
                  </h3>
                  <span className="mt-3 inline-flex items-center gap-1 text-sm font-bold text-[#00558C] dark:text-[#41B6E6]">
                    <span>{card.ctaText}</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Official SplitBanner: Travel Offers */}
      <section className="bg-[#F5F7FA] py-14 dark:bg-[#0A131C]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs lg:grid lg:grid-cols-12 dark:border-[#1E3246] dark:bg-[#0D1824]">
            <div className="aspect-[16/10] bg-slate-100 lg:col-span-6 lg:aspect-auto">
              <MediaImage src={data.splitBanner.image} alt={data.splitBanner.heading} className="h-full w-full object-cover" />
            </div>
            <div className="flex flex-col justify-center p-6 sm:p-10 lg:col-span-6">
              <h2 className="font-display text-2xl font-bold text-[#003457] sm:text-3xl dark:text-white">
                {data.splitBanner.heading}
              </h2>
              <div
                className="mt-4 text-base leading-relaxed text-slate-700 dark:text-slate-300"
                dangerouslySetInnerHTML={{ __html: data.splitBanner.bodyHtml }}
              />
              <div className="mt-6">
                <Link
                  to={data.splitBanner.href}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#00558C] px-6 py-3 text-sm font-bold text-white hover:bg-[#003457] dark:bg-[#41B6E6] dark:text-slate-950"
                >
                  <span>{data.splitBanner.ctaText}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Official 4 Travel Zones Spotlight Banner */}
      <section className="relative overflow-hidden bg-[#001F35] py-16 text-white">
        <div className="absolute inset-0">
          <MediaImage src={data.zoneBanner.backgroundImage} alt={data.zoneBanner.heading} className="h-full w-full object-cover opacity-35" />
          <div className="absolute inset-0 bg-gradient-to-b from-[#001F35]/80 via-[#001F35]/70 to-[#001F35]/90" />
        </div>
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h2 className="font-display text-3xl font-bold text-white sm:text-4xl">{data.zoneBanner.heading}</h2>
            <p className="mt-2 text-base text-[#A5DCF4]">{data.zoneBanner.subheading}</p>
          </div>
          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {data.spotlightZones.map((zone) => (
              <Link
                key={zone.heading}
                to={zone.href}
                className="group relative flex min-h-[280px] items-end overflow-hidden rounded-2xl bg-[#003457] p-5 shadow-md"
              >
                <MediaImage
                  src={zone.image}
                  alt={zone.alt}
                  className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
                <div className="relative">
                  <h3 className="font-display text-xl font-bold text-white">{zone.heading}</h3>
                  <span className="mt-2 inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-[#A5DCF4]">
                    <span>{zone.ctaText}</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

const HUB_SUBCATEGORY_CARDS: Record<
  string,
  Array<{ title: string; description: string; href: string; imageUrl: string }>
> = {
  '/things-to-do/outdoor-activities': [
    { title: 'Camping', description: 'National, provincial, regional, and lakeside campgrounds across all four travel zones.', href: '/things-to-do/outdoor-activities/camping', imageUrl: '/official-media/pp00004-large.jpg' },
    { title: 'Hiking', description: 'Prairie badlands trails, cypress ridges, river valleys, and boreal forest loops.', href: '/things-to-do/outdoor-activities/hiking', imageUrl: '/official-media/oa02960-large.jpg' },
    { title: 'Canoe & Paddling', description: 'Explore 100,000 lakes and historic Churchill River Canadian Shield waterways.', href: '/things-to-do/outdoor-activities/canoe-and-paddling', imageUrl: '/official-media/zone-northern-lights-waterways.jpg' },
    { title: 'Golf', description: 'Over 200 courses ranging from boreal resort fairways to rolling valley greens.', href: '/things-to-do/outdoor-activities/golf', imageUrl: '/official-media/zone-unlimited-lakes-parkland.jpg' },
    { title: 'Birdwatching', description: 'Prime Central Flyway wetlands, Quill Lakes, Chaplin Lake, and Last Mountain Lake.', href: '/things-to-do/outdoor-activities/birdwatching', imageUrl: '/official-media/zone-living-skies-badlands.jpg' },
    { title: 'Stargazing', description: 'Cypress Hills and Grasslands Dark-Sky Preserves plus northern aurora skies.', href: '/things-to-do/outdoor-activities/stargazing', imageUrl: '/official-media/tourism-saskatchewan_grasslands_astrophotography-2-large.jpg' },
    { title: 'Wildlife Viewing', description: 'Spot plains bison, moose, elk, bighorn sheep, and black-tailed prairie dogs.', href: '/things-to-do/outdoor-activities/wildlife-viewing', imageUrl: '/official-media/zone-living-skies-badlands.jpg' },
    { title: 'Snowmobiling', description: 'Over 10,000 kilometres of signed and groomed provincial winter trails.', href: '/things-to-do/outdoor-activities/snowmobiling', imageUrl: '/official-media/pemiska-winter-2027.png' },
    { title: 'Biking', description: 'Riverfront paths, gravel cycling routes, and mountain bike trail parks.', href: '/things-to-do/outdoor-activities/biking', imageUrl: '/official-media/screenshot-2025-02-19-at-43305-pm.png' },
  ],
  '/things-to-do/attractions-and-sightseeing': [
    { title: 'Natural Attractions', description: 'Great Sand Hills, Cypress Hills Conglomerate Cliffs, Crooked Bush, and Athabasca Sand Dunes.', href: '/things-to-do/attractions-and-sightseeing/natural-attractions', imageUrl: '/official-media/zone-living-skies-badlands.jpg' },
    { title: 'Guided Tours', description: 'Walking tours, riverboat cruises, Indigenous cultural tours, and tasting excursions.', href: '/things-to-do/attractions-and-sightseeing/tours', imageUrl: '/official-media/ch00586-large.jpg' },
    { title: 'Shopping & Markets', description: 'Saskatchewan-made artisans, prairie boutiques, galleries, and farmers markets.', href: '/things-to-do/attractions-and-sightseeing/shopping', imageUrl: '/official-media/zone-prairie-life-city-lights.jpg' },
    { title: 'Games & Recreation', description: 'Family fun centres, escape rooms, waterparks, and interactive attractions.', href: '/things-to-do/attractions-and-sightseeing/games-and-recreation', imageUrl: '/official-media/at00043-large.jpg' },
  ],
  '/things-to-do/arts-and-heritage': [
    { title: 'Art Galleries', description: 'Remai Modern, MacKenzie Art Gallery, and community galleries across the province.', href: '/things-to-do/arts-and-heritage/art-galleries', imageUrl: '/official-media/zone-prairie-life-city-lights.jpg' },
    { title: 'Museums & Heritage Sites', description: 'Royal Saskatchewan Museum, Wanuskewin, Batoche, RCMP Heritage Centre, and WDM.', href: '/things-to-do/arts-and-heritage/museums-and-heritage-sites', imageUrl: '/official-media/rcmp-2019-0010-large.jpg' },
    { title: 'Theatre & Performing Arts', description: 'Live music halls, summer Shakespeare, symphonies, and regional playhouses.', href: '/things-to-do/arts-and-heritage/theatre-and-performing-arts', imageUrl: '/official-media/ch00586-large.jpg' },
  ],
  '/things-to-do/food-and-drink': [
    { title: 'Restaurants', description: 'Prairie-to-plate chefs, Indigenous culinary kitchens, and beloved local diners.', href: '/things-to-do/food-and-drink/restaurants', imageUrl: '/official-media/zone-prairie-life-city-lights.jpg' },
    { title: 'Breweries & Distilleries', description: 'Craft taprooms, estate fruit wineries, and small-batch Saskatchewan grain distilleries.', href: '/things-to-do/food-and-drink/breweries-and-distilleries', imageUrl: '/official-media/homepage-banner-winter2.jpg' },
    { title: 'Food & Entertainment Directory', description: 'Search and filter operator listings for dining, pubs, breweries, and live entertainment.', href: '/trip-planning/experience-providers/food-and-entertainment', imageUrl: '/official-media/ch00586-large.jpg' },
  ],
  '/places-to-go/parks/regional-parks': [
    { title: 'Camping Operators', description: 'Browse regional, provincial, municipal, and lakeside campground listings across Saskatchewan.', href: '/trip-planning/experience-providers/camping', imageUrl: '/official-media/regional-parks-summer-box.jpg' },
    { title: 'Provincial Parks', description: 'Explore more than 35 provincial parks with Camp-Easy stays and four-season trails.', href: '/places-to-go/parks/provincial-parks', imageUrl: '/official-media/pp00004-large.jpg' },
    { title: 'National Parks', description: 'Discover Grasslands National Park and Prince Albert National Park.', href: '/places-to-go/parks/national-parks', imageUrl: '/official-media/tourism-saskatchewan_grasslands_astrophotography-2-large.jpg' },
  ],
  '/trip-planning/visitor-info/visitor-centres': [
    { title: 'Know Before You Go', description: 'Essential tips on time zones, road distances, park passes, and seasonal planning.', href: '/trip-planning/visitor-info/know-before-you-go', imageUrl: '/official-media/co00348-large.jpg' },
    { title: 'Maps & Travel Guides', description: 'Highway maps, interactive zone maps, and digital visitor guides.', href: '/trip-planning/visitor-info/maps-and-guides', imageUrl: '/official-media/oa00329-small.jpg' },
    { title: 'Contact Tourism Saskatchewan', description: 'Reach our travel counsellors directly at 1-877-237-2273 or by online inquiry.', href: '/contact-us', imageUrl: '/official-media/np00146-small.jpg' },
  ],
  '/videos': [
    { title: 'Explore our Living Skies', description: 'Experience dramatic prairie sunrises, storm light, and northern aurora ribbons.', href: '/explore-living-skies', imageUrl: '/official-media/dark-skies-photography-saskatchewan1.png' },
    { title: 'Explore the Sask Winter 101', description: 'See 101 signature winter adventures from ice fishing to snowshoeing and thermal spas.', href: '/campaigns/explore-sask-winter-101', imageUrl: '/official-media/pemiska-winter-2027.png' },
    { title: 'Northern Lights & Waterways', description: 'Journey into Saskatchewan’s Canadian Shield lakes, waterfalls, and boreal wilderness.', href: '/places-to-go/travel-zones/northern-lights-and-waterways', imageUrl: '/official-media/zone-northern-lights-waterways.jpg' },
    { title: 'Living Skies & Badlands', description: 'Discover Grasslands National Park, Great Sand Hills, and Cypress Hills Dark-Sky Preserve.', href: '/places-to-go/travel-zones/living-skies-and-badlands', imageUrl: '/official-media/zone-living-skies-badlands.jpg' },
    { title: 'Unlimited Lakes & Parkland', description: 'Explore Waskesiu Lake, boreal resort golf, and forest paddling corridors.', href: '/places-to-go/travel-zones/unlimited-lakes-and-parkland', imageUrl: '/official-media/zone-unlimited-lakes-parkland.jpg' },
    { title: 'Prairie Life & City Lights', description: 'Vibrant festivals, museums, river valleys, and culinary scenes in Regina and Saskatoon.', href: '/places-to-go/travel-zones/prairie-life-and-city-lights', imageUrl: '/official-media/zone-prairie-life-city-lights.jpg' },
  ],
};

export function CategoryGuidePage({ pageKey }: { pageKey: keyof typeof GUIDE_PAGES }) {
  const location = useLocation();
  const handleRichTextClick = useSpaLinkHandler();
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const normalizedPath = location.pathname.replace(/\/+$/, '') || '/';

  const cfg = SUBCATEGORY_OVERRIDES[normalizedPath] || GUIDE_PAGES[pageKey];
  const hubCards = HUB_SUBCATEGORY_CARDS[normalizedPath] || [];

  // Primary exact-fidelity renderer using live-hydrated official Tourism Saskatchewan page sections
  // (Photos, Two-Column Galleries, YouTube Videos, Featured Operators, Split Banners, FAQs, CrowdRiff Galleries)
  const fullOfficialPage = OFFICIAL_FULL_PAGES[normalizedPath];
  if (fullOfficialPage) {
    const extraHubSection =
      hubCards.length > 0 ? (
        <section className="border-t border-slate-200 bg-white py-12 sm:py-16 dark:border-[#1E3246] dark:bg-[#081018]">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <h2 className="font-display text-2xl font-bold text-[#003457] sm:text-3xl dark:text-white">
              Explore {fullOfficialPage.heroHeading || cfg.title}
            </h2>
            <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {hubCards.map((hc) => (
                <Link
                  key={hc.href}
                  to={hc.href}
                  className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs transition-all hover:border-[#00558C] hover:shadow-md dark:border-[#1E3246] dark:bg-[#0D1824]"
                >
                  <div className="aspect-[16/10] overflow-hidden bg-slate-100">
                    <MediaImage
                      src={hc.imageUrl}
                      alt={hc.title}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <h3 className="font-display text-lg font-bold text-[#003457] group-hover:text-[#00558C] dark:text-white dark:group-hover:text-[#41B6E6]">
                      {hc.title}
                    </h3>
                    <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                      {hc.description}
                    </p>
                    <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-[#00558C] dark:text-[#41B6E6]">
                      <span>Explore</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      ) : null;

    return (
      <OfficialFullPageRenderer
        page={fullOfficialPage}
        eyebrow={cfg?.eyebrow}
        fallbackDescription={cfg?.description}
        extraSectionsAfter={extraHubSection}
      />
    );
  }

  if (pageKey === 'travel-media') return <TravelMediaOfficialView />;
  if (pageKey === 'travel-trade') return <TravelTradeOfficialView />;
  if (pageKey === 'photo-contest') return <PhotoContestOfficialView />;
  if (pageKey === 'explore-living-skies') return <ExploreLivingSkiesOfficialView />;

  const official = OFFICIAL_GUIDE_PAGES[normalizedPath] || OFFICIAL_GUIDE_PAGES[cfg.pathname];

  const heroTitle = official?.heroHeading || cfg.title;
  const heroSubtitle = official?.heroSubheading || official?.metaDescription || cfg.description;
  const heroImage = official?.heroImage || cfg.heroImage;
  const heroAlt = official?.heroAlt || cfg.heroAlt;

  const hasHydratedContent =
    Boolean(official) &&
    (Boolean(official.introHtml) ||
      official.splitBanners.length > 0 ||
      official.contentBanners.length > 0 ||
      official.richBlocks.length > 0 ||
      official.cards.length > 0 ||
      official.accordions.length > 0);

  return (
    <>
      <SeoHead title={heroTitle} description={heroSubtitle} pathname={cfg.pathname} />

      {/* Full-Bleed Official Tourism Saskatchewan Hero Banner */}
      <section className="relative flex min-h-[340px] items-center justify-center overflow-hidden border-b border-slate-200 bg-[#003457] text-white sm:min-h-[430px] dark:border-[#1E3246]">
        <div className="absolute inset-0">
          <MediaImage src={heroImage} alt={heroAlt} loading="eager" className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-b from-black/45 via-black/40 to-black/70" />
        </div>
        <div className="relative mx-auto flex max-w-4xl flex-col items-center px-4 py-14 text-center sm:px-6 lg:px-8">
          <OfficialLilyIcon className="mb-3 h-10 w-10 text-white drop-shadow" />
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#A5DCF4]">{cfg.eyebrow}</p>
          <h1 className="tsask-heading-1 mt-2 text-white drop-shadow">{heroTitle}</h1>
          {heroSubtitle && (
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/90 sm:text-base">{heroSubtitle}</p>
          )}
          <nav aria-label="Breadcrumb" className="mt-5 text-xs font-semibold text-white/85">
            <Link to="/" className="hover:text-white hover:underline">Home</Link>
            <span className="mx-2">/</span>
            <span>{cfg.eyebrow}</span>
            <span className="mx-2">/</span>
            <span className="text-white">{heroTitle}</span>
          </nav>
        </div>
      </section>

      {/* Official Intro TextBanner */}
      {(official?.introHeading || official?.introHtml) && (
        <section className="bg-white py-12 text-center sm:py-16 dark:bg-[#081018]">
          <div className="mx-auto max-w-3xl px-4 sm:px-6">
            {official.introHeading && (
              <h2 className="font-display text-3xl font-bold text-[#003457] sm:text-4xl dark:text-white">
                {official.introHeading}
              </h2>
            )}
            {official.introHtml && (
              <div
                onClick={handleRichTextClick}
                className="mt-4 space-y-3 text-base leading-relaxed text-slate-700 sm:text-lg dark:text-slate-300 [&_a]:font-semibold [&_a]:text-[#00558C] [&_a]:underline dark:[&_a]:text-[#41B6E6]"
                dangerouslySetInnerHTML={{ __html: official.introHtml }}
              />
            )}
          </div>
        </section>
      )}

      {/* Official Split Banners (Alternating 50/50 Photo & Copy) */}
      {official && official.splitBanners.length > 0 && (
        <section className="bg-[#F5F7FA] py-12 sm:py-16 dark:bg-[#0A131C]">
          <div className="mx-auto max-w-7xl space-y-10 px-4 sm:px-6 lg:px-8">
            {official.splitBanners.map((banner, idx) => (
              <div
                key={`${banner.heading}-${idx}`}
                className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs lg:grid lg:grid-cols-12 dark:border-[#1E3246] dark:bg-[#0D1824]"
              >
                {banner.imageUrl && (
                  <div className={`aspect-[16/10] bg-slate-100 lg:col-span-6 lg:aspect-auto ${idx % 2 === 1 ? 'lg:order-2' : ''}`}>
                    <MediaImage src={banner.imageUrl} alt={banner.imageAlt || banner.heading} className="h-full w-full object-cover" />
                  </div>
                )}
                <div className={`flex flex-col justify-center p-6 sm:p-10 ${banner.imageUrl ? 'lg:col-span-6' : 'lg:col-span-12'}`}>
                  {banner.heading && (
                    <h2 className="font-display text-2xl font-bold text-[#003457] sm:text-3xl dark:text-white">
                      {banner.heading}
                    </h2>
                  )}
                  {banner.bodyHtml && (
                    <div
                      onClick={handleRichTextClick}
                      className="mt-4 space-y-3 text-sm leading-relaxed text-slate-700 sm:text-base dark:text-slate-300 [&_a]:font-semibold [&_a]:text-[#00558C] [&_a]:underline dark:[&_a]:text-[#41B6E6] [&_ul]:list-disc [&_ul]:pl-5"
                      dangerouslySetInnerHTML={{ __html: banner.bodyHtml }}
                    />
                  )}
                  {banner.ctaLabel && banner.ctaUrl && (
                    <div className="mt-6">
                      {banner.ctaUrl.startsWith('http') ? (
                        <a
                          href={banner.ctaUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-md bg-[#00558C] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#003457]"
                        >
                          <span>{banner.ctaLabel}</span>
                          <ExternalLink className="h-4 w-4" aria-hidden="true" />
                        </a>
                      ) : (
                        <Link
                          to={banner.ctaUrl}
                          className="inline-flex items-center gap-1.5 rounded-md bg-[#00558C] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#003457]"
                        >
                          <span>{banner.ctaLabel}</span>
                          <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </Link>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Official Content Banners (Full-Width Photo Feature Banners) */}
      {official && official.contentBanners.length > 0 && (
        <section className="space-y-8 bg-white py-10 dark:bg-[#081018]">
          <div className="mx-auto max-w-7xl space-y-8 px-4 sm:px-6 lg:px-8">
            {official.contentBanners.map((banner, idx) => (
              <div
                key={`${banner.heading}-${idx}`}
                className="relative overflow-hidden rounded-2xl bg-[#003457] text-white shadow-sm"
              >
                {banner.imageUrl && (
                  <div className="absolute inset-0">
                    <MediaImage src={banner.imageUrl} alt={banner.imageAlt || banner.heading} className="h-full w-full object-cover" />
                    <div className="absolute inset-0 bg-gradient-to-r from-[#00233B]/92 via-[#00233B]/75 to-[#00233B]/40" />
                  </div>
                )}
                <div className="relative max-w-2xl px-6 py-12 sm:px-12 sm:py-16">
                  {banner.heading && (
                    <h2 className="font-display text-2xl font-bold text-white sm:text-3xl">{banner.heading}</h2>
                  )}
                  {banner.bodyHtml && (
                    <div
                      onClick={handleRichTextClick}
                      className="mt-4 space-y-2.5 text-sm leading-relaxed text-white/90 sm:text-base [&_a]:font-bold [&_a]:text-[#A5DCF4] [&_a]:underline"
                      dangerouslySetInnerHTML={{ __html: banner.bodyHtml }}
                    />
                  )}
                  {banner.ctaLabel && banner.ctaUrl && (
                    <div className="mt-6">
                      {banner.ctaUrl.startsWith('http') ? (
                        <a
                          href={banner.ctaUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 rounded-md bg-white px-5 py-2.5 text-sm font-bold text-[#003457] hover:bg-[#ECF8FD]"
                        >
                          <span>{banner.ctaLabel}</span>
                          <ExternalLink className="h-4 w-4" aria-hidden="true" />
                        </a>
                      ) : (
                        <Link
                          to={banner.ctaUrl}
                          className="inline-flex items-center gap-2 rounded-md bg-white px-5 py-2.5 text-sm font-bold text-[#003457] hover:bg-[#ECF8FD]"
                        >
                          <span>{banner.ctaLabel}</span>
                          <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </Link>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Official Rich Editorial Content Blocks (Visitor Info, Getting Here, Accessibility, Passion Pursuits) */}
      {official && official.richBlocks.length > 0 && (
        <section className="bg-white py-10 sm:py-14 dark:bg-[#081018]">
          <div className="mx-auto max-w-4xl space-y-8 px-4 sm:px-6 lg:px-8">
            {official.richBlocks.map((block, idx) => (
              <div
                key={idx}
                className="rounded-2xl border border-slate-200/90 bg-white p-6 sm:p-8 shadow-[0_2px_10px_rgba(0,0,0,0.03)] dark:border-[#1E3246] dark:bg-[#0D1824]"
              >
                {block.heading && (
                  <h2 className="font-display text-2xl font-bold text-[#003457] dark:text-white mb-3">
                    {block.heading}
                  </h2>
                )}
                <div
                  onClick={handleRichTextClick}
                  className="prose prose-slate max-w-none dark:prose-invert prose-headings:font-display prose-headings:text-[#003457] dark:prose-headings:text-white prose-a:text-[#00558C] dark:prose-a:text-[#41B6E6] prose-img:rounded-xl prose-img:w-full prose-img:max-h-[440px] prose-img:object-cover"
                  dangerouslySetInnerHTML={{ __html: block.bodyHtml }}
                />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Official Photo Cards Grid (from tourismsaskatchewan.com) */}
      {official && official.cards.length > 0 && (
        <section className="border-t border-slate-200 bg-[#F5F7FA] py-12 sm:py-16 dark:border-[#1E3246] dark:bg-[#0A131C]">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <h2 className="font-display text-2xl font-bold text-[#003457] sm:text-3xl dark:text-white">
              Featured Highlights &amp; Guides
            </h2>
            <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {official.cards.map((card, idx) => {
                const isExt = card.href.startsWith('http');
                const inner = (
                  <>
                    {card.imageUrl && (
                      <div className="aspect-[16/10] overflow-hidden bg-slate-100 dark:bg-slate-800">
                        <MediaImage
                          src={card.imageUrl}
                          alt={card.imageAlt || card.title}
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      </div>
                    )}
                    <div className="flex flex-1 flex-col p-5">
                      <h3 className="font-display text-lg font-bold text-slate-900 group-hover:text-[#00558C] dark:text-white dark:group-hover:text-[#41B6E6]">
                        {card.title}
                      </h3>
                      {card.description && (
                        <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300 line-clamp-3">
                          {card.description}
                        </p>
                      )}
                      {card.href && (
                        <span className="mt-auto pt-4 inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-[#00558C] dark:text-[#41B6E6]">
                          <span>{card.ctaLabel || 'Explore'}</span>
                          {isExt ? <ExternalLink className="h-3.5 w-3.5" /> : <ArrowRight className="h-3.5 w-3.5" />}
                        </span>
                      )}
                    </div>
                  </>
                );
                if (card.href && isExt) {
                  return (
                    <a
                      key={`${card.title}-${idx}`}
                      href={card.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs transition-all hover:-translate-y-0.5 hover:shadow-md dark:border-[#1E3246] dark:bg-[#0D1824]"
                    >
                      {inner}
                    </a>
                  );
                }
                if (card.href) {
                  return (
                    <Link
                      key={`${card.title}-${idx}`}
                      to={card.href}
                      className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs transition-all hover:-translate-y-0.5 hover:shadow-md dark:border-[#1E3246] dark:bg-[#0D1824]"
                    >
                      {inner}
                    </Link>
                  );
                }
                return (
                  <div
                    key={`${card.title}-${idx}`}
                    className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs dark:border-[#1E3246] dark:bg-[#0D1824]"
                  >
                    {inner}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Official Interactive FAQ Accordions (AccordionDrawer) */}
      {official && official.accordions.length > 0 && (
        <section className="border-t border-slate-200 bg-white py-12 sm:py-16 dark:border-[#1E3246] dark:bg-[#081018]">
          <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
            <h2 className="font-display text-2xl font-bold text-[#003457] sm:text-3xl dark:text-white">
              Frequently Asked Questions
            </h2>
            <div className="mt-6 divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white dark:divide-[#1E3246] dark:border-[#1E3246] dark:bg-[#0D1824]">
              {official.accordions.map((faq, idx) => {
                const isOpen = openFaqIdx === idx;
                return (
                  <div key={`${faq.question}-${idx}`}>
                    <button
                      type="button"
                      onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                      className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left font-display text-base font-bold text-[#003457] hover:bg-slate-50 dark:text-white dark:hover:bg-slate-800/50 transition-colors"
                    >
                      <span>{faq.question}</span>
                      <ChevronDown
                        className={`h-5 w-5 shrink-0 text-[#00558C] transition-transform dark:text-[#41B6E6] ${isOpen ? 'rotate-180' : ''}`}
                      />
                    </button>
                    {isOpen && (
                      <div
                        onClick={handleRichTextClick}
                        className="px-6 pb-5 text-sm leading-relaxed text-slate-700 dark:text-slate-300 [&_a]:font-semibold [&_a]:text-[#00558C] [&_a]:underline dark:[&_a]:text-[#41B6E6] [&_ul]:mt-2 [&_ul]:list-disc [&_ul]:pl-5"
                        dangerouslySetInnerHTML={{ __html: faq.answerHtml }}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Hub Subcategory Photo Directory Grid (Outdoor Activities, Attractions, Arts, Food & Drink, Regional Parks, Videos) */}
      {hubCards.length > 0 && (
        <section className="border-t border-slate-200 bg-[#F5F7FA] py-12 sm:py-16 dark:border-[#1E3246] dark:bg-[#0A131C]">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <h2 className="font-display text-2xl font-bold text-[#003457] sm:text-3xl dark:text-white">
              Explore {heroTitle}
            </h2>
            <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {hubCards.map((item) => (
                <Link
                  key={item.href}
                  to={item.href}
                  className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs transition-all hover:-translate-y-0.5 hover:shadow-md dark:border-[#1E3246] dark:bg-[#0D1824]"
                >
                  <div className="aspect-[16/10] overflow-hidden bg-slate-100">
                    <MediaImage
                      src={item.imageUrl}
                      alt={item.title}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <h3 className="font-display text-lg font-bold text-slate-900 group-hover:text-[#00558C] dark:text-white dark:group-hover:text-[#41B6E6]">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                      {item.description}
                    </p>
                    <span className="mt-auto pt-4 inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-[#00558C] dark:text-[#41B6E6]">
                      <span>Explore Guide</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Editorial Fallback Sections & Related Pages */}
      <section className="border-t border-slate-200 bg-white py-12 dark:border-[#1E3246] dark:bg-[#081018]">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="space-y-6 lg:col-span-8">
            {(!hasHydratedContent || cfg.sections.length > 0) &&
              cfg.sections.map((sec) => (
                <div key={sec.heading} className="rounded-2xl border border-slate-200 bg-[#F5F7FA] p-6 dark:border-[#1E3246] dark:bg-[#0D1824]">
                  <h2 className="font-display text-xl font-bold text-[#003457] dark:text-white">{sec.heading}</h2>
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-700 sm:text-base dark:text-slate-300">{sec.body}</p>
                </div>
              ))}
          </div>

          <aside className="lg:col-span-4">
            <div className="rounded-2xl border border-slate-200 bg-[#F5F7FA] p-6 dark:border-[#1E3246] dark:bg-[#0D1824]">
              <h2 className="font-display text-lg font-bold text-[#003457] dark:text-white">Related Pages</h2>
              <ul className="mt-4 space-y-2.5">
                {cfg.relatedLinks.map((lnk) => (
                  <li key={lnk.label}>
                    {lnk.href ? (
                      <a
                        href={lnk.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#00558C] hover:underline dark:text-[#41B6E6]"
                      >
                        <span>{lnk.label}</span>
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    ) : (
                      <Link
                        to={lnk.to || '/'}
                        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#00558C] hover:underline dark:text-[#41B6E6]"
                      >
                        <span>{lnk.label}</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}

export function NewsletterSignupPage() {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [interests, setInterests] = useState<string[]>([]);
  const [consent, setConsent] = useState(false);
  const [status, setStatus] = useState<'idle' | 'submitting' | 'done' | 'error'>('idle');
  const [message, setMessage] = useState('');

  function toggleInterest(label: string) {
    setInterests((prev) => (prev.includes(label) ? prev.filter((item) => item !== label) : [...prev, label]));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!consent) {
      setStatus('error');
      setMessage('Please agree to receive email communications and accept the Privacy Policy and Terms & Conditions.');
      return;
    }
    setStatus('submitting');
    setMessage('');
    try {
      const fullName = `${firstName} ${lastName}`.trim();
      const res = await submitNewsletterSignup({ firstName: fullName || firstName, email });
      setStatus('done');
      setMessage(res.message);
      setFirstName('');
      setLastName('');
      setEmail('');
      setInterests([]);
      setConsent(false);
    } catch (err) {
      setStatus('error');
      setMessage((err as Error).message);
    }
  }

  return (
    <>
      <SeoHead
        title="Newsletter Signup"
        description="Subscribe to Tourism Saskatchewan Updates for seasonal travel inspiration, events, parks, and active travel offers."
        pathname="/newsletter-signup"
      />

      {/* Official Full-Bleed Hero Banner */}
      <section className="relative flex min-h-[300px] items-center justify-center overflow-hidden border-b border-gray-200 bg-[#003457] text-white sm:min-h-[360px] dark:border-[#1E3246]">
        <div className="absolute inset-0">
          <MediaImage
            src="/official-media/homepage-banner-winter2.jpg"
            alt="Tourism Saskatchewan newsletter seasonal travel inspiration"
            loading="eager"
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-black/45 to-black/75" />
        </div>
        <div className="relative mx-auto flex max-w-4xl flex-col items-center px-4 py-14 text-center sm:px-6 lg:px-8">
          <OfficialLilyIcon className="mb-3 h-10 w-10 text-white drop-shadow" />
          <h1 className="tsask-heading-1 text-white drop-shadow">{OFFICIAL_NEWSLETTER.formHeading}</h1>
          <nav aria-label="Breadcrumb" className="mt-4 text-xs font-semibold text-white/85">
            <Link to="/" className="hover:text-white hover:underline">Home</Link>
            <span className="mx-2">/</span>
            <span className="text-white">Newsletter Signup</span>
          </nav>
        </div>
      </section>

      <section className="bg-white py-12 sm:py-16 dark:bg-[#081018]">
        <div className="mx-auto max-w-2xl px-4 sm:px-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-10 dark:border-[#1E3246] dark:bg-[#0D1824]">
            <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#ECF8FD] text-[#00558C] dark:bg-[#132232] dark:text-[#41B6E6]">
              <Mail className="h-5 w-5" aria-hidden="true" />
            </div>
            <div
              className="mt-4 space-y-2 text-sm leading-relaxed text-slate-700 sm:text-base dark:text-slate-300"
              dangerouslySetInnerHTML={{ __html: OFFICIAL_NEWSLETTER.formBodyHtml }}
            />

            {status === 'done' ? (
              <div className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 p-5 text-emerald-900 dark:border-emerald-800/50 dark:bg-emerald-950/30 dark:text-emerald-200">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                  <div>
                    <p className="font-bold">{OFFICIAL_NEWSLETTER.successHeading}</p>
                    <p className="mt-1 text-sm">Thanks for subscribing to Tourism Saskatchewan&apos;s updates.</p>
                    <p className="mt-1 text-xs opacity-80">{message}</p>
                  </div>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-8 space-y-6">
                {status === 'error' && (
                  <p role="alert" className="rounded-lg bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700 dark:bg-red-950/40 dark:text-red-300">
                    {message}
                  </p>
                )}

                <div>
                  <h2 className="font-display text-lg font-bold text-[#003457] dark:text-white">
                    {OFFICIAL_NEWSLETTER.contactInfoHeading}
                  </h2>
                  <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="nl-first-name" className="block text-xs font-bold uppercase tracking-wide text-slate-700 dark:text-slate-300">
                        First Name <span className="text-red-600">*</span>
                      </label>
                      <input
                        id="nl-first-name"
                        type="text"
                        required
                        value={firstName}
                        onChange={(e) => setFirstName(e.target.value)}
                        className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 dark:border-[#273E54] dark:bg-[#132232] dark:text-white"
                      />
                    </div>
                    <div>
                      <label htmlFor="nl-last-name" className="block text-xs font-bold uppercase tracking-wide text-slate-700 dark:text-slate-300">
                        Last Name <span className="text-red-600">*</span>
                      </label>
                      <input
                        id="nl-last-name"
                        type="text"
                        required
                        value={lastName}
                        onChange={(e) => setLastName(e.target.value)}
                        className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 dark:border-[#273E54] dark:bg-[#132232] dark:text-white"
                      />
                    </div>
                  </div>
                  <div className="mt-4">
                    <label htmlFor="nl-email" className="block text-xs font-bold uppercase tracking-wide text-slate-700 dark:text-slate-300">
                      Email <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="nl-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="traveller@example.ca"
                      className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 dark:border-[#273E54] dark:bg-[#132232] dark:text-white"
                    />
                  </div>
                </div>

                {/* Official 9 Areas of Interest */}
                <fieldset className="border-t border-slate-200 pt-6 dark:border-[#1E3246]">
                  <legend className="font-display text-lg font-bold text-[#003457] dark:text-white">
                    {OFFICIAL_NEWSLETTER.areaOfInterestHeading}
                  </legend>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                    {OFFICIAL_NEWSLETTER.selectLabel}
                  </p>
                  <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {OFFICIAL_NEWSLETTER.areasOfInterest.map((area) => {
                      const checked = interests.includes(area);
                      return (
                        <label
                          key={area}
                          className={`flex cursor-pointer items-center gap-2.5 rounded-lg border px-3.5 py-2.5 text-sm transition-colors ${
                            checked
                              ? 'border-[#00558C] bg-[#ECF8FD] font-semibold text-[#003457] dark:border-[#41B6E6] dark:bg-[#132232] dark:text-white'
                              : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-[#273E54] dark:bg-[#0A131C] dark:text-slate-300'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleInterest(area)}
                            className="h-4 w-4 rounded border-slate-300 text-[#00558C]"
                          />
                          <span>{area}</span>
                        </label>
                      );
                    })}
                  </div>
                </fieldset>

                <label className="flex items-start gap-2.5 border-t border-slate-200 pt-5 text-sm text-slate-700 dark:border-[#1E3246] dark:text-slate-300">
                  <input
                    type="checkbox"
                    required
                    checked={consent}
                    onChange={(e) => setConsent(e.target.checked)}
                    className="mt-1 h-4 w-4 rounded border-slate-300 text-[#00558C]"
                  />
                  <span>
                    By checking this box you agree to receive regular communication via email from Tourism
                    Saskatchewan. You have read and agree to the{' '}
                    <Link to="/privacy-policy" className="font-semibold text-[#00558C] underline dark:text-[#41B6E6]">
                      Privacy Policy
                    </Link>{' '}
                    and{' '}
                    <Link to="/terms-and-conditions" className="font-semibold text-[#00558C] underline dark:text-[#41B6E6]">
                      Terms &amp; Conditions
                    </Link>{' '}
                    and understand you may unsubscribe at any time.
                  </span>
                </label>

                <button
                  type="submit"
                  disabled={status === 'submitting'}
                  className="w-full rounded-md bg-[#00558C] px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-[#003457] disabled:opacity-60 dark:bg-[#41B6E6] dark:text-slate-950"
                >
                  {status === 'submitting' ? 'Subscribing...' : 'Subscribe'}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    </>
  );
}

export function HtmlSitemapPage() {
  const handleRichTextClick = useSpaLinkHandler();

  return (
    <>
      <SeoHead
        title="Sitemap"
        description="Browse all public sections, Travel Zones, Things to Do, Experience Providers, Events, Travel Offers, and Visitor Info pages on Tourism Saskatchewan."
        pathname="/sitemap"
      />

      {/* Official Full-Bleed Sitemap Hero Banner (Elk Ridge Resort Golf Course) */}
      <section className="relative flex min-h-[320px] items-center justify-center overflow-hidden border-b border-gray-200 bg-[#003457] text-white sm:min-h-[380px] dark:border-[#1E3246]">
        <div className="absolute inset-0">
          <MediaImage
            src={OFFICIAL_SITEMAP.heroImage}
            alt={OFFICIAL_SITEMAP.heroAlt}
            loading="eager"
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-black/45 to-black/70" />
        </div>
        <div className="relative mx-auto flex max-w-4xl flex-col items-center px-4 py-14 text-center sm:px-6 lg:px-8">
          <OfficialLilyIcon className="mb-3 h-10 w-10 text-white drop-shadow" />
          <h1 className="tsask-heading-1 text-white drop-shadow">{OFFICIAL_SITEMAP.heading}</h1>
          <nav aria-label="Breadcrumb" className="mt-4 text-xs font-semibold text-white/85">
            <Link to="/" className="hover:text-white hover:underline">Home</Link>
            <span className="mx-2">/</span>
            <span className="text-white">Sitemap</span>
          </nav>
        </div>
      </section>

      {/* Official Two-Column Tourism Saskatchewan Sitemap Directory */}
      <section className="bg-white py-12 sm:py-16 dark:bg-[#081018]">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div
            onClick={handleRichTextClick}
            className="grid grid-cols-1 gap-10 md:grid-cols-2 [&_a]:text-[#00558C] [&_a]:hover:underline dark:[&_a]:text-[#41B6E6] [&_li]:my-1.5 [&_p]:mb-2 [&_p]:mt-5 [&_p]:font-display [&_p]:text-lg [&_p]:font-bold [&_p]:text-[#003457] dark:[&_p]:text-white [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:text-sm [&_ul]:text-slate-700 dark:[&_ul]:text-slate-300 [&_ul_ul]:mt-1 [&_ul_ul]:list-[circle]"
          >
            <div dangerouslySetInnerHTML={{ __html: OFFICIAL_SITEMAP.leftColumnHtml }} />
            <div dangerouslySetInnerHTML={{ __html: OFFICIAL_SITEMAP.rightColumnHtml }} />
          </div>

          <div className="mt-12 border-t border-slate-200 pt-6 text-xs text-slate-500 dark:border-[#1E3246] dark:text-slate-400">
            Machine-readable XML sitemap is available at{' '}
            <a
              href={resolveAssetUrl('/sitemap.xml')}
              className="font-semibold text-[#00558C] hover:underline dark:text-[#41B6E6]"
            >
              sitemap.xml
            </a>
            .
          </div>
        </div>
      </section>
    </>
  );
}

