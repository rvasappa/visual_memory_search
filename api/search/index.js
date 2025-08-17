import mongoose from 'mongoose';
import Fuse from 'fuse.js';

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

// Create text indexes for search
screenshotSchema.index({
  ocrText: 'text',
  visualDescription: 'text',
  tags: 'text',
  originalName: 'text'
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
    const { 
      q: query, 
      limit = 10, 
      minConfidence = 0.1,
      includeProcessing = false 
    } = req.query;

    if (!query || query.trim().length === 0) {
      return res.status(400).json({ 
        error: 'Query parameter "q" is required and cannot be empty' 
      });
    }

    // Connect to MongoDB
    await connectDB();

    const searchQuery = query.trim().toLowerCase();
    const searchLimit = Math.min(parseInt(limit), 20);

    // Build MongoDB query
    const mongoQuery = {
      $or: [
        { ocrText: { $regex: searchQuery, $options: 'i' } },
        { visualDescription: { $regex: searchQuery, $options: 'i' } },
        { tags: { $in: [searchQuery] } },
        { originalName: { $regex: searchQuery, $options: 'i' } }
      ]
    };

    // Add processing filter if needed
    if (!includeProcessing) {
      mongoQuery.processed = true;
    }

    // Fetch screenshots from database
    const screenshots = await Screenshot.find(mongoQuery)
      .limit(searchLimit * 2) // Get more results for fuzzy matching
      .sort({ uploadedAt: -1 });

    // If no direct matches, try text search
    let results = screenshots;
    if (screenshots.length === 0) {
      results = await Screenshot.find(
        { $text: { $search: searchQuery } },
        { score: { $meta: "textScore" } }
      )
      .sort({ score: { $meta: "textScore" } })
      .limit(searchLimit);
    }

    // Setup Fuse.js for fuzzy matching
    const fuseOptions = {
      keys: [
        { name: 'ocrText', weight: 0.4 },
        { name: 'visualDescription', weight: 0.3 },
        { name: 'tags', weight: 0.2 },
        { name: 'originalName', weight: 0.1 }
      ],
      threshold: 0.4,
      includeScore: true
    };

    // Perform fuzzy search if we have results
    let formattedResults = [];
    if (results.length > 0) {
      const fuse = new Fuse(results, fuseOptions);
      const fuseResults = fuse.search(searchQuery);
      
      formattedResults = fuseResults.slice(0, searchLimit).map(result => ({
        id: result.item._id,
        filename: result.item.filename,
        originalName: result.item.originalName,
        uploadedAt: result.item.uploadedAt,
        ocrText: result.item.ocrText,
        visualDescription: result.item.visualDescription,
        tags: result.item.tags,
        metadata: result.item.metadata,
        confidence: Math.round((1 - result.score) * 100) / 100,
        imageUrl: `/api/screenshots/${result.item._id}/image`
      }));
    } else {
      // If no fuzzy matches, return direct results
      formattedResults = results.slice(0, searchLimit).map(screenshot => ({
        id: screenshot._id,
        filename: screenshot.filename,
        originalName: screenshot.originalName,
        uploadedAt: screenshot.uploadedAt,
        ocrText: screenshot.ocrText,
        visualDescription: screenshot.visualDescription,
        tags: screenshot.tags,
        metadata: screenshot.metadata,
        confidence: 0.5,
        imageUrl: `/api/screenshots/${screenshot._id}/image`
      }));
    }

    res.status(200).json({
      query: searchQuery,
      results: formattedResults,
      totalCount: formattedResults.length,
      processingTime: Date.now(),
      pagination: {
        limit: searchLimit,
        returned: formattedResults.length
      }
    });

  } catch (error) {
    console.error('Search error:', error);
    res.status(500).json({ 
      error: 'Search failed',
      message: error.message 
    });
  }
}