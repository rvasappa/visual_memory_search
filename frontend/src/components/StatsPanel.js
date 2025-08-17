import React from 'react';
import { useQuery } from 'react-query';
import { motion } from 'framer-motion';
import { BarChart3, Image as ImageIcon, FileText, Eye, Tag, Clock, Loader2 } from 'lucide-react';
import { getSearchStats, formatFileSize, formatDate } from '../services/api';

const StatsPanel = () => {
  const { data: stats, isLoading, error } = useQuery('searchStats', getSearchStats);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="flex items-center space-x-3">
          <Loader2 className="w-6 h-6 animate-spin text-primary-600" />
          <span className="text-lg text-gray-600">Loading statistics...</span>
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
        <h3 className="text-xl font-semibold text-gray-900 mb-2">Error Loading Statistics</h3>
        <p className="text-gray-600">{error.message}</p>
      </div>
    );
  }

  const overview = stats?.overview || {};
  const topTags = stats?.topTags || [];
  const recentUploads = stats?.recentUploads || [];

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      <div className="flex items-center space-x-3 mb-8">
        <BarChart3 className="w-8 h-8 text-primary-600" />
        <h2 className="text-3xl font-bold text-gray-900">Statistics & Analytics</h2>
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="card p-6"
        >
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
              <ImageIcon className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <p className="text-sm font-medium text-gray-600">Total Screenshots</p>
              <p className="text-2xl font-bold text-gray-900">{overview.totalScreenshots || 0}</p>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="card p-6"
        >
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
              <Eye className="w-6 h-6 text-green-600" />
            </div>
            <div>
              <p className="text-sm font-medium text-gray-600">Processed</p>
              <p className="text-2xl font-bold text-gray-900">{overview.processedScreenshots || 0}</p>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="card p-6"
        >
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
              <FileText className="w-6 h-6 text-purple-600" />
            </div>
            <div>
              <p className="text-sm font-medium text-gray-600">Total Storage</p>
              <p className="text-2xl font-bold text-gray-900">
                {formatFileSize(overview.totalFileSize || 0)}
              </p>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="card p-6"
        >
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 bg-yellow-100 rounded-lg flex items-center justify-center">
              <BarChart3 className="w-6 h-6 text-yellow-600" />
            </div>
            <div>
              <p className="text-sm font-medium text-gray-600">Avg File Size</p>
              <p className="text-2xl font-bold text-gray-900">
                {formatFileSize(overview.averageFileSize || 0)}
              </p>
            </div>
          </div>
        </motion.div>
      </div>

      <div className="grid lg:grid-cols-2 gap-8">
        {/* Top Tags */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.5 }}
          className="card p-6"
        >
          <div className="flex items-center space-x-3 mb-6">
            <Tag className="w-5 h-5 text-primary-600" />
            <h3 className="text-xl font-semibold text-gray-900">Most Common Tags</h3>
          </div>
          
          {topTags.length > 0 ? (
            <div className="space-y-3">
              {topTags.map((tag, index) => (
                <div key={tag._id} className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="w-8 h-8 bg-primary-100 rounded-full flex items-center justify-center text-primary-600 text-sm font-medium">
                      {index + 1}
                    </div>
                    <span className="font-medium text-gray-900">{tag._id}</span>
                  </div>
                  <div className="flex items-center space-x-3">
                    <div className="w-24 bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-primary-600 h-2 rounded-full"
                        style={{
                          width: `${Math.min((tag.count / topTags[0].count) * 100, 100)}%`
                        }}
                      />
                    </div>
                    <span className="text-sm text-gray-500 w-8 text-right">{tag.count}</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <Tag className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500">No tags available yet</p>
            </div>
          )}
        </motion.div>

        {/* Recent Uploads */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.6 }}
          className="card p-6"
        >
          <div className="flex items-center space-x-3 mb-6">
            <Clock className="w-5 h-5 text-primary-600" />
            <h3 className="text-xl font-semibold text-gray-900">Recent Uploads</h3>
          </div>
          
          {recentUploads.length > 0 ? (
            <div className="space-y-4">
              {recentUploads.map((upload, index) => (
                <div key={upload._id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <div className="w-2 h-2 bg-primary-600 rounded-full"></div>
                    <div>
                      <p className="font-medium text-gray-900 truncate max-w-48">
                        {upload.originalName}
                      </p>
                      <p className="text-sm text-gray-500">
                        {formatDate(upload.uploadedAt)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    {upload.processed ? (
                      <span className="tag tag-success text-xs">Processed</span>
                    ) : (
                      <span className="tag tag-warning text-xs">Processing</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <Clock className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500">No recent uploads</p>
            </div>
          )}
        </motion.div>
      </div>

      {/* Processing Stats */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.7 }}
        className="card p-6"
      >
        <h3 className="text-xl font-semibold text-gray-900 mb-6">Processing Statistics</h3>
        
        <div className="grid md:grid-cols-3 gap-6">
          <div className="text-center">
            <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-3">
              <FileText className="w-8 h-8 text-blue-600" />
            </div>
            <p className="text-2xl font-bold text-gray-900">
              {Math.round(overview.averageOcrLength || 0)}
            </p>
            <p className="text-sm text-gray-600">Avg OCR Text Length</p>
          </div>
          
          <div className="text-center">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-3">
              <Eye className="w-8 h-8 text-green-600" />
            </div>
            <p className="text-2xl font-bold text-gray-900">
              {Math.round(overview.averageDescriptionLength || 0)}
            </p>
            <p className="text-sm text-gray-600">Avg Description Length</p>
          </div>
          
          <div className="text-center">
            <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-3">
              <BarChart3 className="w-8 h-8 text-purple-600" />
            </div>
            <p className="text-2xl font-bold text-gray-900">
              {overview.processedScreenshots && overview.totalScreenshots
                ? Math.round((overview.processedScreenshots / overview.totalScreenshots) * 100)
                : 0}%
            </p>
            <p className="text-sm text-gray-600">Processing Rate</p>
          </div>
        </div>
      </motion.div>

      {/* Tips */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.8 }}
        className="card p-6 bg-gradient-to-r from-primary-50 to-blue-50 border-primary-200"
      >
        <h3 className="text-lg font-semibold text-primary-900 mb-4">💡 Tips for Better Search Results</h3>
        <div className="grid md:grid-cols-2 gap-4 text-sm text-primary-800">
          <div>
            <h4 className="font-medium mb-2">Upload Quality:</h4>
            <ul className="space-y-1">
              <li>• Use high-resolution screenshots</li>
              <li>• Ensure good contrast and readability</li>
              <li>• Avoid heavily compressed images</li>
            </ul>
          </div>
          <div>
            <h4 className="font-medium mb-2">Search Techniques:</h4>
            <ul className="space-y-1">
              <li>• Use descriptive keywords</li>
              <li>• Search for UI elements and colors</li>
              <li>• Try different search strategies</li>
            </ul>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default StatsPanel;
