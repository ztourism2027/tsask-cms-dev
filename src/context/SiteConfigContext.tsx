import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { DEFAULT_SITE_CONFIG } from '../config/site';
import { fetchPublicSiteConfig } from '../lib/api';
import type { SiteConfigPayload } from '../types/cms';

interface SiteConfigContextValue {
  siteConfig: SiteConfigPayload;
  loading: boolean;
  refreshSiteConfig: () => Promise<void>;
}

const SiteConfigContext = createContext<SiteConfigContextValue>({
  siteConfig: DEFAULT_SITE_CONFIG,
  loading: false,
  refreshSiteConfig: async () => {},
});

export function SiteConfigProvider({ children }: { children: React.ReactNode }) {
  const [siteConfig, setSiteConfig] = useState<SiteConfigPayload>(DEFAULT_SITE_CONFIG);
  const [loading, setLoading] = useState(true);

  const refreshSiteConfig = useCallback(async () => {
    try {
      const cfg = await fetchPublicSiteConfig();
      setSiteConfig(cfg);
    } catch {
      // Retain default verified baseline if offline
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshSiteConfig();
  }, [refreshSiteConfig]);

  return (
    <SiteConfigContext.Provider value={{ siteConfig, loading, refreshSiteConfig }}>
      {children}
    </SiteConfigContext.Provider>
  );
}

export function useSiteConfig() {
  return useContext(SiteConfigContext);
}
