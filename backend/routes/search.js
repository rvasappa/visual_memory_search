const express = require('express');
const searchService = require('../services/searchService');

const router = express.Router();

// Search screenshots
router.get('/', async (req, res) => {
  try {
    const { 
      q: query, 
      limit = 5, 
      minConfidence = 0.1,
      includeProcessing = false 
    } = req.query;

    if (!query || query.trim().length === 0) {
      return res.status(400).json({ 
        error: 'Query parameter "q" is required and cannot be empty' 
      });
    }

    const options = {
      limit: Math.min(parseInt(limit), 20), // Cap at 20 results
      minConfidence: parseFloat(minConfidence),
      includeProcessing: includeProcessing === 'true'
    };

    const results = await searchService.search(query.trim(), options);

    // Format results for frontend
    const formattedResults = results.results.map(result => ({
      id: result.screenshot._id,
      filename: result.screenshot.filename,
      originalName: result.screenshot.originalName,
      uploadedAt: result.screenshot.uploadedAt,
      ocrText: result.screenshot.ocrText,
      visualDescription: result.screenshot.visualDescription,
      tags: result.screenshot.tags,
      metadata: result.screenshot.metadata,
      confidence: Math.round(result.confidence * 100) / 100, // Round to 2 decimal places
      strategies: result.strategies,
      strategyCounts: result.strategyCounts,
      imageUrl: `/api/screenshots/${result.screenshot._id}/image`
    }));

    res.json({
      query: results.query,
      results: formattedResults,
      totalCount: results.totalCount,
      processingTime: results.processingTime,
      strategies: results.strategies,
      pagination: {
        limit: options.limit,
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
});

// Get search suggestions
router.get('/suggestions', async (req, res) => {
  try {
    const { q: query, limit = 5 } = req.query;

    if (!query || query.trim().length < 2) {
      return res.json({ suggestions: [] });
    }

    const suggestions = await searchService.getSuggestions(
      query.trim(), 
      Math.min(parseInt(limit), 10)
    );

    res.json({ 
      query: query.trim(),
      suggestions 
    });
  } catch (error) {
    console.error('Suggestions error:', error);
    res.status(500).json({ 
      error: 'Failed to get suggestions',
      message: error.message 
    });
  }
});

// Advanced search with filters
router.post('/advanced', async (req, res) => {
  try {
    const {
      query,
      filters = {},
      options = {}
    } = req.body;

    if (!query || query.trim().length === 0) {
      return res.status(400).json({ 
        error: 'Query is required and cannot be empty' 
      });
    }

    // Apply filters to search options
    const searchOptions = {
      limit: Math.min(parseInt(options.limit) || 5, 20),
      minConfidence: parseFloat(options.minConfidence) || 0.1,
      includeProcessing: options.includeProcessing === true
    };

    // TODO: Implement advanced filtering logic
    // For now, use basic search
    const results = await searchService.search(query.trim(), searchOptions);

    // Apply post-search filters
    let filteredResults = results.results;

    // Filter by date range
    if (filters.dateFrom || filters.dateTo) {
      filteredResults = filteredResults.filter(result => {
        const uploadDate = new Date(result.screenshot.uploadedAt);
        if (filters.dateFrom && uploadDate < new Date(filters.dateFrom)) {
          return false;
        }
        if (filters.dateTo && uploadDate > new Date(filters.dateTo)) {
          return false;
        }
        return true;
      });
    }

    // Filter by tags
    if (filters.tags && filters.tags.length > 0) {
      filteredResults = filteredResults.filter(result => {
        return filters.tags.some(tag => 
          result.screenshot.tags.includes(tag.toLowerCase())
        );
      });
    }

    // Filter by file size
    if (filters.minFileSize || filters.maxFileSize) {
      filteredResults = filteredResults.filter(result => {
        const fileSize = result.screenshot.fileSize;
        if (filters.minFileSize && fileSize < filters.minFileSize) {
          return false;
        }
        if (filters.maxFileSize && fileSize > filters.maxFileSize) {
          return false;
        }
        return true;
      });
    }

    // Format results
    const formattedResults = filteredResults.map(result => ({
      id: result.screenshot._id,
      filename: result.screenshot.filename,
      originalName: result.screenshot.originalName,
      uploadedAt: result.screenshot.uploadedAt,
      ocrText: result.screenshot.ocrText,
      visualDescription: result.screenshot.visualDescription,
      tags: result.screenshot.tags,
      metadata: result.screenshot.metadata,
      confidence: Math.round(result.confidence * 100) / 100,
      strategies: result.strategies,
      strategyCounts: result.strategyCounts,
      imageUrl: `/api/screenshots/${result.screenshot._id}/image`
    }));

    res.json({
      query: results.query,
      results: formattedResults,
      totalCount: filteredResults.length,
      originalCount: results.totalCount,
      processingTime: results.processingTime,
      filters: filters,
      strategies: results.strategies
    });
  } catch (error) {
    console.error('Advanced search error:', error);
    res.status(500).json({ 
      error: 'Advanced search failed',
      message: error.message 
    });
  }
});

// Get search analytics/stats
router.get('/stats', async (req, res) => {
  try {
    const Screenshot = require('../models/Screenshot');
    
    const stats = await Screenshot.aggregate([
      {
        $group: {
          _id: null,
          totalScreenshots: { $sum: 1 },
          processedScreenshots: {
            $sum: { $cond: [{ $eq: ['$processed', true] }, 1, 0] }
          },
          averageFileSize: { $avg: '$fileSize' },
          totalFileSize: { $sum: '$fileSize' },
          averageOcrLength: { $avg: { $strLenCP: '$ocrText' } },
          averageDescriptionLength: { $avg: { $strLenCP: '$visualDescription' } }
        }
      }
    ]);

    const tagStats = await Screenshot.aggregate([
      { $unwind: '$tags' },
      { $group: { _id: '$tags', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 20 }
    ]);

    const recentUploads = await Screenshot.find()
      .sort({ uploadedAt: -1 })
      .limit(5)
      .select('originalName uploadedAt processed');

    res.json({
      overview: stats[0] || {
        totalScreenshots: 0,
        processedScreenshots: 0,
        averageFileSize: 0,
        totalFileSize: 0,
        averageOcrLength: 0,
        averageDescriptionLength: 0
      },
      topTags: tagStats,
      recentUploads: recentUploads
    });
  } catch (error) {
    console.error('Stats error:', error);
    res.status(500).json({ 
      error: 'Failed to get search stats',
      message: error.message 
    });
  }
});

module.exports = router;
