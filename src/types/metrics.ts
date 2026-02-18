export interface MetricData {
  value: string;
  change?: string;
  changeType?: 'positive' | 'negative' | 'neutral';
  lastUpdated?: Date;
  error?: string;
}

export interface PlatformConnection {
  platform: Platform;
  connected: boolean;
  accessToken?: string;
  refreshToken?: string;
  expiresAt?: Date;
  error?: string;
}

export type Platform = 'google-analytics' | 'search-console' | 'google-ads' | 'instagram';

export interface DashboardState {
  metrics: Record<Platform, MetricData>;
  connections: Record<Platform, PlatformConnection>;
  isLoading: boolean;
  lastRefresh?: Date;
}

export interface OAuthConfig {
  clientId: string;
  redirectUri: string;
  scope: string;
  authUrl: string;
}

export interface GoogleAnalyticsResponse {
  rows?: Array<{
    dimensionValues: Array<{ value: string }>;
    metricValues: Array<{ value: string }>;
  }>;
}

export interface SearchConsoleResponse {
  rows?: Array<{
    keys?: string[];
    clicks?: number;
    impressions?: number;
    ctr?: number;
    position?: number;
  }>;
}

export interface GoogleAdsResponse {
  results?: Array<{
    metrics?: {
      costMicros?: string;
    };
  }>;
}

export interface InstagramResponse {
  followers_count?: number;
}