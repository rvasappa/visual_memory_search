const Anthropic = require('@anthropic-ai/sdk');
const fs = require('fs').promises;
const path = require('path');

class VisionService {
  constructor() {
    this.anthropic = null;
    this.isInitialized = false;
  }

  async initialize() {
    if (this.isInitialized) return;
    
    try {
      if (!process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_API_KEY === 'your_anthropic_api_key_here') {
        console.warn('Anthropic API key not configured. Visual descriptions will be unavailable.');
        return;
      }

      this.anthropic = new Anthropic({
        apiKey: process.env.ANTHROPIC_API_KEY,
      });
      
      this.isInitialized = true;
      console.log('Vision Service initialized successfully with Anthropic Claude');
    } catch (error) {
      console.error('Failed to initialize Vision Service:', error);
      throw error;
    }
  }

  async encodeImageToBase64(imagePath) {
    try {
      const imageBuffer = await fs.readFile(imagePath);
      const base64Image = imageBuffer.toString('base64');
      return base64Image;
    } catch (error) {
      console.error('Failed to encode image to base64:', error);
      throw error;
    }
  }

  getMimeType(imagePath) {
    const ext = path.extname(imagePath).toLowerCase();
    const mimeTypes = {
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.png': 'image/png',
      '.gif': 'image/gif',
      '.bmp': 'image/bmp',
      '.webp': 'image/webp'
    };
    return mimeTypes[ext] || 'image/jpeg';
  }

  async generateVisualDescription(imagePath) {
    try {
      if (!this.isInitialized) {
        await this.initialize();
      }

      if (!this.anthropic) {
        return {
          description: 'Visual analysis temporarily unavailable - using basic processing',
          visualElements: ['screenshot', 'image', 'ui'],
          confidence: 0.5,
          wordCount: 8
        };
      }

      const base64Image = await this.encodeImageToBase64(imagePath);
      const mimeType = this.getMimeType(imagePath);

      const response = await this.anthropic.messages.create({
        model: "claude-3-5-sonnet-20241022",
        max_tokens: 500,
        temperature: 0.3,
        messages: [
          {
            role: "user",
            content: [
              {
                type: "text",
                text: `Analyze this screenshot and provide a detailed description focusing on:

1. UI elements (buttons, forms, menus, icons, colors)
2. Text content and layout
3. Visual hierarchy and design elements
4. Any error messages, notifications, or alerts
5. Application type and context
6. Key interactive elements

Be specific about colors, positions, and visual characteristics that would help someone search for this screenshot later. Focus on searchable visual elements like "blue submit button", "red error message", "navigation menu at top", etc.

Provide a concise but comprehensive description that captures the key visual and functional elements of this interface.`
              },
              {
                type: "image",
                source: {
                  type: "base64",
                  media_type: mimeType,
                  data: base64Image
                }
              }
            ]
          }
        ]
      });

      const description = response.content[0]?.text || '';
      
      // Extract key visual elements for better searchability
      const visualElements = this.extractVisualElements(description);
      
      return {
        description: description,
        visualElements: visualElements,
        confidence: 0.9, // High confidence for Claude
        wordCount: description.split(/\s+/).filter(word => word.length > 0).length
      };
    } catch (error) {
      console.error('Visual description generation failed:', error);
      return {
        description: '',
        visualElements: [],
        confidence: 0,
        wordCount: 0,
        error: error.message
      };
    }
  }

  extractVisualElements(description) {
    const elements = [];
    
    // Extract colors
    const colorRegex = /\b(red|blue|green|yellow|orange|purple|pink|black|white|gray|grey|brown|cyan|magenta|lime|navy|teal|silver|gold|maroon|olive|aqua|fuchsia)\b/gi;
    const colors = description.match(colorRegex) || [];
    elements.push(...colors.map(color => `color:${color.toLowerCase()}`));

    // Extract UI elements
    const uiElements = [
      'button', 'menu', 'form', 'input', 'dropdown', 'checkbox', 'radio',
      'slider', 'toggle', 'tab', 'modal', 'popup', 'dialog', 'alert',
      'notification', 'banner', 'header', 'footer', 'sidebar', 'navbar',
      'icon', 'image', 'video', 'chart', 'graph', 'table', 'list'
    ];
    
    uiElements.forEach(element => {
      if (description.toLowerCase().includes(element)) {
        elements.push(`ui:${element}`);
      }
    });

    // Extract common actions/states
    const states = [
      'error', 'success', 'warning', 'loading', 'disabled', 'active',
      'selected', 'highlighted', 'focused', 'hover', 'clicked'
    ];
    
    states.forEach(state => {
      if (description.toLowerCase().includes(state)) {
        elements.push(`state:${state}`);
      }
    });

    return [...new Set(elements)]; // Remove duplicates
  }

  async generateTags(description, ocrText) {
    try {
      if (!this.anthropic) {
        return this.generateBasicTags(description, ocrText);
      }

      const combinedText = `${description} ${ocrText}`.substring(0, 2000);

      const response = await this.anthropic.messages.create({
        model: "claude-3-5-sonnet-20241022",
        max_tokens: 100,
        temperature: 0.3,
        messages: [
          {
            role: "user",
            content: `Generate 5-10 relevant tags for this screenshot based on its content. Focus on: app type, UI elements, colors, actions, and key features. 

Content: ${combinedText}

Return only comma-separated tags, no explanations. Examples: "login, form, blue button, error message, web app"`
          }
        ]
      });

      const tagsText = response.content[0]?.text || '';
      return tagsText.split(',').map(tag => tag.trim().toLowerCase()).filter(tag => tag.length > 0);
    } catch (error) {
      console.error('Tag generation failed:', error);
      return this.generateBasicTags(description, ocrText);
    }
  }

  generateBasicTags(description, ocrText) {
    const tags = new Set();
    const text = `${description} ${ocrText}`.toLowerCase();

    // Basic app type detection
    const appTypes = {
      'browser': ['chrome', 'firefox', 'safari', 'edge', 'url', 'website'],
      'code': ['code', 'editor', 'vscode', 'github', 'terminal', 'console'],
      'design': ['figma', 'photoshop', 'sketch', 'design', 'ui', 'ux'],
      'communication': ['slack', 'discord', 'teams', 'zoom', 'email', 'chat'],
      'productivity': ['excel', 'word', 'powerpoint', 'notion', 'trello', 'calendar']
    };

    Object.entries(appTypes).forEach(([type, keywords]) => {
      if (keywords.some(keyword => text.includes(keyword))) {
        tags.add(type);
      }
    });

    // Basic UI elements
    const uiElements = ['button', 'form', 'menu', 'modal', 'error', 'success'];
    uiElements.forEach(element => {
      if (text.includes(element)) {
        tags.add(element);
      }
    });

    return Array.from(tags);
  }
}

// Create singleton instance
const visionService = new VisionService();

module.exports = visionService;
