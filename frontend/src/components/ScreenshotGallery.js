import React, { useState } from 'react';
import { useQuery } from 'react-query';
import { motion } from 'framer-motion';
import { Grid, List, Clock, Tag, Loader2, Image as ImageIcon } from 'lucide-react';
import { getScreenshots, getScreenshotImageUrl, formatDate, formatFileSize } from '../services/api';

const ScreenshotGallery = () => {
  const [viewMode, setViewMode] = useState('grid');
  const [filter, setFilter] = useState('all');
  const [page, setPage] = useState(1);

  const { data, isLoading, error } = useQuery(
    ['screenshots', page, filter],
    () => getScreenshots({ 
      page, 
      limit: 20,
      processed: filter === 'processed' ? true : filter === 'processing' ? false : undefined
    }),
    {
      keepPreviousData: true,
    }
  );

  const screenshots = data?.screenshots || [];
  const pagination = data?.pagination || {};

  if (isLoading && !screenshots.length) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="flex items-center space-x-3">
          <Loader2 className="w-6 h-6 animate-spin text-primary-600" />
          <span className="text-lg text-gray-600">Loading screenshots...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="card p-8 text-center">
        <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <span className="text-red-600 text-xl">!</span>
        </div>
        <h3 className="text-xl font-semibold text-gray-900 mb-2">Error Loading Gallery</h3>
        <p className="text-gray-600">{error.message}</p>
      </div>
    );
  }

  if (screenshots.length === 0) {
    return (
      <div className="card p-8 text-center">
        <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <ImageIcon className="w-8 h-8 text-gray-400" />
        </div>
        <h3 className="text-xl font-semibold text-gray-900 mb-2">No Screenshots Found</h3>
        <p className="text-gray-600 mb-4">
          Upload some screenshots to get started with visual memory search.
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Controls */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <h2 className="text-2xl font-semibold text-gray-900">Screenshot Gallery</h2>
          <span className="text-sm text-gray-500">
            {pagination.total} total screenshots
          </span>
        </div>
        
        <div className="flex items-center space-x-4">
          {/* Filter */}
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="input-field py-2 text-sm"
          >
            <option value="all">All Screenshots</option>
            <option value="processed">Processed</option>
            <option value="processing">Processing</option>
          </select>
          
          {/* View Mode */}
          <div className="flex items-center bg-gray-100 rounded-lg p-1">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-2 rounded-md transition-colors ${
                viewMode === 'grid'
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              <Grid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`p-2 rounded-md transition-colors ${
                viewMode === 'list'
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Gallery */}
      {viewMode === 'grid' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {screenshots.map((screenshot, index) => (
            <motion.div
              key={screenshot._id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              className="card-hover overflow-hidden"
            >
              <div className="aspect-video bg-gray-100 relative">
                <img
                  src={getScreenshotImageUrl(screenshot._id)}
                  alt={screenshot.originalName}
                  className="w-full h-full object-cover"
                  loading="lazy"
                />
                
                {/* Processing Status */}
                {!screenshot.processed && (
                  <div className="absolute top-2 right-2">
                    <div className="bg-yellow-100 text-yellow-800 px-2 py-1 rounded-full text-xs font-medium">
                      Processing...
                    </div>
                  </div>
                )}
              </div>
              
              <div className="p-4">
                <h3 className="font-medium text-gray-900 truncate mb-2">
                  {screenshot.originalName}
                </h3>
                
                <div className="flex items-center space-x-4 text-sm text-gray-500 mb-3">
                  <div className="flex items-center space-x-1">
                    <Clock className="w-3 h-3" />
                    <span>{formatDate(screenshot.uploadedAt)}</span>
                  </div>
                  <span>{formatFileSize(screenshot.fileSize)}</span>
                </div>
                
                {screenshot.tags && screenshot.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {screenshot.tags.slice(0, 3).map((tag, tagIndex) => (
                      <span key={tagIndex} className="tag text-xs">
                        {tag}
                      </span>
                    ))}
                    {screenshot.tags.length > 3 && (
                      <span className="tag text-xs">+{screenshot.tags.length - 3}</span>
                    )}
                  </div>
                )}
              </div>
            </motion.div>
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          {screenshots.map((screenshot, index) => (
            <motion.div
              key={screenshot._id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.05 }}
              className="card-hover p-6"
            >
              <div className="flex items-center space-x-6">
                <div className="flex-shrink-0">
                  <img
                    src={getScreenshotImageUrl(screenshot._id)}
                    alt={screenshot.originalName}
                    className="w-24 h-16 object-cover rounded-lg border border-gray-200"
                    loading="lazy"
                  />
                </div>
                
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="text-lg font-medium text-gray-900 truncate">
                        {screenshot.originalName}
                      </h3>
                      <div className="flex items-center space-x-4 mt-1 text-sm text-gray-500">
                        <div className="flex items-center space-x-1">
                          <Clock className="w-4 h-4" />
                          <span>{formatDate(screenshot.uploadedAt)}</span>
                        </div>
                        <span>{formatFileSize(screenshot.fileSize)}</span>
                        {screenshot.metadata && (
                          <span>
                            {screenshot.metadata.width} × {screenshot.metadata.height}
                          </span>
                        )}
                      </div>
                    </div>
                    
                    {!screenshot.processed && (
                      <div className="bg-yellow-100 text-yellow-800 px-3 py-1 rounded-full text-sm font-medium">
                        Processing...
                      </div>
                    )}
                  </div>
                  
                  {screenshot.ocrText && (
                    <p className="text-sm text-gray-600 mt-2 line-clamp-2">
                      {screenshot.ocrText.substring(0, 150)}...
                    </p>
                  )}
                  
                  {screenshot.tags && screenshot.tags.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-3">
                      <div className="flex items-center space-x-1">
                        <Tag className="w-3 h-3 text-gray-400" />
                        <span className="text-xs text-gray-500">Tags:</span>
                      </div>
                      {screenshot.tags.slice(0, 5).map((tag, tagIndex) => (
                        <span key={tagIndex} className="tag text-xs">
                          {tag}
                        </span>
                      ))}
                      {screenshot.tags.length > 5 && (
                        <span className="tag text-xs">+{screenshot.tags.length - 5} more</span>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {pagination.pages > 1 && (
        <div className="flex items-center justify-center space-x-2 pt-8">
          <button
            onClick={() => setPage(page - 1)}
            disabled={page === 1}
            className="btn-outline disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Previous
          </button>
          
          <div className="flex items-center space-x-1">
            {Array.from({ length: Math.min(5, pagination.pages) }, (_, i) => {
              const pageNum = i + 1;
              return (
                <button
                  key={pageNum}
                  onClick={() => setPage(pageNum)}
                  className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                    page === pageNum
                      ? 'bg-primary-600 text-white'
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                  }`}
                >
                  {pageNum}
                </button>
              );
            })}
          </div>
          
          <button
            onClick={() => setPage(page + 1)}
            disabled={page === pagination.pages}
            className="btn-outline disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
};

export default ScreenshotGallery;
