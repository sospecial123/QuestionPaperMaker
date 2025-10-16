# PTB Question Paper Generator

A comprehensive web application for Punjab Textbook Board (PTB) schools to generate print-ready question papers and answer keys for Classes 2-10.

## Features Implemented (MVP)

### Core Functionality
- **Question Bank Management**: Create, edit, delete, and filter questions by class, subject, chapter, type, and language
- **Paper Creation**:
  - **Express Mode**: Quickly generate papers from selected chapters with auto-question selection
  - **Manual Mode**: Build papers question by question with full control
- **Branding & Headers**: Customize school logo, name, address, and exam paper headers
- **PDF Export**: Generate print-ready A4 PDFs for both question papers and answer keys
- **OCR Import**: Extract questions from PTB PDF textbooks using Tesseract OCR (English & Urdu support)

### Language Support
- **Bilingual**: Full English & Urdu language support
- **RTL Support**: Proper right-to-left text rendering for Urdu content
- **Noto Nastaliq Urdu Font**: Beautiful Urdu typography

### Question Types Supported
- Multiple Choice Questions (MCQ)
- Short Answer Questions
- Long Answer Questions
- Numericals/Word Problems
- Fill-in-the-blank
- True/False

### PTB Coverage
- **Classes**: 2, 3, 4, 5, 6, 7, 8, 9, 10
- **Subjects**: English, Urdu, Mathematics, Sciences, Social Studies, Islamiat, Computer, and more
- **Taxonomy**: Class → Subject → Chapter → Topic → Learning Outcome → Difficulty (1-5)

## Technology Stack

### Backend
- **Framework**: FastAPI (Python)
- **Database**: MongoDB with Motor (async driver)
- **PDF Generation**: WeasyPrint
- **OCR**: Tesseract with Urdu language pack
- **Image Processing**: Pillow, pdf2image

### Frontend
- **Framework**: React 19
- **Styling**: Custom CSS with gradient backgrounds
- **Routing**: React Router DOM
- **Notifications**: Sonner (toast notifications)
- **Fonts**: Inter, Noto Nastaliq Urdu

## API Endpoints

### Questions
- `POST /api/questions` - Create question
- `GET /api/questions` - List questions (with filters)
- `GET /api/questions/{id}` - Get single question
- `PUT /api/questions/{id}` - Update question
- `DELETE /api/questions/{id}` - Delete question
- `POST /api/questions/import-pdf` - Import questions from PDF (OCR)

### Papers
- `POST /api/papers` - Create paper
- `GET /api/papers` - List papers
- `GET /api/papers/{id}` - Get single paper
- `GET /api/papers/{id}/export-pdf` - Export as PDF (question paper or answer key)

### Branding
- `POST /api/branding` - Create branding config
- `GET /api/branding` - List branding configs
- `GET /api/branding/{id}` - Get single branding
- `PUT /api/branding/{id}` - Update branding

### PTB Metadata
- `GET /api/ptb/classes` - Get supported classes
- `GET /api/ptb/subjects?class_level={n}` - Get subjects for a class

### File Upload
- `POST /api/upload` - Upload images/logos

## Usage Guide

### 1. Setup Branding (Optional)
- Navigate to "Branding" page
- Add school name, address, and logo
- Configure 4 header lines for exam papers
- Save branding configuration

### 2. Build Question Bank
**Option A: Manual Entry**
- Go to "Question Bank"
- Click "Add Question"
- Fill in all details (class, subject, chapter, question text, etc.)
- Select language (English/Urdu/Both)
- Save question

**Option B: Import from PDF (OCR)**
- Go to "Import PDF"
- Upload PTB textbook PDF
- Review extracted questions
- Select questions to import
- Edit imported questions as needed

### 3. Create Paper
**Express Mode:**
- Go to "Create Paper"
- Select "Express Mode"
- Fill paper details (title, class, subject, duration)
- Set quick filters (subject, chapter)
- Click "Auto-Generate Paper"
- Review auto-selected questions
- Save paper

