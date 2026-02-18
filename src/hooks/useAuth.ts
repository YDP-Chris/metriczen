import { useState, useEffect, useCallback } from 'react';
import { Platform, PlatformConnection } from '../types/metrics';

const STORAGE_KEY = 'metriczen_connections';

// OAuth configurations for each platform
const OAUTH_CONFIGS = {
  'google-analytics': {
    clientId: import.meta.env.VITE_GOOGLE_CLIENT_ID || '',
    redirectUri: `${window.location.origin}/oauth/callback`,
    scope: 'https://www.googleapis.com/auth/analytics.readonly',
    authUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
  },
  'search-console': {
    clientId: import.meta.env.VITE_GOOGLE_CLIENT_ID || '',
    redirectUri: `${window.location.origin}/oauth/callback`,
    scope: 'https://www.googleapis.com/auth/webmasters.readonly',
    authUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
  },
  'google-ads': {
    clientId: import.meta.env.VITE_GOOGLE_CLIENT_ID || '',
    redirectUri: `${window.location.origin}/oauth/callback`,
    scope: 'https://www.googleapis.com/auth/adwords',
    authUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
  },
  'instagram': {
    clientId: import.meta.env.VITE_FACEBOOK_APP_ID || '',
    redirectUri: `${window.location.origin}/oauth/callback`,
    scope: 'instagram_basic,instagram_manage_insights',
    authUrl: 'https://www.facebook.com/v18.0/dialog/oauth',
  },
};

