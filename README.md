# Visual Memory Search

Search your screenshot history using natural language queries for both text content AND visual elements. Find that error message, blue button, or specific UI element instantly with AI-powered search.

## Features

- 🔍 **Natural Language Search**: Search using descriptive queries like "error message about auth" or "screenshot with blue button"
- 📸 **Drag & Drop Upload**: Easy screenshot upload with batch processing support
- 🤖 **AI-Powered Analysis**: OCR text extraction and visual description generation using Anthropic Claude 3.5 Sonnet
- 🎯 **Confidence Scoring**: Get top 5 results with confidence scores for each match
- 🏷️ **Smart Tagging**: Automatic tag generation for better organization
- 📊 **Analytics Dashboard**: Track your screenshot collection with detailed statistics
- 🎨 **Beautiful UI**: Modern, responsive interface built with React and Tailwind CSS

## Tech Stack

### Backend
- **Node.js** with Express.js
- **MongoDB** for data storage
- **Tesseract.js** for OCR text extraction
- **Anthropic Claude 3.5 Sonnet** for visual descriptions
- **Sharp** for image processing
- **Fuse.js** for fuzzy search
- **Natural** for NLP processing

### Frontend
- **React 18** with modern hooks
- **Tailwind CSS** for styling
- **Framer Motion** for animations
- **React Query** for data fetching
- **React Dropzone** for file uploads
- **Lucide React** for icons

## Quick Start

### Prerequisites
- Node.js 18+ 
- MongoDB Atlas account (or local MongoDB)
- Anthropic API key (for visual descriptions)

### Installation

1. **Clone the repository**
```bash
git clone https://github.com/rvasappa/visual_memory_search.git
cd visual_memory_search
```

2. **Install dependencies**
```bash
npm run install-all
```

3. **Configure environment variables**

Create `backend/.env`:
```env
MONGODB_URI=mongodb+srv://raghuram002:popquiz30@cluster0.3is06x1.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0
ANTHROPIC_API_KEY=your_anthropic_api_key_here
PORT=5000
NODE_ENV=development
MAX_FILE_SIZE=10485760
UPLOAD_DIR=uploads
FRONTEND_URL=http://localhost:3000
```

4. **Start the development servers**
```bash
npm run dev
```

This will start:
- Backend server on http://localhost:5000
- Frontend development server on http://localhost:3000

## Usage

### 1. Upload Screenshots
- Navigate to the "Upload" tab
- Drag and drop screenshot files or click to select
- Supports PNG, JPG, GIF, BMP, WebP (max 10MB each)
- Upload up to 10 files at once

### 2. Wait for Processing
- OCR text extraction (~30 seconds per image)
- AI visual description generation (~60 seconds per image)
- Automatic tagging and indexing

### 3. Search Your Screenshots
- Use natural language queries
- Search for text content: "login form", "error message"
- Search for visual elements: "blue button", "modal dialog"
- Search for UI states: "loading spinner", "success notification"

### 4. View Results
- Get top 5 matches with confidence scores
- Click images to view full size
- See extracted text and visual descriptions
- Browse by tags and metadata

## API Endpoints

### Screenshots
- `POST /api/screenshots/upload` - Upload single screenshot
- `POST /api/screenshots/upload-batch` - Upload multiple screenshots
- `GET /api/screenshots` - List all screenshots
- `GET /api/screenshots/:id` - Get screenshot details
- `GET /api/screenshots/:id/image` - Serve screenshot image
- `DELETE /api/screenshots/:id` - Delete screenshot

### Search
- `GET /api/search?q=query` - Search screenshots
- `GET /api/search/suggestions?q=query` - Get search suggestions
- `POST /api/search/advanced` - Advanced search with filters
- `GET /api/search/stats` - Get search statistics

## Deployment to Vercel

### 1. Prepare for Deployment
```bash
# Build the frontend
cd frontend && npm run build
```

### 2. Deploy to Vercel
```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel --prod
```

### 3. Configure Environment Variables
In your Vercel dashboard, add these environment variables:
- `MONGODB_URI`: Your MongoDB connection string
- `ANTHROPIC_API_KEY`: Your Anthropic API key
- `NODE_ENV`: `production`

### 4. Custom Domain (Optional)
- Add your custom domain in Vercel dashboard
- Update CORS settings if needed

## Configuration

### MongoDB Setup
1. Create a MongoDB Atlas cluster
2. Create a database user
3. Whitelist your IP addresses
4. Copy the connection string to your `.env` file

### Anthropic Setup
1. Create an Anthropic account
2. Generate an API key
3. Add credits to your account
4. Add the API key to your `.env` file

**Note**: The app will work without Anthropic API key, but visual descriptions will be unavailable.

## Performance Optimization

### Backend
- Image preprocessing for better OCR results
- Async processing for uploads
- MongoDB indexing for fast searches
- Rate limiting and security headers

### Frontend
- Lazy loading for images
- React Query for caching
- Optimized bundle size
- Progressive image loading

## Search Strategies

The app uses multiple search strategies:

1. **Fuzzy Search**: Handles typos and partial matches
2. **Semantic Search**: TF-IDF based content matching
3. **Keyword Search**: Exact keyword matching with bonuses
4. **Visual Element Search**: Pattern-based visual matching

Results are combined and ranked by confidence scores.

## Troubleshooting

### Common Issues

**Upload fails**
- Check file size (max 10MB)
- Ensure supported format (PNG, JPG, GIF, BMP, WebP)
- Check network connection

**Search returns no results**
- Wait for processing to complete
- Try broader search terms
- Check if screenshots contain searchable content

**Processing takes too long**
- OCR processing: ~30 seconds per image
- Visual description: ~60 seconds per image (requires Anthropic API)
- Large images take longer to process

### Development Issues

**Backend won't start**
- Check MongoDB connection string
- Ensure all dependencies are installed
- Check port 5000 is available

**Frontend won't start**
- Check Node.js version (18+)
- Clear node_modules and reinstall
- Check port 3000 is available

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

MIT License - see LICENSE file for details.

## Support

For issues and questions:
- Create an issue on GitHub
- Check the troubleshooting section
- Review the API documentation

---

Built with ❤️ using React, Node.js, and AI
