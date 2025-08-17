# Vercel Environment Variables Setup

To properly deploy this application on Vercel, you need to configure the following environment variables in your Vercel project settings:

## Required Environment Variables

1. **MONGODB_URI**
   - Your MongoDB connection string
   - Example: `mongodb+srv://username:password@cluster.mongodb.net/visual-memory-search?retryWrites=true&w=majority`

2. **ANTHROPIC_API_KEY** (Optional - for visual analysis)
   - Your Anthropic API key for Claude vision capabilities
   - Get it from: https://console.anthropic.com/

3. **MAX_FILE_SIZE** (Optional)
   - Maximum file size for uploads in bytes
   - Default: `10485760` (10MB)

## How to Add Environment Variables in Vercel

1. Go to your Vercel project dashboard
2. Navigate to Settings → Environment Variables
3. Add each variable with its value
4. Select which environments to apply them to (Production, Preview, Development)
5. Click "Save"

## Important Notes

- The frontend will automatically use `/api` as the API endpoint when deployed
- Make sure MongoDB Atlas allows connections from Vercel's IP addresses (or enable access from anywhere)
- After adding environment variables, redeploy your application for changes to take effect

## Testing the API

Once deployed, you can test the API endpoints:

- Health Check: `https://your-app.vercel.app/api/health`
- Search Stats: `https://your-app.vercel.app/api/search/stats`
- Search: `https://your-app.vercel.app/api/search?q=your-query`