export function useAuth() {
  const [connections, setConnections] = useState<Record<Platform, PlatformConnection>>({
    'google-analytics': { platform: 'google-analytics', connected: false },
    'search-console': { platform: 'search-console', connected: false },
    'google-ads': { platform: 'google-ads', connected: false },
    'instagram': { platform: 'instagram', connected: false },
  });

  // Load saved connections from localStorage
  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setConnections(prev => ({
          ...prev,
          ...Object.fromEntries(
            Object.entries(parsed).map(([platform, connection]: [string, any]) => [
              platform,
              {
                ...connection,
                expiresAt: connection.expiresAt ? new Date(connection.expiresAt) : undefined,
              }
            ])
          )
        }));
      } catch (error) {
        console.error('Failed to load saved connections:', error);
      }
    }
  }, []);

  // Save connections to localStorage
  const saveConnections = useCallback((newConnections: Record<Platform, PlatformConnection>) => {
    const toSave = Object.fromEntries(
      Object.entries(newConnections).map(([platform, connection]) => [
        platform,
        {
          ...connection,
          expiresAt: connection.expiresAt?.toISOString(),
        }
      ])
    );
    localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave));
  }, []);

  // Initialize OAuth flow
  const connect = useCallback((platform: Platform) => {
    const config = OAUTH_CONFIGS[platform];
    if (!config.clientId) {
      console.error(`Missing client ID for ${platform}`);
      return;
    }

    const params = new URLSearchParams({
      client_id: config.clientId,
      redirect_uri: config.redirectUri,
      response_type: 'code',
      scope: config.scope,
      access_type: 'offline',
      prompt: 'consent',
      state: platform, // Pass platform in state to identify which service
    });

    const authUrl = `${config.authUrl}?${params.toString()}`;

    // Store the platform we're connecting to
    sessionStorage.setItem('oauth_platform', platform);

    // Open popup or redirect
    if (window.innerWidth > 768) {
      // Desktop: use popup
      const popup = window.open(
        authUrl,
        'oauth',
        'width=600,height=600,scrollbars=yes,resizable=yes'
      );

      // Listen for popup messages
      const messageHandler = (event: MessageEvent) => {
        if (event.origin !== window.location.origin) return;

        if (event.data.type === 'oauth_success') {
          handleOAuthSuccess(platform, event.data.code);
          popup?.close();
          window.removeEventListener('message', messageHandler);
        } else if (event.data.type === 'oauth_error') {
          handleOAuthError(platform, event.data.error);
          popup?.close();
          window.removeEventListener('message', messageHandler);
        }
      };

      window.addEventListener('message', messageHandler);
    } else {
      // Mobile: direct redirect
      window.location.href = authUrl;
    }
  }, []);

  // Handle OAuth success
  const handleOAuthSuccess = async (platform: Platform, code: string) => {
    try {
      // Exchange code for tokens
      const tokens = await exchangeCodeForTokens(platform, code);

      const newConnection: PlatformConnection = {
        platform,
        connected: true,
        accessToken: tokens.access_token,
        refreshToken: tokens.refresh_token,
        expiresAt: new Date(Date.now() + tokens.expires_in * 1000),
      };

      const newConnections = {
        ...connections,
        [platform]: newConnection,
      };

      setConnections(newConnections);
      saveConnections(newConnections);
    } catch (error) {
      handleOAuthError(platform, error instanceof Error ? error.message : 'Unknown error');
    }
  };

  // Handle OAuth errors
  const handleOAuthError = (platform: Platform, error: string) => {
    const newConnections = {
      ...connections,
      [platform]: {
        ...connections[platform],
        error,
        connected: false,
      },
    };

    setConnections(newConnections);
    saveConnections(newConnections);
  };

  // Exchange authorization code for tokens
  const exchangeCodeForTokens = async (platform: Platform, code: string) => {
    const config = OAUTH_CONFIGS[platform];

    if (platform === 'instagram') {
      // Facebook/Instagram OAuth
      const response = await fetch('https://graph.facebook.com/v18.0/oauth/access_token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          client_id: config.clientId,
          client_secret: import.meta.env.VITE_FACEBOOK_APP_SECRET || '',
          redirect_uri: config.redirectUri,
          code,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to exchange code for tokens');
      }

      return await response.json();
    } else {
      // Google OAuth
      const response = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          client_id: config.clientId,
          client_secret: import.meta.env.VITE_GOOGLE_CLIENT_SECRET || '',
          redirect_uri: config.redirectUri,
          grant_type: 'authorization_code',
          code,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to exchange code for tokens');
      }

      return await response.json();
    }
  };

  // Disconnect platform
  const disconnect = useCallback((platform: Platform) => {
    const newConnections = {
      ...connections,
      [platform]: {
        platform,
        connected: false,
        accessToken: undefined,
        refreshToken: undefined,
        expiresAt: undefined,
        error: undefined,
      },
    };

    setConnections(newConnections);
    saveConnections(newConnections);
  }, [connections, saveConnections]);

  // Check if token is expired
  const isTokenExpired = (platform: Platform) => {
    const connection = connections[platform];
    if (!connection.expiresAt) return false;
    return new Date() >= connection.expiresAt;
  };

  // Refresh token if needed
  const refreshTokenIfNeeded = async (platform: Platform) => {
    const connection = connections[platform];
    if (!connection.refreshToken || !isTokenExpired(platform)) {
      return connection.accessToken;
    }

    try {
      const config = OAUTH_CONFIGS[platform];
      const response = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          client_id: config.clientId,
          client_secret: import.meta.env.VITE_GOOGLE_CLIENT_SECRET || '',
          refresh_token: connection.refreshToken,
          grant_type: 'refresh_token',
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to refresh token');
      }

      const tokens = await response.json();
      const updatedConnection = {
        ...connection,
        accessToken: tokens.access_token,
        expiresAt: new Date(Date.now() + tokens.expires_in * 1000),
      };

      const newConnections = {
        ...connections,
        [platform]: updatedConnection,
      };

      setConnections(newConnections);
      saveConnections(newConnections);

      return tokens.access_token;
    } catch (error) {
      console.error(`Failed to refresh token for ${platform}:`, error);
      disconnect(platform);
      return null;
    }
  };

  return {
    connections,
    connect,
    disconnect,
    isTokenExpired,
    refreshTokenIfNeeded,
    handleOAuthSuccess,
    handleOAuthError,
  };
}