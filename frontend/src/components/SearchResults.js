import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Eye, Clock, Tag, Zap, Image as ImageIcon, FileText, Maximize2 } from 'lucide-react';
import { getScreenshotImageUrl, formatDate, getConfidenceColor, truncateText, highlightText } from '../services/api';

const SearchResults = ({ results, query, isLoading }) => {
  const [selectedImage, setSelectedImage] = useState(null);
  const [imageLoadErrors, setImageLoadErrors] = useState(new Set());

  const handleImageError = (imageId) => {
    setImageLoadErrors(prev => new Set([...prev, imageId]));
  };

  const handleImageClick = (result) => {
    setSelectedImage(result);
  };

  const closeModal = () => {
    setSelectedImage(null);
  };

  if (isLoading) {
    return (
      <div className="card p-8">
        <div className="flex items-center justify-center space-x-3">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
          <span className="text-lg text-gray-600">Searching your screenshots...</span>
        </div>
      </div>
    );
  }

  if (results?.error) {
    return (
      <div className="card p-8 border-red-200 bg-red-50">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 bg-red-100 rounded-full flex items-center justify-center">
            <span className="text-red-600 text-sm">!</span>
          </div>
          <div>
            <h3 className="text-lg font-semibold text-red-900">Search Error</h3>
            <p className="text-red-700">{results.error}</p>
          </div>
        </div>
      </div>
    );
  }

  if (!results?.results || results.results.length === 0) {
    return (
      <div className="card p-8 text-center">
        <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <ImageIcon className="w-8 h-8 text-gray-400" />
        </div>
        <h3 className="text-xl font-semibold text-gray-900 mb-2">No Results Found</h3>
        <p className="text-gray-600 mb-4">
          No screenshots match your search for "{query}". Try different keywords or upload more screenshots.
        </p>
        <div className="text-sm text-gray-500">
          <p>Search tips:</p>
          <ul className="mt-2 space-y-1">
            <li>• Try broader terms like "button" instead of "blue submit button"</li>
            <li>• Search for UI elements like "modal", "form", or "error"</li>
            <li>• Use descriptive words about colors, shapes, or text content</li>
          </ul>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Search Summary */}
      <div className="card p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <Zap className="w-5 h-5 text-primary-600" />
              <span className="text-lg font-semibold text-gray-900">
                Found {results.results.length} result{results.results.length !== 1 ? 's' : ''}
              </span>
            </div>
            <div className="text-sm text-gray-500">
              in {results.processingTime}ms
            </div>
          </div>
          <div className="text-sm text-gray-500">
            Query: "<span className="font-medium text-gray-700">{query}</span>"
          </div>
        </div>
        
        {results.strategies && (
          <div className="mt-4 flex items-center space-x-4 text-xs text-gray-500">
            <span>Search strategies used:</span>
            {Object.entries(results.strategies).map(([strategy, count]) => (
              count > 0 && (
                <span key={strategy} className="tag tag-primary">
                  {strategy}: {count}
                </span>
              )
            ))}
          </div>
        )}
      </div>

      {/* Results Grid */}
      <div className="grid gap-6">
        <AnimatePresence>
          {results.results.map((result, index) => (
            <motion.div
              key={result.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className="card-hover p-6"
            >
              <div className="flex gap-6">
                {/* Screenshot Image */}
                <div className="flex-shrink-0">
                  <div className="relative group">
                    {!imageLoadErrors.has(result.id) ? (
                      <img
                        src={getScreenshotImageUrl(result.id)}
                        alt={result.originalName}
                        className="w-48 h-32 object-cover rounded-lg border border-gray-200 image-zoom cursor-pointer"
                        onClick={() => handleImageClick(result)}
                        onError={() => handleImageError(result.id)}
                      />
                    ) : (
                      <div className="w-48 h-32 bg-gray-100 rounded-lg border border-gray-200 flex items-center justify-center">
                        <ImageIcon className="w-8 h-8 text-gray-400" />
                      </div>
                    )}
                    
                    {/* Overlay on hover */}
                    <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-20 transition-all duration-200 rounded-lg flex items-center justify-center opacity-0 group-hover:opacity-100">
                      <Maximize2 className="w-6 h-6 text-white" />
                    </div>
                  </div>
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900 truncate">
                        {result.originalName}
                      </h3>
                      <div className="flex items-center space-x-4 mt-1 text-sm text-gray-500">
                        <div className="flex items-center space-x-1">
                          <Clock className="w-4 h-4" />
                          <span>{formatDate(result.uploadedAt)}</span>
                        </div>
                        {result.metadata && (
                          <span>
                            {result.metadata.width} × {result.metadata.height}
                          </span>
                        )}
                      </div>
                    </div>
                    
                    {/* Confidence Score */}
                    <div className={`px-3 py-1 rounded-full text-sm font-medium ${getConfidenceColor(result.confidence)}`}>
                      {Math.round(result.confidence * 100)}% match
                    </div>
                  </div>

                  {/* OCR Text */}
                  {result.ocrText && (
                    <div className="mb-3">
                      <div className="flex items-center space-x-2 mb-2">
                        <FileText className="w-4 h-4 text-gray-400" />
                        <span className="text-sm font-medium text-gray-700">Text Content</span>
                      </div>
                      <p 
                        className="text-sm text-gray-600 bg-gray-50 p-3 rounded-lg"
                        dangerouslySetInnerHTML={{
                          __html: highlightText(truncateText(result.ocrText, 200), query)
                        }}
                      />
                    </div>
                  )}

                  {/* Visual Description */}
                  {result.visualDescription && (
                    <div className="mb-3">
                      <div className="flex items-center space-x-2 mb-2">
                        <Eye className="w-4 h-4 text-gray-400" />
                        <span className="text-sm font-medium text-gray-700">Visual Description</span>
                      </div>
                      <p 
                        className="text-sm text-gray-600 bg-blue-50 p-3 rounded-lg"
                        dangerouslySetInnerHTML={{
                          __html: highlightText(truncateText(result.visualDescription, 200), query)
                        }}
                      />
                    </div>
                  )}

                  {/* Tags */}
                  {result.tags && result.tags.length > 0 && (
                    <div>
                      <div className="flex items-center space-x-2 mb-2">
                        <Tag className="w-4 h-4 text-gray-400" />
                        <span className="text-sm font-medium text-gray-700">Tags</span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {result.tags.slice(0, 8).map((tag, tagIndex) => (
                          <span key={tagIndex} className="tag">
                            {tag}
                          </span>
                        ))}
                        {result.tags.length > 8 && (
                          <span className="tag">+{result.tags.length - 8} more</span>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Search Strategy Info */}
                  {result.strategies && result.strategies.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-gray-100">
                      <div className="flex items-center space-x-2 text-xs text-gray-500">
                        <span>Matched via:</span>
                        {result.strategies.map((strategy, strategyIndex) => (
                          <span key={strategyIndex} className="tag">
                            {strategy}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Image Modal */}
      <AnimatePresence>
        {selectedImage && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4"
            onClick={closeModal}
          >
            <motion.div
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.9 }}
              className="max-w-4xl max-h-full bg-white rounded-lg overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-4 border-b border-gray-200">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold text-gray-900">
                    {selectedImage.originalName}
                  </h3>
                  <button
                    onClick={closeModal}
                    className="text-gray-400 hover:text-gray-600 transition-colors"
                  >
                    <span className="sr-only">Close</span>
                    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              </div>
              <div className="p-4">
                <img
                  src={getScreenshotImageUrl(selectedImage.id)}
                  alt={selectedImage.originalName}
                  className="max-w-full max-h-[70vh] object-contain mx-auto"
                />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default SearchResults;
