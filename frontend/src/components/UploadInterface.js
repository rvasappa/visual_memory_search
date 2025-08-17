import React, { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { motion, AnimatePresence } from 'framer-motion';
import { Upload, X, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { uploadScreenshots, formatFileSize } from '../services/api';

const UploadInterface = () => {
  const [files, setFiles] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadResults, setUploadResults] = useState(null);

  const onDrop = useCallback((acceptedFiles, rejectedFiles) => {
    // Handle rejected files
    if (rejectedFiles.length > 0) {
      rejectedFiles.forEach(({ file, errors }) => {
        errors.forEach(error => {
          if (error.code === 'file-too-large') {
            toast.error(`${file.name} is too large. Maximum size is 10MB.`);
          } else if (error.code === 'file-invalid-type') {
            toast.error(`${file.name} is not a valid image file.`);
          } else {
            toast.error(`Error with ${file.name}: ${error.message}`);
          }
        });
      });
    }

    // Add accepted files
    if (acceptedFiles.length > 0) {
      const newFiles = acceptedFiles.map(file => ({
        file,
        id: Math.random().toString(36).substr(2, 9),
        preview: URL.createObjectURL(file),
        status: 'pending'
      }));
      
      setFiles(prev => [...prev, ...newFiles]);
      toast.success(`Added ${acceptedFiles.length} file${acceptedFiles.length !== 1 ? 's' : ''} for upload`);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive, isDragAccept, isDragReject } = useDropzone({
    onDrop,
    accept: {
      'image/*': ['.png', '.jpg', '.jpeg', '.gif', '.bmp', '.webp']
    },
    maxSize: 10 * 1024 * 1024, // 10MB
    multiple: true,
    maxFiles: 10
  });

  const removeFile = (fileId) => {
    setFiles(prev => {
      const updated = prev.filter(f => f.id !== fileId);
      // Revoke object URL to prevent memory leaks
      const fileToRemove = prev.find(f => f.id === fileId);
      if (fileToRemove) {
        URL.revokeObjectURL(fileToRemove.preview);
      }
      return updated;
    });
  };

  const clearAll = () => {
    files.forEach(f => URL.revokeObjectURL(f.preview));
    setFiles([]);
    setUploadResults(null);
  };

  const handleUpload = async () => {
    if (files.length === 0) return;

    setUploading(true);
    setUploadProgress(0);

    try {
      const filesToUpload = files.map(f => f.file);
      
      const result = await uploadScreenshots(filesToUpload, (progress) => {
        setUploadProgress(progress);
      });

      setUploadResults(result);
      
      // Update file statuses
      setFiles(prev => prev.map(f => ({
        ...f,
        status: 'success'
      })));

      toast.success(`Successfully uploaded ${result.screenshots.length} screenshot${result.screenshots.length !== 1 ? 's' : ''}!`);
      
      if (result.errors && result.errors.length > 0) {
        result.errors.forEach(error => {
          toast.error(`Failed to upload ${error.filename}: ${error.error}`);
        });
      }

    } catch (error) {
      console.error('Upload failed:', error);
      toast.error(`Upload failed: ${error.message}`);
      
      // Update file statuses to error
      setFiles(prev => prev.map(f => ({
        ...f,
        status: 'error'
      })));
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  const getDropzoneClassName = () => {
    let className = "border-2 border-dashed rounded-xl p-8 text-center transition-all duration-200 cursor-pointer ";
    
    if (isDragAccept) {
      className += "dropzone-accept";
    } else if (isDragReject) {
      className += "dropzone-reject";
    } else if (isDragActive) {
      className += "dropzone-active";
    } else {
      className += "border-gray-300 hover:border-primary-400 hover:bg-primary-50";
    }
    
    return className;
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Upload Area */}
      <div className="card p-8">
        <h2 className="text-2xl font-semibold text-gray-900 mb-6 text-center">
          Upload Screenshots
        </h2>
        
        <div {...getRootProps()} className={getDropzoneClassName()}>
          <input {...getInputProps()} />
          <div className="space-y-4">
            <div className="w-16 h-16 bg-primary-100 rounded-full flex items-center justify-center mx-auto">
              <Upload className="w-8 h-8 text-primary-600" />
            </div>
            
            {isDragActive ? (
              <div>
                <p className="text-lg font-medium text-primary-700">
                  {isDragAccept ? 'Drop your screenshots here!' : 'Some files are not supported'}
                </p>
              </div>
            ) : (
              <div>
                <p className="text-lg font-medium text-gray-900">
                  Drag & drop screenshots here, or click to select
                </p>
                <p className="text-gray-500 mt-2">
                  Supports PNG, JPG, GIF, BMP, WebP • Max 10MB per file • Up to 10 files
                </p>
              </div>
            )}
          </div>
        </div>

        {/* File List */}
        <AnimatePresence>
          {files.length > 0 && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="mt-8"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-medium text-gray-900">
                  Files to Upload ({files.length})
                </h3>
                <button
                  onClick={clearAll}
                  className="text-sm text-gray-500 hover:text-gray-700 transition-colors"
                  disabled={uploading}
                >
                  Clear All
                </button>
              </div>
              
              <div className="grid gap-4 max-h-96 overflow-y-auto">
                {files.map((fileItem) => (
                  <motion.div
                    key={fileItem.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 20 }}
                    className="flex items-center space-x-4 p-4 bg-gray-50 rounded-lg"
                  >
                    {/* Preview */}
                    <div className="flex-shrink-0">
                      <img
                        src={fileItem.preview}
                        alt={fileItem.file.name}
                        className="w-16 h-16 object-cover rounded-lg border border-gray-200"
                      />
                    </div>
                    
                    {/* File Info */}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">
                        {fileItem.file.name}
                      </p>
                      <p className="text-sm text-gray-500">
                        {formatFileSize(fileItem.file.size)}
                      </p>
                    </div>
                    
                    {/* Status */}
                    <div className="flex-shrink-0">
                      {fileItem.status === 'success' && (
                        <CheckCircle className="w-5 h-5 text-green-500" />
                      )}
                      {fileItem.status === 'error' && (
                        <AlertCircle className="w-5 h-5 text-red-500" />
                      )}
                      {fileItem.status === 'pending' && !uploading && (
                        <button
                          onClick={() => removeFile(fileItem.id)}
                          className="text-gray-400 hover:text-gray-600 transition-colors"
                        >
                          <X className="w-5 h-5" />
                        </button>
                      )}
                      {uploading && (
                        <Loader2 className="w-5 h-5 text-primary-500 animate-spin" />
                      )}
                    </div>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Upload Button */}
        {files.length > 0 && (
          <div className="mt-6 flex justify-center">
            <button
              onClick={handleUpload}
              disabled={uploading || files.length === 0}
              className="btn-primary px-8 py-3 text-lg disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {uploading ? (
                <span className="flex items-center space-x-2">
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>Uploading... {uploadProgress}%</span>
                </span>
              ) : (
                `Upload ${files.length} Screenshot${files.length !== 1 ? 's' : ''}`
              )}
            </button>
          </div>
        )}

        {/* Upload Progress */}
        {uploading && (
          <div className="mt-4">
            <div className="bg-gray-200 rounded-full h-2">
              <div
                className="bg-primary-600 h-2 rounded-full transition-all duration-300"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Upload Results */}
      <AnimatePresence>
        {uploadResults && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="card p-6"
          >
            <div className="flex items-center space-x-3 mb-4">
              <CheckCircle className="w-6 h-6 text-green-500" />
              <h3 className="text-lg font-semibold text-gray-900">Upload Complete</h3>
            </div>
            
            <div className="space-y-3">
              <p className="text-gray-600">
                Successfully uploaded {uploadResults.screenshots.length} screenshot{uploadResults.screenshots.length !== 1 ? 's' : ''}
              </p>
              
              {uploadResults.errors && uploadResults.errors.length > 0 && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                  <p className="text-red-800 font-medium mb-2">
                    {uploadResults.errors.length} file{uploadResults.errors.length !== 1 ? 's' : ''} failed to upload:
                  </p>
                  <ul className="text-red-700 text-sm space-y-1">
                    {uploadResults.errors.map((error, index) => (
                      <li key={index}>• {error.filename}: {error.error}</li>
                    ))}
                  </ul>
                </div>
              )}
              
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <p className="text-blue-800 text-sm">
                  <strong>Processing:</strong> Your screenshots are being processed for OCR text extraction and visual analysis. 
                  This may take a few minutes. You can search them once processing is complete.
                </p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Upload Tips */}
      <div className="card p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Upload Tips</h3>
        <div className="grid md:grid-cols-2 gap-4 text-sm text-gray-600">
          <div className="space-y-2">
            <h4 className="font-medium text-gray-900">Best Results:</h4>
            <ul className="space-y-1">
              <li>• High resolution screenshots (1080p+)</li>
              <li>• Clear, readable text</li>
              <li>• Good contrast and lighting</li>
              <li>• Uncompressed formats (PNG preferred)</li>
            </ul>
          </div>
          <div className="space-y-2">
            <h4 className="font-medium text-gray-900">Processing:</h4>
            <ul className="space-y-1">
              <li>• OCR text extraction (~30 seconds)</li>
              <li>• AI visual description (~60 seconds)</li>
              <li>• Automatic tagging and indexing</li>
              <li>• Search availability after processing</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UploadInterface;
