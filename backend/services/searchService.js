const Fuse = require('fuse.js');
const natural = require('natural');
const Screenshot = require('../models/Screenshot');

class SearchService {
  constructor() {
    this.stemmer = natural.PorterStemmer;
    this.tokenizer = new natural.WordTokenizer();
    this.tfidf = new natural.TfIdf();
    this.searchIndex = null;
    this.lastIndexUpdate = null;
    this.indexedScreenshotCount = 0;
  }

  // Preprocess query for better matching
  preprocessQuery(query) {
    if (!query) return '';
    
    // Convert to lowercase and remove special characters
    let processed = query.toLowerCase().replace(/[^\w\s]/g, ' ');
    
    // Tokenize and stem words
    const tokens = this.tokenizer.tokenize(processed);
    const stemmed = tokens.map(token => this.stemmer.stem(token));
    
    return {
      original: query,
      processed: processed,
      tokens: tokens,
      stemmed: stemmed.join(' '),
      keywords: this.extractKeywords(processed)
    };
  }

  extractKeywords(text) {
    const keywords = {
      colors: [],
      uiElements: [],
      states: [],
      actions: []
    };

    // Extract colors
    const colorRegex = /\b(red|blue|green|yellow|orange|purple|pink|black|white|gray|grey|brown|cyan|magenta|lime|navy|teal|silver|gold|maroon|olive|aqua|fuchsia)\b/gi;
    keywords.colors = text.match(colorRegex) || [];

    // Extract UI elements
    const uiElements = [
      'button', 'menu', 'form', 'input', 'dropdown', 'checkbox', 'radio',
      'slider', 'toggle', 'tab', 'modal', 'popup', 'dialog', 'alert',
      'notification', 'banner', 'header', 'footer', 'sidebar', 'navbar',
      'icon', 'image', 'video', 'chart', 'graph', 'table', 'list'
    ];
    
    keywords.uiElements = uiElements.filter(element => text.includes(element));

    // Extract states
    const states = [
      'error', 'success', 'warning', 'loading', 'disabled', 'active',
      'selected', 'highlighted', 'focused', 'hover', 'clicked'
    ];
    
    keywords.states = states.filter(state => text.includes(state));

    // Extract actions
    const actions = [
      'click', 'submit', 'cancel', 'save', 'delete', 'edit', 'create',
      'login', 'logout', 'signup', 'download', 'upload', 'search'
    ];
    
    keywords.actions = actions.filter(action => text.includes(action));

    return keywords;
  }

  async buildSearchIndex(screenshots) {
    const fuseOptions = {
      keys: [
        {
          name: 'ocrText',
          weight: 0.4
        },
        {
          name: 'visualDescription',
          weight: 0.3
        },
        {
          name: 'originalName',
          weight: 0.1
        },
        {
          name: 'tags',
          weight: 0.2
        }
      ],
      threshold: 0.6,
      distance: 100,
      minMatchCharLength: 2,
      includeScore: true,
      includeMatches: true,
      ignoreLocation: true
    };

    this.searchIndex = new Fuse(screenshots, fuseOptions);
    this.indexedScreenshotCount = screenshots.length;
    this.lastIndexUpdate = new Date();
    
    // Build TF-IDF index for semantic search
    this.tfidf = new natural.TfIdf();
    screenshots.forEach(screenshot => {
      const document = `${screenshot.ocrText} ${screenshot.visualDescription} ${screenshot.tags.join(' ')}`;
      this.tfidf.addDocument(document);
    });

    console.log(`Search index built with ${screenshots.length} screenshots`);
  }

  async search(query, options = {}) {
    try {
      const {
        limit = 5,
        minConfidence = 0.1,
        includeProcessing = false
      } = options;

      // Get all screenshots from database
      const screenshots = await Screenshot.find(
        includeProcessing ? {} : { processed: true }
      ).sort({ uploadedAt: -1 });

      if (screenshots.length === 0) {
        return {
          results: [],
          totalCount: 0,
          query: query,
          processingTime: 0
        };
      }

      const startTime = Date.now();

      // Rebuild index if needed
      const needsRebuild = !this.searchIndex || 
                          screenshots.length !== this.indexedScreenshotCount;
      
      if (needsRebuild) {
        await this.buildSearchIndex(screenshots);
      }

      const processedQuery = this.preprocessQuery(query);
      
      // Perform multiple search strategies and combine results
      const strategies = [
        this.fuzzySearch(processedQuery, screenshots),
        this.semanticSearch(processedQuery, screenshots),
        this.keywordSearch(processedQuery, screenshots),
        this.visualElementSearch(processedQuery, screenshots)
      ];

      const allResults = await Promise.all(strategies);
      
      // Combine and rank results
      const combinedResults = this.combineSearchResults(allResults, screenshots);
      
      // Filter by confidence and limit results
      const filteredResults = combinedResults
        .filter(result => result.confidence >= minConfidence)
        .slice(0, limit);

      const processingTime = Date.now() - startTime;

      return {
        results: filteredResults,
        totalCount: combinedResults.length,
        query: query,
        processingTime: processingTime,
        strategies: {
          fuzzy: allResults[0] ? allResults[0].length : 0,
          semantic: allResults[1] ? allResults[1].length : 0,
          keyword: allResults[2] ? allResults[2].length : 0,
          visual: allResults[3] ? allResults[3].length : 0
        }
      };
    } catch (error) {
      console.error('Search failed:', error);
      throw error;
    }
  }

  fuzzySearch(processedQuery, screenshots) {
    if (!this.searchIndex) return [];
    
    const results = this.searchIndex.search(processedQuery.original);
    
    return results.map(result => ({
      screenshot: result.item,
      confidence: 1 - result.score, // Fuse.js uses score (lower is better)
      strategy: 'fuzzy',
      matches: result.matches
    }));
  }

