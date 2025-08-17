const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs').promises;
const sharp = require('sharp');
const Screenshot = require('../models/Screenshot');
const ocrService = require('../services/ocrService');
const visionService = require('../services/visionService');

const router = express.Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: async (req, file, cb) => {
    const uploadDir = path.join(__dirname, '../uploads');
    try {
      await fs.mkdir(uploadDir, { recursive: true });
      cb(null, uploadDir);
    } catch (error) {
      cb(error);
    }
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    cb(null, `screenshot-${uniqueSuffix}${ext}`);
  }
});

const fileFilter = (req, file, cb) => {
  const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/bmp', 'image/webp'];
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file type. Only image files are allowed.'), false);
  }
};

const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE) || 10 * 1024 * 1024, // 10MB default
    files: 10 // Maximum 10 files at once
  }
});

// Upload single screenshot
router.post('/upload', upload.single('screenshot'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    // Get image metadata
    const metadata = await sharp(req.file.path).metadata();

    // Create screenshot record
    const screenshot = new Screenshot({
      filename: req.file.filename,
      originalName: req.file.originalname,
      filePath: req.file.path,
      fileSize: req.file.size,
      mimeType: req.file.mimetype,
      metadata: {
        width: metadata.width,
        height: metadata.height,
        format: metadata.format
      }
    });

    await screenshot.save();

    // Process screenshot asynchronously
    processScreenshotAsync(screenshot._id);

    res.status(201).json({
      message: 'Screenshot uploaded successfully',
      screenshot: {
        id: screenshot._id,
        filename: screenshot.filename,
        originalName: screenshot.originalName,
        fileSize: screenshot.fileSize,
        uploadedAt: screenshot.uploadedAt,
        processed: screenshot.processed
      }
    });
  } catch (error) {
    console.error('Upload error:', error);
    
    // Clean up uploaded file if database save failed
    if (req.file && req.file.path) {
      try {
        await fs.unlink(req.file.path);
      } catch (cleanupError) {
        console.error('Failed to cleanup uploaded file:', cleanupError);
      }
    }

    res.status(500).json({ error: 'Failed to upload screenshot' });
  }
});

// Upload multiple screenshots
router.post('/upload-batch', upload.array('screenshots', 10), async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ error: 'No files uploaded' });
    }

    const uploadedScreenshots = [];
    const errors = [];

    for (const file of req.files) {
      try {
        // Get image metadata
        const metadata = await sharp(file.path).metadata();

        // Create screenshot record
        const screenshot = new Screenshot({
          filename: file.filename,
          originalName: file.originalname,
          filePath: file.path,
          fileSize: file.size,
          mimeType: file.mimetype,
          metadata: {
            width: metadata.width,
            height: metadata.height,
            format: metadata.format
          }
        });

        await screenshot.save();
        
        uploadedScreenshots.push({
          id: screenshot._id,
          filename: screenshot.filename,
          originalName: screenshot.originalName,
          fileSize: screenshot.fileSize,
          uploadedAt: screenshot.uploadedAt,
          processed: screenshot.processed
        });

        // Process screenshot asynchronously
        processScreenshotAsync(screenshot._id);
      } catch (error) {
        console.error(`Failed to process file ${file.originalname}:`, error);
        errors.push({
          filename: file.originalname,
          error: error.message
        });

        // Clean up failed file
        try {
          await fs.unlink(file.path);
        } catch (cleanupError) {
          console.error('Failed to cleanup file:', cleanupError);
        }
      }
    }

    res.status(201).json({
      message: `${uploadedScreenshots.length} screenshots uploaded successfully`,
      screenshots: uploadedScreenshots,
      errors: errors
    });
  } catch (error) {
    console.error('Batch upload error:', error);
    res.status(500).json({ error: 'Failed to upload screenshots' });
  }
});

