import { MetricData, GoogleAnalyticsResponse } from '../types/metrics';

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
    change: `${roundedChange >= 0 ? '+' : ''}${roundedChange}% vs last month`,
    changeType: roundedChange > 0 ? 'positive' : roundedChange < 0 ? 'negative' : 'neutral',
  };
};

export async function fetchGoogleAnalytics(accessToken: string): Promise<MetricData> {
  // First, get the property ID
  const propertyId = await getGoogleAnalyticsPropertyId(accessToken);

  if (!propertyId) {
    throw new Error('No Google Analytics 4 properties found');
  }

  // Get current month sessions
  const currentMonthSessions = await getSessionsForPeriod(accessToken, propertyId, 'current');

  // Get previous month sessions for comparison
  const previousMonthSessions = await getSessionsForPeriod(accessToken, propertyId, 'previous');

  if (currentMonthSessions === null) {
    throw new Error('Failed to fetch current month sessions');
  }

  const { change, changeType } = calculatePercentageChange(
    currentMonthSessions,
    previousMonthSessions || 0
  );

  return {
    value: formatNumber(currentMonthSessions),
    change,
    changeType,
  };
}

async function getGoogleAnalyticsPropertyId(accessToken: string): Promise<string | null> {
  try {
    const response = await fetch(
      'https://analyticsadmin.googleapis.com/v1beta/accounts/-/properties',
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      }
    );

    if (!response.ok) {
      throw new Error(`Failed to fetch properties: ${response.status}`);
    }

    const data = await response.json();

    // Find the first GA4 property
    const property = data.properties?.find((p: any) => p.propertyType === 'PROPERTY_TYPE_ORDINARY');

    if (!property) {
      return null;
    }

    // Extract property ID from the resource name (e.g., "properties/123456789")
    return property.name.split('/')[1];
  } catch (error) {
    console.error('Error fetching GA properties:', error);
    return null;
  }
}

async function getSessionsForPeriod(
  accessToken: string,
  propertyId: string,
  period: 'current' | 'previous'
): Promise<number | null> {
  try {
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    let startDate: string;
    let endDate: string;

    if (period === 'current') {
      // Current month from 1st to today
      startDate = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-01`;
      endDate = now.toISOString().split('T')[0]; // Today
    } else {
      // Previous month
      const prevMonth = currentMonth === 0 ? 11 : currentMonth - 1;
      const prevYear = currentMonth === 0 ? currentYear - 1 : currentYear;
      const daysInPrevMonth = new Date(prevYear, prevMonth + 1, 0).getDate();

      startDate = `${prevYear}-${String(prevMonth + 1).padStart(2, '0')}-01`;
      endDate = `${prevYear}-${String(prevMonth + 1).padStart(2, '0')}-${daysInPrevMonth}`;
    }

    const requestBody = {
      dateRanges: [
        {
          startDate,
          endDate,
        },
      ],
      metrics: [
        {
          name: 'sessions',
        },
      ],
    };

    const response = await fetch(
      `https://analyticsdata.googleapis.com/v1beta/properties/${propertyId}:runReport`,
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
        throw new Error('Access denied. Please ensure you have Analytics read permissions.');
      }
      throw new Error(`GA4 API request failed: ${response.status}`);
    }

    const data: GoogleAnalyticsResponse = await response.json();

    if (!data.rows || data.rows.length === 0) {
      return 0;
    }

    const sessions = parseInt(data.rows[0].metricValues[0].value, 10);
    return sessions || 0;
  } catch (error) {
    console.error(`Error fetching ${period} month sessions:`, error);
    return null;
  }
}