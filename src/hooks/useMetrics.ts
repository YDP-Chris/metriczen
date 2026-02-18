import { useState, useEffect, useCallback } from 'react';
import { DashboardState, Platform, MetricData } from '../types/metrics';
import { useAuth } from './useAuth';
import {
  fetchGoogleAnalytics,
  fetchSearchConsole,
  fetchGoogleAds,
  fetchInstagram
} from '../services';

const CACHE_KEY = 'metriczen_cache';
const CACHE_DURATION = 6 * 60 * 60 * 1000; // 6 hours

export function useMetrics() {
  const { connections, refreshTokenIfNeeded } = useAuth();

  const [state, setState] = useState<DashboardState>({
    metrics: {
      'google-analytics': { value: '-', error: undefined },
      'search-console': { value: '-', error: undefined },
      'google-ads': { value: '-', error: undefined },
      'instagram': { value: '-', error: undefined },
    },
    connections,
    isLoading: false,
    lastRefresh: undefined,
  });

  // Load cached metrics on mount
  useEffect(() => {
    const cached = localStorage.getItem(CACHE_KEY);
    if (cached) {
      try {
        const parsed = JSON.parse(cached);
        const lastRefresh = parsed.lastRefresh ? new Date(parsed.lastRefresh) : undefined;

        // Only use cache if it's fresh (within CACHE_DURATION)
        if (lastRefresh && (Date.now() - lastRefresh.getTime()) < CACHE_DURATION) {
          setState(prev => ({
            ...prev,
            metrics: parsed.metrics,
            lastRefresh,
          }));
        }
      } catch (error) {
        console.error('Failed to load cached metrics:', error);
      }
    }
  }, []);

  // Save metrics to cache
  const cacheMetrics = useCallback((metrics: Record<Platform, MetricData>, lastRefresh: Date) => {
    const toCache = {
      metrics,
      lastRefresh: lastRefresh.toISOString(),
    };
    localStorage.setItem(CACHE_KEY, JSON.stringify(toCache));
  }, []);

  // Fetch individual platform metric
  const fetchPlatformMetric = async (platform: Platform): Promise<MetricData> => {
    const connection = connections[platform];

    if (!connection.connected) {
      return { value: '-', error: 'Not connected' };
    }

    try {
      // Refresh token if needed
      const token = await refreshTokenIfNeeded(platform);
      if (!token) {
        return { value: '-', error: 'Authentication failed' };
      }

      let result: MetricData;

      switch (platform) {
        case 'google-analytics':
          result = await fetchGoogleAnalytics(token);
          break;
        case 'search-console':
          result = await fetchSearchConsole(token);
          break;
        case 'google-ads':
          result = await fetchGoogleAds(token);
          break;
        case 'instagram':
          result = await fetchInstagram(token);
          break;
        default:
          result = { value: '-', error: 'Unknown platform' };
      }

      return {
        ...result,
        lastUpdated: new Date(),
      };
    } catch (error) {
      console.error(`Error fetching ${platform} metrics:`, error);
      return {
        value: '-',
        error: error instanceof Error ? error.message : 'Failed to fetch data',
      };
    }
  };

  // Refresh all metrics
  const refreshMetrics = useCallback(async () => {
    const connectedPlatforms = Object.entries(connections)
      .filter(([, connection]) => connection.connected)
      .map(([platform]) => platform as Platform);

    if (connectedPlatforms.length === 0) {
      return;
    }

    setState(prev => ({ ...prev, isLoading: true }));

    try {
      const results = await Promise.allSettled(
        connectedPlatforms.map(platform =>
          fetchPlatformMetric(platform).then(metric => [platform, metric] as const)
        )
      );

      const newMetrics = { ...state.metrics };

      results.forEach((result) => {
        if (result.status === 'fulfilled') {
          const [platform, metric] = result.value;
          newMetrics[platform] = metric;
        }
      });

      const now = new Date();

      setState(prev => ({
        ...prev,
        metrics: newMetrics,
        lastRefresh: now,
        isLoading: false,
      }));

      // Cache the results
      cacheMetrics(newMetrics, now);
    } catch (error) {
      console.error('Error refreshing metrics:', error);
      setState(prev => ({ ...prev, isLoading: false }));
    }
  }, [connections, refreshTokenIfNeeded, state.metrics, cacheMetrics]);

  // Auto-refresh when connections change
  useEffect(() => {
    const connectedCount = Object.values(connections).filter(c => c.connected).length;
    if (connectedCount > 0) {
      // Only refresh if we don't have fresh cached data
      const timeSinceLastRefresh = state.lastRefresh ? Date.now() - state.lastRefresh.getTime() : Infinity;
      if (timeSinceLastRefresh > CACHE_DURATION) {
        refreshMetrics();
      }
    }
  }, [connections, refreshMetrics, state.lastRefresh]);

  return {
    metrics: state.metrics,
    isLoading: state.isLoading,
    lastRefresh: state.lastRefresh,
    refreshMetrics,
  };
}