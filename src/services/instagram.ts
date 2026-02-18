import { MetricData, InstagramResponse } from '../types/metrics';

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
    change: `${roundedChange >= 0 ? '+' : ''}${roundedChange}% since last check`,
    changeType: roundedChange > 0 ? 'positive' : roundedChange < 0 ? 'negative' : 'neutral',
  };
};

export async function fetchInstagram(accessToken: string): Promise<MetricData> {
  try {
    // First, get the Instagram Business Account ID
    const igAccountId = await getInstagramBusinessAccountId(accessToken);

    if (!igAccountId) {
      throw new Error('No Instagram Business account found. Please ensure your account is converted to a Business account.');
    }

    // Get current follower count
    const currentFollowers = await getFollowerCount(accessToken, igAccountId);

    if (currentFollowers === null) {
      throw new Error('Failed to fetch follower count');
    }

    // Get previous follower count from cache for comparison
    const previousFollowers = getPreviousFollowerCount();

    // Store current count for next comparison
    storePreviousFollowerCount(currentFollowers);

    const { change, changeType } = calculatePercentageChange(
      currentFollowers,
      previousFollowers || 0
    );

    return {
      value: formatNumber(currentFollowers),
      change: previousFollowers ? change : 'First check',
      changeType: previousFollowers ? changeType : 'neutral',
    };
  } catch (error) {
    console.error('Error fetching Instagram metrics:', error);
    throw error;
  }
}

async function getInstagramBusinessAccountId(accessToken: string): Promise<string | null> {
  try {
    // First, get Facebook pages
    const pagesResponse = await fetch(
      `https://graph.facebook.com/v18.0/me/accounts?fields=id,name,instagram_business_account&access_token=${accessToken}`
    );

    if (!pagesResponse.ok) {
      throw new Error(`Failed to fetch Facebook pages: ${pagesResponse.status}`);
    }

    const pagesData = await pagesResponse.json();

    // Find a page with an Instagram Business account
    const pageWithInstagram = pagesData.data?.find((page: any) => page.instagram_business_account);

    if (!pageWithInstagram) {
      return null;
    }

    return pageWithInstagram.instagram_business_account.id;
  } catch (error) {
    console.error('Error fetching Instagram Business Account ID:', error);
    return null;
  }
}

async function getFollowerCount(accessToken: string, igAccountId: string): Promise<number | null> {
  try {
    const response = await fetch(
      `https://graph.facebook.com/v18.0/${igAccountId}?fields=followers_count&access_token=${accessToken}`
    );

    if (!response.ok) {
      if (response.status === 403) {
        throw new Error('Access denied. Please ensure you have Instagram business permissions.');
      }
      throw new Error(`Instagram API request failed: ${response.status}`);
    }

    const data: InstagramResponse = await response.json();
    return data.followers_count || 0;
  } catch (error) {
    console.error('Error fetching follower count:', error);
    return null;
  }
}

// Helper functions to store/retrieve previous follower count for comparison
const PREVIOUS_FOLLOWERS_KEY = 'metriczen_ig_previous_followers';

function getPreviousFollowerCount(): number | null {
  try {
    const stored = localStorage.getItem(PREVIOUS_FOLLOWERS_KEY);
    return stored ? parseInt(stored, 10) : null;
  } catch (error) {
    console.error('Error getting previous follower count:', error);
    return null;
  }
}

function storePreviousFollowerCount(count: number): void {
  try {
    localStorage.setItem(PREVIOUS_FOLLOWERS_KEY, count.toString());
  } catch (error) {
    console.error('Error storing previous follower count:', error);
  }
}