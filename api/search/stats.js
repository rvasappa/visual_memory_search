import mongoose from 'mongoose';

// MongoDB connection
let isConnected = false;

const connectDB = async () => {
  if (isConnected) return;
  
  try {
    await mongoose.connect(process.env.MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    isConnected = true;
    console.log('MongoDB connected successfully');
  } catch (error) {
    console.error('MongoDB connection error:', error);
    throw error;
  }
};

// Screenshot model
const screenshotSchema = new mongoose.Schema({
  originalName: { type: String, required: true },
  filename: { type: String, required: true },
  fileSize: { type: Number, required: true },
  mimeType: { type: String, required: true },
  uploadedAt: { type: Date, default: Date.now },
  processed: { type: Boolean, default: false },
  ocrText: { type: String, default: '' },
  visualDescription: { type: String, default: '' },
  tags: [{ type: String }],
  metadata: {
    width: Number,
    height: Number,
    format: String,
  },
});

const Screenshot = mongoose.models.Screenshot || mongoose.model('Screenshot', screenshotSchema);

export default async function handler(req, res) {
  // Set CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  // Handle preflight requests
  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  // Only allow GET requests
  if (req.method !== 'GET') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  try {
    // Connect to MongoDB
    await connectDB();

    // Get statistics
    const totalScreenshots = await Screenshot.countDocuments();
    const processedScreenshots = await Screenshot.countDocuments({ processed: true });
    const pendingScreenshots = totalScreenshots - processedScreenshots;

    // Get recent uploads (last 7 days)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const recentUploads = await Screenshot.countDocuments({
      uploadedAt: { $gte: sevenDaysAgo }
    });

    // Get total file size
    const sizeAggregation = await Screenshot.aggregate([
      {
        $group: {
          _id: null,
          totalSize: { $sum: '$fileSize' }
        }
      }
    ]);
    const totalSize = sizeAggregation.length > 0 ? sizeAggregation[0].totalSize : 0;

    // Get most common tags
    const tagAggregation = await Screenshot.aggregate([
      { $unwind: '$tags' },
      { $group: { _id: '$tags', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 10 }
    ]);

    const stats = {
      totalScreenshots,
      processedScreenshots,
      pendingScreenshots,
      recentUploads,
      totalSize,
      averageFileSize: totalScreenshots > 0 ? Math.round(totalSize / totalScreenshots) : 0,
      processingRate: totalScreenshots > 0 ? Math.round((processedScreenshots / totalScreenshots) * 100) : 0,
      topTags: tagAggregation.map(tag => ({
        name: tag._id,
        count: tag.count
      })),
      lastUpdated: new Date().toISOString()
    };

    res.status(200).json(stats);

  } catch (error) {
    console.error('Stats error:', error);
    res.status(500).json({ 
      error: 'Failed to fetch statistics', 
      details: error.message 
    });
  }
}
