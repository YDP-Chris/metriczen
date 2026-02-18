# MetricZen - Marketing Dashboard Consolidation

**See your 4 most important marketing metrics in 5 seconds instead of 10+ minutes of tab switching.**

MetricZen connects to Google Analytics, Search Console, Google Ads, and Instagram Business to show you the one number you actually need from each platform in a fast, clean dashboard.

## 🚀 Quick Start

1. **Clone & Install**
   ```bash
   git clone <your-repo>
   cd metriczen
   npm install
   ```

2. **Configure Environment Variables**
   ```bash
   cp .env.example .env
   # Edit .env with your API credentials (see setup sections below)
   ```

3. **Run Development Server**
   ```bash
   npm run dev
   ```

4. **Build for Production**
   ```bash
   npm run build
   npm run preview
   ```

## 📊 What You Get

- **Google Analytics**: Current month sessions vs. previous month
- **Search Console**: Last 28 days clicks with trend indicator
- **Google Ads**: Current month spend with budget tracking
- **Instagram**: Current follower count with growth since last check

All metrics update in under 5 seconds with a single refresh button.

## ⚙️ Platform Setup

### Google Analytics 4

1. **Create Google Cloud Project**
   - Go to [Google Cloud Console](https://console.cloud.google.com/)
   - Create a new project or select existing one
   - Enable the Google Analytics Reporting API v4

2. **Set up OAuth 2.0**
   - Go to "APIs & Services" > "Credentials"
   - Click "Create Credentials" > "OAuth 2.0 Client IDs"
   - Application type: Web application
   - Authorized redirect URIs: `https://yourdomain.com/oauth/callback`
   - Copy Client ID and Client Secret

3. **Environment Variables**
   ```env
   VITE_GOOGLE_CLIENT_ID=your_google_client_id_here
   VITE_GOOGLE_CLIENT_SECRET=your_google_client_secret_here
   ```

### Google Search Console

Uses the same Google OAuth setup as Analytics above. Just ensure the Search Console API is enabled in your Google Cloud project.

1. **Enable API**
   - In Google Cloud Console, go to "APIs & Services" > "Library"
   - Search for "Search Console API" and enable it

2. **Verify Website**
   - Go to [Search Console](https://search.google.com/search-console)
   - Add and verify your website property

### Google Ads

1. **Get Developer Token**
   - Go to [Google Ads API Center](https://ads.google.com/nav/selectaccount?subid=us-en-et-g-aw-c-ads_api_1!o3~Cj0KCQiAx9q6BhCDARIsACwUxu4...)
   - Apply for API access (may require approval)
   - Once approved, get your developer token

2. **OAuth Setup**
   - Use the same Google OAuth credentials as Analytics
   - Ensure Google Ads API is enabled in Google Cloud Console

3. **Environment Variables**
   ```env
   VITE_GOOGLE_ADS_DEVELOPER_TOKEN=your_developer_token_here
   ```

### Instagram Business

1. **Create Facebook App**
   - Go to [Facebook Developers](https://developers.facebook.com/)
   - Create a new app with "Business" type
   - Add Instagram Business API product

2. **Configure App**
   - In App Dashboard, go to Instagram Business API > Basic Display
   - Add OAuth Redirect URI: `https://yourdomain.com/oauth/callback`
   - Copy App ID and App Secret

3. **Convert Instagram to Business**
   - Your Instagram account must be a Business account
   - Connect it to a Facebook Page

4. **Environment Variables**
   ```env
   VITE_FACEBOOK_APP_ID=your_facebook_app_id_here
   VITE_FACEBOOK_APP_SECRET=your_facebook_app_secret_here
   ```

## 🔐 Security & Privacy

- **Local Storage**: All API tokens are stored securely in your browser's localStorage
- **No Server**: This is a client-side application - your data never goes to our servers
- **Token Refresh**: Automatically refreshes expired tokens
- **Encrypted Storage**: Tokens are stored with browser-native security

## 🚀 Deployment

### Vercel (Recommended)

1. **Push to GitHub**
   ```bash
   git add .
   git commit -m "Initial MetricZen setup"
   git push origin main
   ```

2. **Deploy to Vercel**
   - Go to [Vercel](https://vercel.com)
   - Import your GitHub repository
   - Add environment variables in Vercel dashboard
   - Deploy

3. **Update OAuth Redirect URIs**
   - Update all platform OAuth settings with your Vercel domain
   - Format: `https://your-app.vercel.app/oauth/callback`

### Other Platforms

The app is a static React build and can deploy anywhere:
- Netlify
- AWS S3 + CloudFront
- Firebase Hosting
- GitHub Pages

Just ensure you:
1. Set environment variables in your platform's settings
2. Update OAuth redirect URIs to match your domain
3. Configure proper redirects for the OAuth callback route

## 🛠️ Development

### Project Structure

```
src/
├── components/          # React components
│   ├── Dashboard.tsx   # Main 4-card layout
│   └── MetricCard.tsx  # Reusable metric display
├── hooks/              # Custom React hooks
│   ├── useAuth.ts      # OAuth token management
│   └── useMetrics.ts   # Data fetching logic
├── services/           # API integration services
│   ├── googleAnalytics.ts
│   ├── searchConsole.ts
│   ├── googleAds.ts
│   └── instagram.ts
├── types/              # TypeScript interfaces
│   └── metrics.ts
└── App.tsx
```

### Adding New Platforms

1. **Add Platform Type**
   ```typescript
   // src/types/metrics.ts
   export type Platform = 'google-analytics' | 'search-console' | 'google-ads' | 'instagram' | 'your-platform';
   ```

2. **Create Service**
   ```typescript
   // src/services/yourPlatform.ts
   export async function fetchYourPlatform(accessToken: string): Promise<MetricData> {
     // Implementation
   }
   ```

3. **Add to Dashboard**
   ```typescript
   // src/components/Dashboard.tsx
   const PLATFORM_CONFIGS = {
     'your-platform': {
       title: 'Your Metric',
       icon: <YourIcon />,
     },
   };
   ```

### API Rate Limits

Each platform has different rate limits:
- **Google Analytics**: 100 requests per 100 seconds per user
- **Search Console**: 1,200 queries per minute per site
- **Google Ads**: 15,000 operations per developer token per day
- **Instagram**: 200 calls per hour per user

The app implements intelligent caching (6-hour cache) to stay well within these limits.

## 🐛 Troubleshooting

### Common OAuth Issues

1. **"Invalid redirect_uri"**
   - Check that your OAuth redirect URI exactly matches your deployment URL
   - Include `/oauth/callback` at the end

2. **"Access denied" errors**
   - Ensure all required APIs are enabled in Google Cloud Console
   - Check that your Google/Facebook app has the right permissions

3. **"Invalid developer token" (Google Ads)**
   - Apply for Google Ads API access - approval can take several days
   - Use the exact developer token from Google Ads (not Google Cloud)

### Data Issues

1. **"No data found"**
   - Google Analytics: Ensure GA4 is set up (not Universal Analytics)
   - Search Console: Website must be verified and have data
   - Instagram: Account must be converted to Business type

2. **Stale data**
   - Search Console has a 3-day delay for fresh data
   - Instagram follower counts update in real-time
   - Google Ads may have up to 3-hour delay

### Performance Issues

1. **Slow loading**
   - Check browser network tab for API response times
   - Large Google Analytics properties may take longer to query

2. **Memory issues**
   - Clear localStorage if tokens become corrupted: `localStorage.clear()`

## 📄 License

MIT License - build amazing things with this foundation!

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/amazing-feature`
3. Commit your changes: `git commit -m 'Add amazing feature'`
4. Push to branch: `git push origin feature/amazing-feature`
5. Open a Pull Request

## 📞 Support

- **Issues**: Open a GitHub issue
- **Documentation**: Check the setup sections above
- **API Help**: Refer to platform-specific documentation:
  - [Google Analytics API](https://developers.google.com/analytics/devguides/reporting/core/v4)
  - [Google Search Console API](https://developers.google.com/webmaster-tools/search-console-api-original)
  - [Google Ads API](https://developers.google.com/google-ads/api/docs/start)
  - [Instagram Business API](https://developers.facebook.com/docs/instagram-api)

---

**Built with:** React 18, TypeScript, Tailwind CSS, and Vite

**Time saved:** 9+ minutes per daily metric check ⏰