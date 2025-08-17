const Tesseract = require('tesseract.js');
const sharp = require('sharp');
const path = require('path');

class OCRService {
  constructor() {
    this.worker = null;
    this.isInitialized = false;
  }

  async initialize() {
    if (this.isInitialized) return;
    
    try {
      this.worker = await Tesseract.createWorker('eng');
      await this.worker.setParameters({
        tessedit_pageseg_mode: Tesseract.PSM.AUTO,
        tessedit_char_whitelist: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 .,!?@#$%^&*()_+-=[]{}|;:\'",.<>/?`~'
      });
      this.isInitialized = true;
      console.log('OCR Service initialized successfully');
    } catch (error) {
      console.error('Failed to initialize OCR Service:', error);
      throw error;
    }
  }

  async preprocessImage(imagePath) {
    try {
      const processedPath = imagePath.replace(/\.(jpg|jpeg|png|gif|bmp|webp)$/i, '_processed.png');
      
      await sharp(imagePath)
        .resize(null, 1080, { 
          withoutEnlargement: true,
          fit: 'inside'
        })
        .normalize()
        .sharpen()
        .png({ quality: 90 })
        .toFile(processedPath);
      
      return processedPath;
    } catch (error) {
      console.error('Image preprocessing failed:', error);
      return imagePath; // Return original if preprocessing fails
    }
  }

  async extractText(imagePath) {
    try {
      if (!this.isInitialized) {
        await this.initialize();
      }

      // Preprocess image for better OCR results
      const processedImagePath = await this.preprocessImage(imagePath);

      const { data: { text, confidence } } = await this.worker.recognize(processedImagePath);
      
      // Clean up processed image if it's different from original
      if (processedImagePath !== imagePath) {
        const fs = require('fs').promises;
        try {
          await fs.unlink(processedImagePath);
        } catch (cleanupError) {
          console.warn('Failed to cleanup processed image:', cleanupError);
        }
      }

      // Clean and normalize the extracted text
      const cleanedText = this.cleanText(text);
      
      return {
        text: cleanedText,
        confidence: confidence,
        wordCount: cleanedText.split(/\s+/).filter(word => word.length > 0).length
      };
    } catch (error) {
      console.error('OCR extraction failed:', error);
      return {
        text: '',
        confidence: 0,
        wordCount: 0,
        error: error.message
      };
    }
  }

  cleanText(text) {
    if (!text) return '';
    
    return text
      .replace(/\n+/g, ' ') // Replace multiple newlines with single space
      .replace(/\s+/g, ' ') // Replace multiple spaces with single space
      .replace(/[^\w\s.,!?@#$%^&*()_+\-=\[\]{}|;:'",.<>/?`~]/g, '') // Remove special characters
      .trim();
  }

  async terminate() {
    if (this.worker && this.isInitialized) {
      try {
        await this.worker.terminate();
        this.isInitialized = false;
        console.log('OCR Service terminated');
      } catch (error) {
        console.error('Error terminating OCR Service:', error);
      }
    }
  }
}

// Create singleton instance
const ocrService = new OCRService();

// Graceful shutdown
process.on('SIGINT', async () => {
  await ocrService.terminate();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  await ocrService.terminate();
  process.exit(0);
});

module.exports = ocrService;
