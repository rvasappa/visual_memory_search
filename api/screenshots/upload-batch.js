import mongoose from 'mongoose';
import multer from 'multer';
import { promisify } from 'util';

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

// Configure multer for memory storage
const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE) || 10 * 1024 * 1024, // 10MB
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'), false);
    }
  },
});

// Convert multer middleware to work with serverless
const uploadMiddleware = promisify(upload.array('screenshots', 10));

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

  // Only allow POST requests
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  try {
    // Connect to MongoDB
    await connectDB();

    // Handle file upload
    await uploadMiddleware(req, res);

    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ error: 'No files uploaded' });
    }

    const uploadedScreenshots = [];
    const errors = [];

    // Process each uploaded file
    for (const file of req.files) {
      try {
        // Create screenshot document
        const screenshot = new Screenshot({
          originalName: file.originalname,
          filename: `${Date.now()}-${file.originalname}`,
          fileSize: file.size,
          mimeType: file.mimetype,
          uploadedAt: new Date(),
          processed: false, // Will be processed asynchronously
        });

        await screenshot.save();
        uploadedScreenshots.push(screenshot);

        // TODO: Add async processing for OCR and visual analysis
        // For now, just mark as processed to avoid errors
        setTimeout(async () => {
          try {
            screenshot.processed = true;
            screenshot.ocrText = 'Processing completed - OCR text would be extracted here';
            screenshot.visualDescription = 'Visual analysis would be performed here';
            screenshot.tags = ['uploaded', 'pending-analysis'];
            await screenshot.save();
          } catch (error) {
            console.error('Error updating screenshot:', error);
          }
        }, 1000);

      } catch (error) {
        console.error('Error processing file:', file.originalname, error);
        errors.push({
          filename: file.originalname,
          error: error.message,
        });
      }
    }

    res.status(200).json({
      message: `Successfully uploaded ${uploadedScreenshots.length} screenshot${uploadedScreenshots.length !== 1 ? 's' : ''}`,
      screenshots: uploadedScreenshots,
      errors: errors.length > 0 ? errors : undefined,
    });

  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ 
      error: 'Upload failed', 
      details: error.message 
    });
  }
}

export const config = {
  api: {
    bodyParser: false, // Disable body parsing for file uploads
  },
};
