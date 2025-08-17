// Health check endpoint for Vercel serverless function
export default function handler(req, res) {
  // Set CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  // Handle preflight requests
  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  // Only allow GET requests for health check
  if (req.method !== 'GET') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const envStatus = {
    MONGODB_URI: !!process.env.MONGODB_URI,
    ANTHROPIC_API_KEY: !!process.env.ANTHROPIC_API_KEY,
    MAX_FILE_SIZE: process.env.MAX_FILE_SIZE || '10485760'
  };

  res.status(200).json({
    status: 'healthy',
    message: 'Visual Memory Search API is running',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'production',
    envConfigured: envStatus,
    endpoints: {
      health: '/api/health',
      search: '/api/search',
      searchStats: '/api/search/stats',
      upload: '/api/screenshots/upload-batch',
      test: '/api/test'
    }
  });
}