  semanticSearch(processedQuery, screenshots) {
    const results = [];
    
    this.tfidf.tfidfs(processedQuery.stemmed, (i, measure) => {
      if (measure > 0 && screenshots[i]) {
        results.push({
          screenshot: screenshots[i],
          confidence: Math.min(measure / 10, 1), // Normalize TF-IDF score
          strategy: 'semantic',
          measure: measure
        });
      }
    });

    return results.sort((a, b) => b.confidence - a.confidence);
  }

  keywordSearch(processedQuery, screenshots) {
    const results = [];
    const keywords = processedQuery.keywords;
    
    screenshots.forEach(screenshot => {
      let score = 0;
      let matches = 0;
      
      const searchText = `${screenshot.ocrText} ${screenshot.visualDescription} ${screenshot.tags.join(' ')}`.toLowerCase();
      
      // Check for exact keyword matches
      processedQuery.tokens.forEach(token => {
        if (searchText.includes(token.toLowerCase())) {
          score += 0.2;
          matches++;
        }
      });

      // Bonus for color matches
      keywords.colors.forEach(color => {
        if (searchText.includes(color.toLowerCase())) {
          score += 0.3;
          matches++;
        }
      });

      // Bonus for UI element matches
      keywords.uiElements.forEach(element => {
        if (searchText.includes(element)) {
          score += 0.25;
          matches++;
        }
      });

      // Bonus for state matches
      keywords.states.forEach(state => {
        if (searchText.includes(state)) {
          score += 0.3;
          matches++;
        }
      });

      if (score > 0) {
        results.push({
          screenshot: screenshot,
          confidence: Math.min(score, 1),
          strategy: 'keyword',
          matches: matches
        });
      }
    });

    return results.sort((a, b) => b.confidence - a.confidence);
  }

  visualElementSearch(processedQuery, screenshots) {
    const results = [];
    const query = processedQuery.processed;
    
    // Look for visual patterns in the query
    const visualPatterns = [
      { pattern: /error|alert|warning|danger/i, boost: 0.4 },
      { pattern: /success|complete|done|green/i, boost: 0.3 },
      { pattern: /button|click|press/i, boost: 0.3 },
      { pattern: /form|input|field/i, boost: 0.3 },
      { pattern: /menu|navigation|nav/i, boost: 0.3 },
      { pattern: /modal|popup|dialog/i, boost: 0.4 },
      { pattern: /loading|spinner|progress/i, boost: 0.3 }
    ];

    screenshots.forEach(screenshot => {
      let score = 0;
      const description = screenshot.visualDescription.toLowerCase();
      
      visualPatterns.forEach(({ pattern, boost }) => {
        if (pattern.test(query) && pattern.test(description)) {
          score += boost;
        }
      });

      if (score > 0) {
        results.push({
          screenshot: screenshot,
          confidence: Math.min(score, 1),
          strategy: 'visual',
          patterns: visualPatterns.filter(({ pattern }) => 
            pattern.test(query) && pattern.test(description)
          ).length
        });
      }
    });

    return results.sort((a, b) => b.confidence - a.confidence);
  }

  combineSearchResults(strategiesResults, screenshots) {
    const scoreMap = new Map();
    
    // Combine scores from different strategies
    strategiesResults.forEach((results, strategyIndex) => {
      const strategyWeights = [0.3, 0.3, 0.25, 0.15]; // fuzzy, semantic, keyword, visual
      
      // Ensure results is an array before iterating
      if (!results || !Array.isArray(results)) {
        return;
      }
      
      results.forEach(result => {
        const id = result.screenshot._id.toString();
        const weightedScore = result.confidence * strategyWeights[strategyIndex];
        
        if (scoreMap.has(id)) {
          const existing = scoreMap.get(id);
          existing.confidence += weightedScore;
          existing.strategies.push(result.strategy);
          existing.strategyCounts[result.strategy] = (existing.strategyCounts[result.strategy] || 0) + 1;
        } else {
          scoreMap.set(id, {
            screenshot: result.screenshot,
            confidence: weightedScore,
            strategies: [result.strategy],
            strategyCounts: { [result.strategy]: 1 }
          });
        }
      });
    });

    // Convert to array and normalize confidence scores
    const combinedResults = Array.from(scoreMap.values());
    
    // Boost results that matched multiple strategies
    combinedResults.forEach(result => {
      const strategyBonus = (result.strategies.length - 1) * 0.1;
      result.confidence = Math.min(result.confidence + strategyBonus, 1);
    });

    return combinedResults.sort((a, b) => b.confidence - a.confidence);
  }

  async getSuggestions(query, limit = 5) {
    try {
      const screenshots = await Screenshot.find({ processed: true })
        .select('tags ocrText visualDescription')
        .limit(100);

      const suggestions = new Set();
      const queryLower = query.toLowerCase();

      screenshots.forEach(screenshot => {
        // Extract suggestions from tags
        screenshot.tags.forEach(tag => {
          if (tag.includes(queryLower) && tag !== queryLower) {
            suggestions.add(tag);
          }
        });

        // Extract suggestions from common phrases in OCR text
        const ocrWords = screenshot.ocrText.toLowerCase().split(/\s+/);
        ocrWords.forEach(word => {
          if (word.includes(queryLower) && word.length > queryLower.length) {
            suggestions.add(word);
          }
        });
      });

      return Array.from(suggestions).slice(0, limit);
    } catch (error) {
      console.error('Failed to get suggestions:', error);
      return [];
    }
  }
}

// Create singleton instance
const searchService = new SearchService();

module.exports = searchService;
