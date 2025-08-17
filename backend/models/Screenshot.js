const mongoose = require('mongoose');

const screenshotSchema = new mongoose.Schema({
  filename: {
    type: String,
    required: true,
    unique: true
  },
  originalName: {
    type: String,
    required: true
  },
  filePath: {
    type: String,
    required: true
  },
  fileSize: {
    type: Number,
    required: true
  },
  mimeType: {
    type: String,
    required: true
  },
  uploadedAt: {
    type: Date,
    default: Date.now
  },
  ocrText: {
    type: String,
    default: ''
  },
  visualDescription: {
    type: String,
    default: ''
  },
  metadata: {
    width: Number,
    height: Number,
    format: String
  },
  tags: [{
    type: String,
    lowercase: true,
    trim: true
  }],
  processed: {
    type: Boolean,
    default: false
  },
  processingError: {
    type: String,
    default: null
  }
}, {
  timestamps: true
});

// Create text indexes for search functionality
screenshotSchema.index({
  ocrText: 'text',
  visualDescription: 'text',
  originalName: 'text',
  tags: 'text'
});

// Add compound index for efficient queries
screenshotSchema.index({ processed: 1, uploadedAt: -1 });

module.exports = mongoose.model('Screenshot', screenshotSchema);