**Manual Mode:**
- Go to "Create Paper"
- Select "Manual Mode"
- Fill paper details
- Add sections (e.g., Section A, B, C)
- Add questions to each section manually
- Set marks for each question
- Save paper

### 4. Export Papers
- Go to "My Papers"
- Click "Download Question Paper" for student copy
- Click "Download Answer Key" for teacher's marking guide
- PDFs include branding headers automatically

## Data Models

### Question Schema
```javascript
{
  id: string (UUID),
  class_level: int (2-10),
  subject: string,
  chapter: string,
  topic: string (optional),
  learning_outcome: string (optional),
  difficulty: int (1-5),
  question_type: string,
  stem: string, // question text
  choices: array<string> (for MCQs),
  correct_answer: string,
  solution_explanation: string,
  marks: float,
  language: string (en/ur/both),
  image_url: string,
  source_ref: string,
  tags: array<string>,
  created_at: datetime,
  created_by: string,
  approved: boolean
}
```

### Paper Schema
```javascript
{
  id: string (UUID),
  title: string,
  class_level: int,
  subject: string,
  exam_name: string,
  total_marks: float,
  duration_minutes: int,
  creation_mode: string (express/manual),
  branding_id: string,
  sections: array<{
    title: string,
    instructions: string,
    questions: array<Question>
  }>,
  created_at: datetime,
  created_by: string
}
```

## Installation & Deployment

### Backend Requirements
```bash
pip install fastapi uvicorn motor pydantic pytesseract pdf2image weasyprint Pillow
apt-get install tesseract-ocr tesseract-ocr-urd poppler-utils
```

### Frontend Requirements
```bash
yarn install
```

### Environment Variables
**Backend (.env):**
```
MONGO_URL=mongodb://localhost:27017
DB_NAME=ptb_generator
CORS_ORIGINS=*
```

**Frontend (.env):**
```
REACT_APP_BACKEND_URL=https://your-domain.com
```

### Running Services
```bash
# Backend
cd /app/backend
uvicorn server:app --host 0.0.0.0 --port 8001 --reload

# Frontend
cd /app/frontend
yarn start
```

## Future Enhancements (Not in MVP)

### Paper Creation
- Automated Mode with Blueprint system
- Dynamic Blueprint Mode for multiple variants (Set A/B/C)
- Online MCQ tests with auto-grading
- Multi-set generator with deterministic randomization

### Question Bank
- LLM-assisted question drafting
- Duplicate detection
- Difficulty drift analytics
- Item statistics (facility, discrimination)

### Export & Print
- DOCX format export
- QR codes for paper authentication
- Watermarked teacher copies
- Variant packs (combined zip)

### Advanced Features
- Desktop offline build (Tauri/Electron)
- Rubric libraries for marking
- Diagram drawer tool
- Moderator chat for approvals
- SIS integration
- Scanner assist for past papers

## Project Structure
```
/app
├── backend/
│   ├── server.py          # Main FastAPI application
│   ├── requirements.txt   # Python dependencies
│   ├── .env              # Environment variables
│   └── uploads/          # Uploaded files storage
├── frontend/
│   ├── src/
│   │   ├── App.js        # Main React app with routing
│   │   ├── App.css       # Global styles
│   │   ├── pages/
│   │   │   ├── Dashboard.js
│   │   │   ├── QuestionBank.js
│   │   │   ├── PaperCreator.js
│   │   │   ├── BrandingSettings.js
│   │   │   ├── PDFImport.js
│   │   │   └── PapersList.js
│   │   └── components/ui/ # Shadcn UI components
│   ├── package.json
│   └── .env
└── PROJECT_SUMMARY.md    # This file
```

## Credits
Built with FastAPI, React, MongoDB, WeasyPrint, and Tesseract OCR.
Designed for Punjab Textbook Board (PTB) schools in Pakistan.
