import { MetricData, GoogleAdsResponse } from '../types/metrics';

// Helper to format currency
const formatCurrency = (amountMicros: number): string => {
  const amount = amountMicros / 1000000; // Convert micros to dollars
  return `$${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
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
    changeType: roundedChange > 0 ? 'negative' : roundedChange < 0 ? 'positive' : 'neutral', // For spend, less is better
  };
};

export async function fetchGoogleAds(accessToken: string): Promise<MetricData> {
  // First, get customer ID
  const customerId = await getGoogleAdsCustomerId(accessToken);

  if (!customerId) {
    throw new Error('No Google Ads accounts found');
  }

  // Get current month spend
  const currentSpend = await getSpendForPeriod(accessToken, customerId, 'current');

  // Get previous month spend for comparison
  const previousSpend = await getSpendForPeriod(accessToken, customerId, 'previous');

  if (currentSpend === null) {
    throw new Error('Failed to fetch current month spend');
  }

  const { change, changeType } = calculatePercentageChange(
    currentSpend,
    previousSpend || 0
  );

  return {
    value: formatCurrency(currentSpend),
    change,
    changeType,
  };
}

async function getGoogleAdsCustomerId(accessToken: string): Promise<string | null> {
  try {
    const response = await fetch(
      'https://googleads.googleapis.com/v14/customers:listAccessibleCustomers',
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'developer-token': import.meta.env.VITE_GOOGLE_ADS_DEVELOPER_TOKEN || '',
        },
      }
    );

    if (!response.ok) {
      if (response.status === 400) {
        throw new Error('Invalid Google Ads developer token or insufficient permissions');
      }
      throw new Error(`Failed to fetch customers: ${response.status}`);
    }

    const data = await response.json();

    // Get the first customer
    const customers = data.resourceNames || [];
    if (customers.length === 0) {
      return null;
    }

    // Extract customer ID from resource name (e.g., "customers/1234567890")
    return customers[0].split('/')[1];
  } catch (error) {
    console.error('Error fetching Google Ads customers:', error);
    throw error;
  }
}

async function getSpendForPeriod(
  accessToken: string,
  customerId: string,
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

    const query = `
      SELECT
        metrics.cost_micros
      FROM campaign
      WHERE segments.date BETWEEN '${startDate}' AND '${endDate}'
    `;

    const requestBody = {
      query,
    };

    const response = await fetch(
      `https://googleads.googleapis.com/v14/customers/${customerId}/googleAds:search`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'developer-token': import.meta.env.VITE_GOOGLE_ADS_DEVELOPER_TOKEN || '',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      }
    );

    if (!response.ok) {
      if (response.status === 403) {
        throw new Error('Access denied. Please ensure you have Google Ads read permissions.');
      }
      if (response.status === 400) {
        const errorData = await response.json();
        if (errorData.error?.message?.includes('developer-token')) {
          throw new Error('Invalid or missing Google Ads developer token');
        }
      }
      throw new Error(`Google Ads API request failed: ${response.status}`);
    }

    const data: GoogleAdsResponse = await response.json();

    if (!data.results || data.results.length === 0) {
      return 0;
    }

    // Sum up all cost_micros
    const totalCostMicros = data.results.reduce((sum, result) => {
      return sum + (parseInt(result.metrics?.costMicros || '0', 10));
    }, 0);

    return totalCostMicros;
  } catch (error) {
    console.error(`Error fetching ${period} month spend:`, error);
    throw error;
  }
}