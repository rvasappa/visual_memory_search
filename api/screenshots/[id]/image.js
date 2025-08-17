import mongoose from 'mongoose';
import fs from 'fs';
import path from 'path';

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
  filePath: { type: String },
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
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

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
    // Extract ID from the URL path
    const { id } = req.query;
    
    if (!id) {
      return res.status(400).json({ error: 'Screenshot ID is required' });
    }

    // Connect to MongoDB
    await connectDB();

    // Find the screenshot
    const screenshot = await Screenshot.findById(id);
    
    if (!screenshot) {
      return res.status(404).json({ error: 'Screenshot not found' });
    }

    // For Vercel deployment, we'll return a placeholder or the image URL
    // In a real scenario, you'd store images in a cloud service like S3
    // and return the URL or proxy the image
    
    // If you have the image stored locally (won't work on Vercel)
    // you'd need to use a cloud storage service instead
    
    // For now, return a placeholder response
    res.status(200).json({
      message: 'Image serving requires cloud storage integration',
      screenshot: {
        id: screenshot._id,
        filename: screenshot.filename,
        mimeType: screenshot.mimeType,
        uploadedAt: screenshot.uploadedAt
      },
      suggestion: 'Consider using AWS S3, Cloudinary, or Vercel Blob Storage for image storage'
    });

  } catch (error) {
    console.error('Image serving error:', error);
    res.status(500).json({ 
      error: 'Failed to serve image', 
      details: error.message 
    });
  }
}