// Get all screenshots
router.get('/', async (req, res) => {
  try {
    const { page = 1, limit = 20, processed } = req.query;
    const skip = (page - 1) * limit;

    const filter = {};
    if (processed !== undefined) {
      filter.processed = processed === 'true';
    }

    const screenshots = await Screenshot.find(filter)
      .sort({ uploadedAt: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .select('-filePath'); // Don't expose file paths

    const total = await Screenshot.countDocuments(filter);

    res.json({
      screenshots,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Failed to get screenshots:', error);
    res.status(500).json({ error: 'Failed to retrieve screenshots' });
  }
});

// Get single screenshot
router.get('/:id', async (req, res) => {
  try {
    const screenshot = await Screenshot.findById(req.params.id);
    
    if (!screenshot) {
      return res.status(404).json({ error: 'Screenshot not found' });
    }

    res.json(screenshot);
  } catch (error) {
    console.error('Failed to get screenshot:', error);
    res.status(500).json({ error: 'Failed to retrieve screenshot' });
  }
});

// Delete screenshot
router.delete('/:id', async (req, res) => {
  try {
    const screenshot = await Screenshot.findById(req.params.id);
    
    if (!screenshot) {
      return res.status(404).json({ error: 'Screenshot not found' });
    }

    // Delete file from filesystem
    try {
      await fs.unlink(screenshot.filePath);
    } catch (fileError) {
      console.warn('Failed to delete file:', fileError);
    }

    // Delete from database
    await Screenshot.findByIdAndDelete(req.params.id);

    res.json({ message: 'Screenshot deleted successfully' });
  } catch (error) {
    console.error('Failed to delete screenshot:', error);
    res.status(500).json({ error: 'Failed to delete screenshot' });
  }
});

// Get processing status
router.get('/:id/status', async (req, res) => {
  try {
    const screenshot = await Screenshot.findById(req.params.id)
      .select('processed processingError uploadedAt');
    
    if (!screenshot) {
      return res.status(404).json({ error: 'Screenshot not found' });
    }

    res.json({
      processed: screenshot.processed,
      error: screenshot.processingError,
      uploadedAt: screenshot.uploadedAt
    });
  } catch (error) {
    console.error('Failed to get processing status:', error);
    res.status(500).json({ error: 'Failed to get processing status' });
  }
});

// Reprocess screenshot
router.post('/:id/reprocess', async (req, res) => {
  try {
    const screenshot = await Screenshot.findById(req.params.id);
    
    if (!screenshot) {
      return res.status(404).json({ error: 'Screenshot not found' });
    }

    // Reset processing status
    screenshot.processed = false;
    screenshot.processingError = null;
    screenshot.ocrText = '';
    screenshot.visualDescription = '';
    screenshot.tags = [];
    
    await screenshot.save();

    // Process screenshot asynchronously
    processScreenshotAsync(screenshot._id);

    res.json({ message: 'Screenshot reprocessing started' });
  } catch (error) {
    console.error('Failed to reprocess screenshot:', error);
    res.status(500).json({ error: 'Failed to reprocess screenshot' });
  }
});

// Serve screenshot image
router.get('/:id/image', async (req, res) => {
  try {
    const screenshot = await Screenshot.findById(req.params.id);
    
    if (!screenshot) {
      return res.status(404).json({ error: 'Screenshot not found' });
    }

    // Check if file exists
    try {
      await fs.access(screenshot.filePath);
    } catch (error) {
      return res.status(404).json({ error: 'Image file not found' });
    }

    // Set appropriate headers
    res.setHeader('Content-Type', screenshot.mimeType);
    res.setHeader('Cache-Control', 'public, max-age=86400'); // Cache for 1 day
    
    // Send file
    res.sendFile(path.resolve(screenshot.filePath));
  } catch (error) {
    console.error('Failed to serve image:', error);
    res.status(500).json({ error: 'Failed to serve image' });
  }
});

// Async function to process screenshots
async function processScreenshotAsync(screenshotId) {
  try {
    const screenshot = await Screenshot.findById(screenshotId);
    if (!screenshot) {
      console.error('Screenshot not found for processing:', screenshotId);
      return;
    }

    console.log(`Processing screenshot: ${screenshot.filename}`);

    // Extract OCR text
    const ocrResult = await ocrService.extractText(screenshot.filePath);
    screenshot.ocrText = ocrResult.text || '';

    // Generate visual description (handle errors gracefully)
    try {
      const visionResult = await visionService.generateVisualDescription(screenshot.filePath);
      screenshot.visualDescription = visionResult.description || '';
    } catch (visionError) {
      console.error('Visual description generation failed:', visionError);
      screenshot.visualDescription = '';
    }

    // Generate tags (handle errors gracefully)
    try {
      const tags = await visionService.generateTags(screenshot.visualDescription, screenshot.ocrText);
      screenshot.tags = tags;
    } catch (tagError) {
      console.error('Tag generation failed:', tagError);
      screenshot.tags = [];
    }

    // Mark as processed even if vision services failed (OCR is the core functionality)
    screenshot.processed = true;
    screenshot.processingError = null;

    await screenshot.save();

    console.log(`Successfully processed screenshot: ${screenshot.filename}`);
  } catch (error) {
    console.error(`Failed to process screenshot ${screenshotId}:`, error);
    
    // Update screenshot with error
    try {
      await Screenshot.findByIdAndUpdate(screenshotId, {
        processed: false,
        processingError: error.message
      });
    } catch (updateError) {
      console.error('Failed to update screenshot with error:', updateError);
    }
  }
}

module.exports = router;
