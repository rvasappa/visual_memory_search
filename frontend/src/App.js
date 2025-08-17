import React, { useState, useCallback } from 'react';
import { QueryClient, QueryClientProvider } from 'react-query';
import { Toaster } from 'react-hot-toast';
import { BrowserRouter as Router } from 'react-router-dom';
import Header from './components/Header';
import SearchInterface from './components/SearchInterface';
import UploadInterface from './components/UploadInterface';
import SearchResults from './components/SearchResults';
import ScreenshotGallery from './components/ScreenshotGallery';
import StatsPanel from './components/StatsPanel';
import { searchScreenshots, getSuggestions } from './services/api';

// Create a client
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
      staleTime: 5 * 60 * 1000, // 5 minutes
    },
  },
});

function App() {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState(null);
  const [isSearching, setIsSearching] = useState(false);
  const [activeTab, setActiveTab] = useState('search');

  const handleSearch = useCallback(async (query) => {
    if (!query.trim()) {
      setSearchResults(null);
      return;
    }

    setIsSearching(true);
    setSearchQuery(query);

    try {
      const results = await searchScreenshots(query, { limit: 5 });
      setSearchResults(results);
    } catch (error) {
      console.error('Search failed:', error);
      setSearchResults({ results: [], error: error.message });
    } finally {
      setIsSearching(false);
    }
  }, []);

  const handleClearSearch = useCallback(() => {
    setSearchQuery('');
    setSearchResults(null);
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <Router>
        <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
          <Header activeTab={activeTab} setActiveTab={setActiveTab} />
          
          <main className="container mx-auto px-4 py-8">
            <div className="max-w-7xl mx-auto">
              {/* Hero Section */}
              <div className="text-center mb-12">
                <h1 className="text-4xl md:text-6xl font-bold text-gray-900 mb-4">
                  Visual Memory
                  <span className="text-primary-600"> Search</span>
                </h1>
                <p className="text-xl text-gray-600 max-w-3xl mx-auto text-balance">
                  Search your screenshot history using natural language queries for both text content and visual elements.
                  Find that error message, blue button, or specific UI element instantly.
                </p>
              </div>

              {/* Tab Navigation */}
              <div className="flex justify-center mb-8">
                <div className="bg-white rounded-xl p-1 shadow-soft border border-gray-200">
                  <button
                    onClick={() => setActiveTab('search')}
                    className={`px-6 py-3 rounded-lg font-medium transition-all duration-200 ${
                      activeTab === 'search'
                        ? 'bg-primary-600 text-white shadow-sm'
                        : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                    }`}
                  >
                    Search Screenshots
                  </button>
                  <button
                    onClick={() => setActiveTab('upload')}
                    className={`px-6 py-3 rounded-lg font-medium transition-all duration-200 ${
                      activeTab === 'upload'
                        ? 'bg-primary-600 text-white shadow-sm'
                        : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                    }`}
                  >
                    Upload Screenshots
                  </button>
                  <button
                    onClick={() => setActiveTab('gallery')}
                    className={`px-6 py-3 rounded-lg font-medium transition-all duration-200 ${
                      activeTab === 'gallery'
                        ? 'bg-primary-600 text-white shadow-sm'
                        : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                    }`}
                  >
                    Gallery
                  </button>
                  <button
                    onClick={() => setActiveTab('stats')}
                    className={`px-6 py-3 rounded-lg font-medium transition-all duration-200 ${
                      activeTab === 'stats'
                        ? 'bg-primary-600 text-white shadow-sm'
                        : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                    }`}
                  >
                    Statistics
                  </button>
                </div>
              </div>

              {/* Content based on active tab */}
              <div className="animate-fade-in">
                {activeTab === 'search' && (
                  <div className="space-y-8">
                    <SearchInterface
                      onSearch={handleSearch}
                      onClear={handleClearSearch}
                      isSearching={isSearching}
                      searchQuery={searchQuery}
                      getSuggestions={getSuggestions}
                    />
                    
                    {searchResults && (
                      <SearchResults
                        results={searchResults}
                        query={searchQuery}
                        isLoading={isSearching}
                      />
                    )}
                  </div>
                )}

                {activeTab === 'upload' && (
                  <UploadInterface />
                )}

                {activeTab === 'gallery' && (
                  <ScreenshotGallery />
                )}

                {activeTab === 'stats' && (
                  <StatsPanel />
                )}
              </div>

              {/* Example Queries */}
              {activeTab === 'search' && !searchResults && (
                <div className="mt-16 card p-8">
                  <h3 className="text-2xl font-semibold text-gray-900 mb-6 text-center">
                    Try these example searches
                  </h3>
                  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {[
                      'error message about authentication',
                      'screenshot with blue button',
                      'form with input fields',
                      'modal dialog or popup',
                      'navigation menu',
                      'loading spinner or progress bar',
                      'success notification',
                      'red warning alert',
                      'code editor or terminal',
                      'dashboard with charts'
                    ].map((example, index) => (
                      <button
                        key={index}
                        onClick={() => handleSearch(example)}
                        className="text-left p-4 rounded-lg border border-gray-200 hover:border-primary-300 hover:bg-primary-50 transition-all duration-200 group"
                      >
                        <span className="text-gray-700 group-hover:text-primary-700">
                          "{example}"
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </main>

          {/* Toast notifications */}
          <Toaster
            position="top-right"
            toastOptions={{
              duration: 4000,
              style: {
                background: '#fff',
                color: '#374151',
                boxShadow: '0 4px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
                border: '1px solid #e5e7eb',
              },
            }}
          />
        </div>
      </Router>
    </QueryClientProvider>
  );
}

export default App;
