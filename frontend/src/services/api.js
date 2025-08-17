import axios from 'axios';

// Create axios instance with base configuration
const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || '/api',
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor
api.interceptors.request.use(
  (config) => {
    // Add any auth headers here if needed
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor
api.interceptors.response.use(
  (response) => {
    return response.data;
  },
  (error) => {
    const message = error.response?.data?.error || error.message || 'An error occurred';
    return Promise.reject(new Error(message));
  }
);

// Screenshot API functions
export const uploadScreenshot = async (file, onProgress) => {
  const formData = new FormData();
  formData.append('screenshot', file);

  return api.post('/screenshots/upload', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
    onUploadProgress: (progressEvent) => {
      if (onProgress) {
        const percentCompleted = Math.round(
          (progressEvent.loaded * 100) / progressEvent.total
        );
        onProgress(percentCompleted);
      }
    },
  });
};

export const uploadScreenshots = async (files, onProgress) => {
  const formData = new FormData();
  files.forEach((file) => {
    formData.append('screenshots', file);
  });

  return api.post('/screenshots/upload-batch', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
    onUploadProgress: (progressEvent) => {
      if (onProgress) {
        const percentCompleted = Math.round(
          (progressEvent.loaded * 100) / progressEvent.total
        );
        onProgress(percentCompleted);
      }
    },
  });
};

export const getScreenshots = async (params = {}) => {
  const queryParams = new URLSearchParams();
  
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      queryParams.append(key, value);
    }
  });

  return api.get(`/screenshots?${queryParams.toString()}`);
};

export const getScreenshot = async (id) => {
  return api.get(`/screenshots/${id}`);
};

export const deleteScreenshot = async (id) => {
  return api.delete(`/screenshots/${id}`);
};

export const getScreenshotStatus = async (id) => {
  return api.get(`/screenshots/${id}/status`);
};

export const reprocessScreenshot = async (id) => {
  return api.post(`/screenshots/${id}/reprocess`);
};

export const getScreenshotImageUrl = (id) => {
  return `${process.env.REACT_APP_API_URL || '/api'}/screenshots/${id}/image`;
};

// Search API functions
export const searchScreenshots = async (query, options = {}) => {
  const params = new URLSearchParams();
  params.append('q', query);
  
  Object.entries(options).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      params.append(key, value);
    }
  });

  return api.get(`/search?${params.toString()}`);
};

export const advancedSearch = async (query, filters = {}, options = {}) => {
  return api.post('/search/advanced', {
    query,
    filters,
    options,
  });
};

export const getSuggestions = async (query, limit = 5) => {
  if (!query || query.length < 2) {
    return { suggestions: [] };
  }

  const params = new URLSearchParams();
  params.append('q', query);
  params.append('limit', limit);

  return api.get(`/search/suggestions?${params.toString()}`);
};

export const getSearchStats = async () => {
  return api.get('/search/stats');
};

// Utility functions
export const formatFileSize = (bytes) => {
  if (bytes === 0) return '0 Bytes';
  
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

export const formatDate = (dateString) => {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const getConfidenceLevel = (confidence) => {
  if (confidence >= 0.7) return 'high';
  if (confidence >= 0.4) return 'medium';
  return 'low';
};

export const getConfidenceColor = (confidence) => {
  const level = getConfidenceLevel(confidence);
  switch (level) {
    case 'high':
      return 'text-green-600 bg-green-100';
    case 'medium':
      return 'text-yellow-600 bg-yellow-100';
    case 'low':
      return 'text-red-600 bg-red-100';
    default:
      return 'text-gray-600 bg-gray-100';
  }
};

export const truncateText = (text, maxLength = 100) => {
  if (!text || text.length <= maxLength) return text;
  return text.substring(0, maxLength) + '...';
};

export const highlightText = (text, query) => {
  if (!query || !text) return text;
  
  const regex = new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
  return text.replace(regex, '<mark class="highlight">$1</mark>');
};

// Error handling utilities
export const handleApiError = (error) => {
  console.error('API Error:', error);
  
  if (error.response) {
    // Server responded with error status
    return error.response.data?.error || 'Server error occurred';
  } else if (error.request) {
    // Request was made but no response received
    return 'Network error - please check your connection';
  } else {
    // Something else happened
    return error.message || 'An unexpected error occurred';
  }
};

// Health check
export const healthCheck = async () => {
  try {
    return await api.get('/health');
  } catch (error) {
    throw new Error('Backend service is unavailable');
  }
};

export default api;
