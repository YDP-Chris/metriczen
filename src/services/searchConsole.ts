import { MetricData, SearchConsoleResponse } from '../types/metrics';

// Helper to format numbers with commas
const formatNumber = (num: number): string => {
  return num.toLocaleString();
};

// Helper to calculate percentage change
const calculatePercentageChange = (current: number, previous: number): { change: string; changeType: 'positive' | 'negative' | 'neutral' } => {
  if (previous === 0) {
    return { change: 'N/A', changeType: 'neutral' };
  }

  const percentChange = ((current - previous) / previous) * 100;
  const roundedChange = Math.round(percentChange * 10) / 10; // Round to 1 decimal

  return {
    change: `${roundedChange >= 0 ? '+' : ''}${roundedChange}% vs prev period`,
    changeType: roundedChange > 0 ? 'positive' : roundedChange < 0 ? 'negative' : 'neutral',
  };
};

export async function fetchSearchConsole(accessToken: string): Promise<MetricData> {
  // First, get available sites
  const siteUrl = await getSearchConsoleSiteUrl(accessToken);

  if (!siteUrl) {
    throw new Error('No verified sites found in Search Console');
  }

  // Get current 28-day clicks
  const currentClicks = await getClicksForPeriod(accessToken, siteUrl, 'current');

  // Get previous 28-day clicks for comparison
  const previousClicks = await getClicksForPeriod(accessToken, siteUrl, 'previous');

  if (currentClicks === null) {
    throw new Error('Failed to fetch current period clicks');
  }

  const { change, changeType } = calculatePercentageChange(
    currentClicks,
    previousClicks || 0
  );

  return {
    value: formatNumber(currentClicks),
    change,
    changeType,
  };
}

async function getSearchConsoleSiteUrl(accessToken: string): Promise<string | null> {
  try {
    const response = await fetch(
      'https://www.googleapis.com/webmasters/v3/sites',
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      }
    );

    if (!response.ok) {
      throw new Error(`Failed to fetch sites: ${response.status}`);
    }

    const data = await response.json();

    // Find the first verified site
    const site = data.siteEntry?.find((s: any) => s.permissionLevel !== 'siteUnverifiedUser');

    if (!site) {
      return null;
    }

    return site.siteUrl;
  } catch (error) {
    console.error('Error fetching Search Console sites:', error);
    return null;
  }
}

async function getClicksForPeriod(
  accessToken: string,
  siteUrl: string,
  period: 'current' | 'previous'
): Promise<number | null> {
  try {
    const now = new Date();
    let startDate: string;
    let endDate: string;

    if (period === 'current') {
      // Last 28 days ending today (Search Console has 3-day delay, so we go to yesterday)
      const endDateObj = new Date(now);
      endDateObj.setDate(now.getDate() - 1); // Yesterday
      const startDateObj = new Date(endDateObj);
      startDateObj.setDate(endDateObj.getDate() - 27); // 28 days total

      startDate = startDateObj.toISOString().split('T')[0];
      endDate = endDateObj.toISOString().split('T')[0];
    } else {
      // Previous 28-day period
      const endDateObj = new Date(now);
      endDateObj.setDate(now.getDate() - 29); // End of previous period
      const startDateObj = new Date(endDateObj);
      startDateObj.setDate(endDateObj.getDate() - 27); // 28 days total

      startDate = startDateObj.toISOString().split('T')[0];
      endDate = endDateObj.toISOString().split('T')[0];
    }

    const requestBody = {
      startDate,
      endDate,
      dimensions: [], // No dimensions, just aggregate metrics
      rowLimit: 1,
    };

    const encodedSiteUrl = encodeURIComponent(siteUrl);
    const response = await fetch(
      `https://www.googleapis.com/webmasters/v3/sites/${encodedSiteUrl}/searchAnalytics/query`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      }
    );

    if (!response.ok) {
      if (response.status === 403) {
        throw new Error('Access denied. Please ensure you have Search Console permissions.');
      }
      throw new Error(`Search Console API request failed: ${response.status}`);
    }

    const data: SearchConsoleResponse = await response.json();

    if (!data.rows || data.rows.length === 0) {
      return 0;
    }

    return data.rows[0].clicks || 0;
  } catch (error) {
    console.error(`Error fetching ${period} period clicks:`, error);
    return null;
  }
}