import type { ReactNode } from 'react';
import { MetricData, Platform } from '../types/metrics';

interface MetricCardProps {
  platform: Platform;
  title: string;
  icon: ReactNode;
  metric: MetricData;
  isConnected: boolean;
  onConnect: () => void;
  onDisconnect: () => void;
  isLoading?: boolean;
}

const PLATFORM_COLORS = {
  'google-analytics': 'from-orange-400 to-orange-600',
  'search-console': 'from-blue-400 to-blue-600',
  'google-ads': 'from-green-400 to-green-600',
  'instagram': 'from-pink-400 to-purple-600',
};

const PLATFORM_NAMES = {
  'google-analytics': 'Google Analytics',
  'search-console': 'Search Console',
  'google-ads': 'Google Ads',
  'instagram': 'Instagram',
};

export function MetricCard({
  platform,
  title,
  icon,
  metric,
  isConnected,
  onConnect,
  onDisconnect,
  isLoading = false,
}: MetricCardProps) {
  const gradientClass = PLATFORM_COLORS[platform];
  const platformName = PLATFORM_NAMES[platform];

  if (!isConnected) {
    return (
      <div className="metric-card">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-3">
            <div className={`p-2 rounded-lg bg-gradient-to-r ${gradientClass}`}>
              <div className="text-white">{icon}</div>
            </div>
            <div>
              <h3 className="text-sm font-medium text-gray-900">{platformName}</h3>
              <p className="text-xs text-gray-500">{title}</p>
            </div>
          </div>
        </div>

        <div className="flex flex-col items-center justify-center py-8 text-center">
          <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mb-3">
            <svg className="w-6 h-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
            </svg>
          </div>
          <p className="text-sm text-gray-500 mb-4">Connect {platformName} to see your {title.toLowerCase()}</p>
          <button
            onClick={onConnect}
            className="connect-button"
            aria-label={`Connect ${platformName}`}
          >
            <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
            </svg>
            Connect
          </button>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="metric-card">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-3">
            <div className={`p-2 rounded-lg bg-gradient-to-r ${gradientClass}`}>
              <div className="text-white">{icon}</div>
            </div>
            <div>
              <h3 className="text-sm font-medium text-gray-900">{platformName}</h3>
              <p className="text-xs text-gray-500">{title}</p>
            </div>
          </div>
          <button
            onClick={onDisconnect}
            className="disconnect-button"
            title="Disconnect"
            aria-label={`Disconnect ${platformName}`}
          >
            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="space-y-3">
          <div className="h-8 bg-gray-200 rounded animate-pulse"></div>
          <div className="h-4 bg-gray-100 rounded animate-pulse w-2/3"></div>
        </div>
      </div>
    );
  }

  if (metric.error) {
    return (
      <div className="metric-card border-red-200 bg-red-50">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-3">
            <div className="p-2 rounded-lg bg-red-100">
              <div className="text-red-600">{icon}</div>
            </div>
            <div>
              <h3 className="text-sm font-medium text-gray-900">{platformName}</h3>
              <p className="text-xs text-gray-500">{title}</p>
            </div>
          </div>
          <button
            onClick={onDisconnect}
            className="disconnect-button"
            title="Disconnect"
            aria-label={`Disconnect ${platformName}`}
          >
            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="flex items-center space-x-2 text-red-600">
          <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
          </svg>
          <p className="text-xs">{metric.error}</p>
        </div>

        <button
          onClick={onConnect}
          className="mt-3 w-full connect-button bg-red-600 hover:bg-red-700 focus:ring-red-500"
        >
          Reconnect
        </button>
      </div>
    );
  }

  return (
    <div className="metric-card">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-3">
          <div className={`p-2 rounded-lg bg-gradient-to-r ${gradientClass}`}>
            <div className="text-white">{icon}</div>
          </div>
          <div>
            <h3 className="text-sm font-medium text-gray-900">{platformName}</h3>
            <p className="text-xs text-gray-500">{title}</p>
          </div>
        </div>
        <button
          onClick={onDisconnect}
          className="disconnect-button"
          title="Disconnect"
          aria-label={`Disconnect ${platformName}`}
        >
          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      <div className="space-y-2">
        <div className="metric-value">{metric.value}</div>

        {metric.change && (
          <div className={`metric-change ${metric.changeType || 'neutral'}`}>
            {metric.changeType === 'positive' && (
              <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 17l5-5 5 5M7 7l5-5 5 5" />
              </svg>
            )}
            {metric.changeType === 'negative' && (
              <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 7l-5 5-5-5M17 17l-5-5-5-5" />
              </svg>
            )}
            {metric.change}
          </div>
        )}

        {metric.lastUpdated && (
          <p className="text-xs text-gray-400">
            Updated {metric.lastUpdated.toLocaleDateString()} at {metric.lastUpdated.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </p>
        )}
      </div>
    </div>
  );
}