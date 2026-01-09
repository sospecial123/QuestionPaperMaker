from fastapi import FastAPI, APIRouter, UploadFile, File, Form, HTTPException
from fastapi.responses import FileResponse, StreamingResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone
import shutil
import tempfile
import io
import base64

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create uploads directory
UPLOADS_DIR = ROOT_DIR / 'uploads'
UPLOADS_DIR.mkdir(exist_ok=True)

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")


# ============ MODELS ============

class Question(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    class_level: int  # 2-10
    subject: str
    chapter: str
    topic: Optional[str] = None
    learning_outcome: Optional[str] = None
    difficulty: int = 3  # 1-5
    question_type: str  # MCQ, Short, Long, Fill-in-the-blank, True/False, etc.
    stem: str  # Question text
    choices: Optional[List[str]] = None  # For MCQs
    correct_answer: str
    solution_explanation: Optional[str] = None
    marks: float
    language: str = "en"  # en, ur, both
    image_url: Optional[str] = None
    source_ref: Optional[str] = None  # book/chapter/page
    tags: List[str] = []
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    created_by: Optional[str] = "teacher"
    approved: bool = False

class QuestionCreate(BaseModel):
    class_level: int
    subject: str
    chapter: str
    topic: Optional[str] = None
    learning_outcome: Optional[str] = None
    difficulty: int = 3
    question_type: str
    stem: str
    choices: Optional[List[str]] = None
    correct_answer: str
    solution_explanation: Optional[str] = None
    marks: float
    language: str = "en"
    image_url: Optional[str] = None
    source_ref: Optional[str] = None
    tags: List[str] = []

class Paper(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str
    class_level: int
    subject: str
    exam_name: str
    total_marks: float
    duration_minutes: int
    creation_mode: str  # express, manual
    sections: List[Dict[str, Any]]
    branding_id: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    created_by: Optional[str] = "teacher"

class PaperCreate(BaseModel):
    title: str
    class_level: int
    subject: str
    exam_name: str
    total_marks: float
    duration_minutes: int
    creation_mode: str
    sections: List[Dict[str, Any]]
    branding_id: Optional[str] = None

class Branding(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    school_name: str
    school_address: Optional[str] = None
    logo_url: Optional[str] = None
    header_line_1: Optional[str] = None  # Exam name
    header_line_2: Optional[str] = None  # Class/Section
    header_line_3: Optional[str] = None  # Total Marks/Time
    header_line_4: Optional[str] = None  # Date
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class BrandingCreate(BaseModel):
    school_name: str
    school_address: Optional[str] = None
    logo_url: Optional[str] = None
    header_line_1: Optional[str] = None
    header_line_2: Optional[str] = None
    header_line_3: Optional[str] = None
    header_line_4: Optional[str] = None

class PTBStructure(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    class_level: int
    subject: str
    chapters: List[Dict[str, Any]]  # [{name, topics: []}]

class ExtractedQuestion(BaseModel):
    stem: str
    choices: Optional[List[str]] = None
    question_type: str
    chapter: Optional[str] = None
    page_ref: Optional[int] = None
    confidence: float = 0.5

class OCRResult(BaseModel):
    filename: str
    extracted_questions: List[ExtractedQuestion]
    text_content: str


# ============ ROUTES ============

@api_router.get("/")
async def root():
    return {"message": "PTB Question Paper Generator API"}


# Question Bank Routes
@api_router.post("/questions", response_model=Question)
async def create_question(input: QuestionCreate):
    question_dict = input.model_dump()
    question_obj = Question(**question_dict)
    
    doc = question_obj.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    
    await db.questions.insert_one(doc)
    return question_obj

@api_router.get("/questions", response_model=List[Question])
async def get_questions(
    class_level: Optional[int] = None,
    subject: Optional[str] = None,
    chapter: Optional[str] = None,
    question_type: Optional[str] = None,
    language: Optional[str] = None
):
    query = {}
    if class_level:
        query['class_level'] = class_level
    if subject:
        query['subject'] = subject
    if chapter:
        query['chapter'] = chapter
    if question_type:
        query['question_type'] = question_type
    if language:
        query['language'] = language
    
    questions = await db.questions.find(query, {"_id": 0}).to_list(1000)
    
    for q in questions:
        if isinstance(q.get('created_at'), str):
            q['created_at'] = datetime.fromisoformat(q['created_at'])
    
    return questions

@api_router.get("/questions/{question_id}", response_model=Question)
async def get_question(question_id: str):
    question = await db.questions.find_one({"id": question_id}, {"_id": 0})
    if not question:
        raise HTTPException(status_code=404, detail="Question not found")
    
    if isinstance(question.get('created_at'), str):
        question['created_at'] = datetime.fromisoformat(question['created_at'])
    
    return question

@api_router.put("/questions/{question_id}", response_model=Question)
async def update_question(question_id: str, input: QuestionCreate):
    existing = await db.questions.find_one({"id": question_id})
    if not existing:
        raise HTTPException(status_code=404, detail="Question not found")
    
    update_data = input.model_dump()
    await db.questions.update_one({"id": question_id}, {"$set": update_data})
    
    updated = await db.questions.find_one({"id": question_id}, {"_id": 0})
    if isinstance(updated.get('created_at'), str):
        updated['created_at'] = datetime.fromisoformat(updated['created_at'])
    
    return updated

@api_router.delete("/questions/{question_id}")
async def delete_question(question_id: str):
    result = await db.questions.delete_one({"id": question_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Question not found")
    return {"message": "Question deleted successfully"}


# OCR PDF Import Route
@api_router.post("/questions/import-pdf", response_model=OCRResult)
async def import_pdf(file: UploadFile = File(...)):
    """
    Upload a PTB PDF and extract questions using OCR
    """
    if not file.filename.endswith('.pdf'):
        raise HTTPException(status_code=400, detail="Only PDF files are allowed")
    
    # Save uploaded file
    temp_path = UPLOADS_DIR / f"{uuid.uuid4()}_{file.filename}"
    with temp_path.open("wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
    
    try:
        # Import OCR libraries
        import pytesseract
        from pdf2image import convert_from_path
        from PIL import Image
        
        # Convert PDF pages to images
        images = convert_from_path(str(temp_path), dpi=200)
        
        extracted_text = ""
        extracted_questions = []
        
        for page_num, image in enumerate(images, start=1):
            # Perform OCR with Urdu and English support
            text = pytesseract.image_to_string(
                image,
                lang='eng+urd',
                config='--psm 6'
            )
            extracted_text += f"\n\n=== Page {page_num} ===\n\n{text}"
            
            # Simple heuristic to identify questions
            lines = text.split('\n')
            current_question = None
            
            for line in lines:
                line = line.strip()
                if not line:
                    continue
                
                # Detect question patterns (Q1, Q.1, 1., etc.)
                if any(line.startswith(prefix) for prefix in ['Q', 'q', '1', '2', '3', '4', '5']):
                    if current_question:
                        extracted_questions.append(ExtractedQuestion(
                            stem=current_question,
                            question_type="Short",
                            page_ref=page_num,
                            confidence=0.6
                        ))
                    current_question = line
                elif current_question:
                    current_question += " " + line
            
            # Add last question
            if current_question:
                extracted_questions.append(ExtractedQuestion(
                    stem=current_question,
                    question_type="Short",
                    page_ref=page_num,
                    confidence=0.6
                ))
        
        return OCRResult(
            filename=file.filename,
            extracted_questions=extracted_questions[:50],  # Limit to 50
            text_content=extracted_text[:5000]  # Limit text content
        )
    
    except Exception as e:
        logging.error(f"OCR Error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"OCR processing failed: {str(e)}")
    
    finally:
        # Clean up temp file
        if temp_path.exists():
            temp_path.unlink()


# CSV Import Route
@api_router.post("/questions/import-csv")
async def import_csv(
    file: UploadFile = File(...),
    class_level: int = Form(...),
    subject: str = Form(...)
):
    """
    Upload a CSV file with questions and import them into the question bank
    """
    if not file.filename.endswith('.csv'):
        raise HTTPException(status_code=400, detail="Only CSV files are allowed")
    
    # Save uploaded file
    temp_path = UPLOADS_DIR / f"{uuid.uuid4()}_{file.filename}"
    with temp_path.open("wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
    
    try:
        import csv
        
        success_count = 0
        failed_count = 0
        sample_questions = []
        
        # Difficulty mapping
        difficulty_map = {"Easy": 1, "Average": 2, "Hard": 3, "Very Hard": 4}
        
        # Question type mapping
        qtype_map = {
            "Short": "Short",
            "MCQ": "MCQ",
            "Long": "Long",
            "FillBlanks": "Fill-in-the-blank",
            "TrueFalse": "True/False",
            "Numericals": "Numericals",
            "Diagram/Construction": "Long"
        }
        
        with temp_path.open('r', encoding='utf-8') as csvfile:
            reader = csv.DictReader(csvfile)
            
            for row in reader:
                try:
                    # Build chapter name
                    chapter_name = f"Chapter {row['chapter_no']}: {row['chapter_title']}"
                    if row.get('exercise_no'):
                        chapter_name += f" - Exercise {row['exercise_no']}"
                    
                    # Prepare question data
                    question_dict = {
                        "class_level": class_level,
                        "subject": subject,
                        "chapter": chapter_name,
                        "topic": row['chapter_title'],
                        "difficulty": difficulty_map.get(row['difficulty'], 2),
                        "question_type": qtype_map.get(row['question_type'], "Short"),
                        "stem": row['statement'].strip(),
                        "marks": float(row['marks']) if row.get('marks') else 1.0,
                        "language": "en",
                        "source_ref": f"PTB {subject} Class {class_level}, {row.get('source_page', '')}"
                    }
                    
                    # Add MCQ choices if present
                    choices = []
                    if row.get('option_a'): choices.append(row['option_a'].strip())
                    if row.get('option_b'): choices.append(row['option_b'].strip())
                    if row.get('option_c'): choices.append(row['option_c'].strip())
                    if row.get('option_d'): choices.append(row['option_d'].strip())
                    if choices:
                        question_dict["choices"] = choices
                    
                    # Add correct answer
                    question_dict["correct_answer"] = row.get('correct_answer', '').strip() if row.get('correct_answer') else "To be filled by teacher"
                    
                    # Add solution hint if present
                    if row.get('solution_hint'):
                        question_dict["solution_explanation"] = row['solution_hint'].strip()
                    
                    # Create question object and save
                    question_obj = Question(**question_dict)
                    doc = question_obj.model_dump()
                    doc['created_at'] = doc['created_at'].isoformat()
                    
                    await db.questions.insert_one(doc)
                    
                    success_count += 1
                    
                    # Keep first 5 for sample
                    if len(sample_questions) < 5:
                        sample_questions.append(question_dict)
                    
                except Exception as e:
                    failed_count += 1
                    logging.error(f"Error importing question: {str(e)}")
        
        return {
            "success_count": success_count,
            "failed_count": failed_count,
            "total": success_count + failed_count,
            "sample_questions": sample_questions
        }
    
    except Exception as e:
        logging.error(f"CSV Import Error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"CSV import failed: {str(e)}")
    
    finally:
        # Clean up temp file
        if temp_path.exists():
            temp_path.unlink()


# Paper Routes
@api_router.post("/papers", response_model=Paper)
async def create_paper(input: PaperCreate):
    paper_dict = input.model_dump()
    paper_obj = Paper(**paper_dict)
    
    doc = paper_obj.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    
    await db.papers.insert_one(doc)
    return paper_obj

@api_router.get("/papers", response_model=List[Paper])
async def get_papers():
    papers = await db.papers.find({}, {"_id": 0}).to_list(1000)
    
    for p in papers:
        if isinstance(p.get('created_at'), str):
            p['created_at'] = datetime.fromisoformat(p['created_at'])
    
    return papers

@api_router.get("/papers/{paper_id}", response_model=Paper)
async def get_paper(paper_id: str):
    paper = await db.papers.find_one({"id": paper_id}, {"_id": 0})
    if not paper:
        raise HTTPException(status_code=404, detail="Paper not found")
    
    if isinstance(paper.get('created_at'), str):
        paper['created_at'] = datetime.fromisoformat(paper['created_at'])
    
    return paper

@api_router.put("/papers/{paper_id}", response_model=Paper)
async def update_paper(paper_id: str, input: PaperCreate):
    existing = await db.papers.find_one({"id": paper_id})
    if not existing:
        raise HTTPException(status_code=404, detail="Paper not found")
    
    update_data = input.model_dump()
    await db.papers.update_one({"id": paper_id}, {"$set": update_data})
    
    updated = await db.papers.find_one({"id": paper_id}, {"_id": 0})
    if isinstance(updated.get('created_at'), str):
        updated['created_at'] = datetime.fromisoformat(updated['created_at'])
    
    return updated


# PDF Export Route
@api_router.get("/papers/{paper_id}/export-pdf")
async def export_paper_pdf(paper_id: str, answer_key: bool = False):
    """
    Export paper as PDF with optional answer key
    """
    paper = await db.papers.find_one({"id": paper_id}, {"_id": 0})
    if not paper:
        raise HTTPException(status_code=404, detail="Paper not found")
    
    # Get branding if available
    branding = None
    if paper.get('branding_id'):
        branding = await db.branding.find_one({"id": paper['branding_id']}, {"_id": 0})
    
    try:
        from weasyprint import HTML, CSS
        from weasyprint.text.fonts import FontConfiguration
        
        # Build HTML content
        html_content = generate_paper_html(paper, branding, answer_key)
        
        # Generate PDF
        font_config = FontConfiguration()
        pdf_bytes = HTML(string=html_content).write_pdf(
            font_config=font_config,
            stylesheets=[CSS(string=get_pdf_css())]
        )
        
        filename = f"{paper['title']}_{'answer_key' if answer_key else 'question_paper'}.pdf"
        
        return StreamingResponse(
            io.BytesIO(pdf_bytes),
            media_type="application/pdf",
            headers={"Content-Disposition": f"attachment; filename={filename}"}
        )
    
    except Exception as e:
        logging.error(f"PDF Export Error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"PDF generation failed: {str(e)}")


# Branding Routes
@api_router.post("/branding", response_model=Branding)
async def create_branding(input: BrandingCreate):
    branding_dict = input.model_dump()
    branding_obj = Branding(**branding_dict)
    
    doc = branding_obj.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    
    await db.branding.insert_one(doc)
    return branding_obj

@api_router.get("/branding", response_model=List[Branding])
async def get_all_branding():
    branding_list = await db.branding.find({}, {"_id": 0}).to_list(100)
    
    for b in branding_list:
        if isinstance(b.get('created_at'), str):
            b['created_at'] = datetime.fromisoformat(b['created_at'])
    
    return branding_list

@api_router.get("/branding/{branding_id}", response_model=Branding)
async def get_branding(branding_id: str):
    branding = await db.branding.find_one({"id": branding_id}, {"_id": 0})
    if not branding:
        raise HTTPException(status_code=404, detail="Branding not found")
    
    if isinstance(branding.get('created_at'), str):
        branding['created_at'] = datetime.fromisoformat(branding['created_at'])
    
    return branding

@api_router.put("/branding/{branding_id}", response_model=Branding)
async def update_branding(branding_id: str, input: BrandingCreate):
    existing = await db.branding.find_one({"id": branding_id})
    if not existing:
        raise HTTPException(status_code=404, detail="Branding not found")
    
    update_data = input.model_dump()
    await db.branding.update_one({"id": branding_id}, {"$set": update_data})
    
    updated = await db.branding.find_one({"id": branding_id}, {"_id": 0})
    if isinstance(updated.get('created_at'), str):
        updated['created_at'] = datetime.fromisoformat(updated['created_at'])
    
    return updated

@api_router.delete("/branding/{branding_id}")
async def delete_branding(branding_id: str):
    result = await db.branding.delete_one({"id": branding_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Branding not found")
    return {"message": "Branding deleted successfully"}


# File Upload Route (for images/logos)
@api_router.post("/upload")
async def upload_file(file: UploadFile = File(...)):
    """
    Upload images/logos for questions or branding
    """
    allowed_extensions = ['.jpg', '.jpeg', '.png', '.gif']
    file_ext = Path(file.filename).suffix.lower()
    
    if file_ext not in allowed_extensions:
        raise HTTPException(status_code=400, detail="Only image files are allowed")
    
    # Generate unique filename
    unique_filename = f"{uuid.uuid4()}{file_ext}"
    file_path = UPLOADS_DIR / unique_filename
    
    # Save file
    with file_path.open("wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
    
    # Return URL path (relative)
    return {"url": f"/uploads/{unique_filename}", "filename": unique_filename}


# PTB Structure Routes
@api_router.get("/ptb/classes")
async def get_ptb_classes():
    """Get list of PTB classes"""
    return {"classes": [2, 3, 4, 5, 6, 7, 8, 9, 10]}

@api_router.get("/ptb/subjects")
async def get_ptb_subjects(class_level: int):
    """Get subjects for a specific class"""
    subjects_map = {
        2: ["English", "Urdu", "Mathematics", "General Knowledge"],
        3: ["English", "Urdu", "Mathematics", "General Knowledge"],
        4: ["English", "Urdu", "Mathematics", "General Science", "Social Studies"],
        5: ["English", "Urdu", "Mathematics", "General Science", "Social Studies"],
        6: ["English", "Urdu", "Mathematics", "General Science", "Social Studies", "Islamiat"],
        7: ["English", "Urdu", "Mathematics", "General Science", "Social Studies", "Islamiat"],
        8: ["English", "Urdu", "Mathematics", "General Science", "Social Studies", "Islamiat", "Computer"],
        9: ["English", "Urdu", "Mathematics", "Physics", "Chemistry", "Biology", "Pakistan Studies", "Islamiat", "Computer"],
        10: ["English", "Urdu", "Mathematics", "Physics", "Chemistry", "Biology", "Pakistan Studies", "Islamiat", "Computer"]
    }
    
    return {"subjects": subjects_map.get(class_level, [])}


# ============ HELPER FUNCTIONS ============

def generate_paper_html(paper: dict, branding: dict, answer_key: bool) -> str:
    """Generate HTML for PDF export"""
    
    # Header section
    header_html = ""
    
    # For answer keys, create a custom header with marks grid
    if answer_key:
        # Collect all questions with their marks
        all_questions = []
        question_counter = 1
        for section in paper.get('sections', []):
            for question in section.get('questions', []):
                all_questions.append({
                    'number': question_counter,
                    'marks': question.get('marks', 1)
                })
                question_counter += 1
        
        # Generate marks grid
        marks_grid_html = """
        <div class="marks-grid-container">
            <table class="marks-grid">
                <thead>
                    <tr class="grid-header-row">
        """
        
        # Row 1: Question numbers
        for q in all_questions:
            marks_grid_html += f'<th class="grid-cell">Q{q["number"]}</th>'
        marks_grid_html += '<th class="grid-cell total-cell">Total</th>'
        marks_grid_html += '</tr></thead><tbody><tr class="grid-marks-row">'
        
        # Row 2: Marks per question
        for q in all_questions:
            marks_grid_html += f'<td class="grid-cell marks-cell">[{int(q["marks"]) if q["marks"].is_integer() else q["marks"]}]</td>'
        marks_grid_html += f'<td class="grid-cell marks-cell total-cell">[{int(paper.get("total_marks", 0)) if isinstance(paper.get("total_marks"), float) and paper.get("total_marks").is_integer() else paper.get("total_marks", 0)}]</td>'
        marks_grid_html += '</tr><tr class="grid-obtained-row">'
        
        # Row 3: Marks obtained (blank for teacher to fill)
        for q in all_questions:
            marks_grid_html += '<td class="grid-cell obtained-cell">&nbsp;</td>'
        marks_grid_html += '<td class="grid-cell obtained-cell total-cell">&nbsp;</td>'
        marks_grid_html += '</tr></tbody></table></div>'
        
        # Build answer key header with school details and marks grid
        logo_html = ""
        if branding and branding.get('logo_url'):
            logo_html = f'<img src="{branding.get("logo_url")}" class="logo" />'
        
        if branding:
            header_html = f"""
            <div class="answer-key-header">
                <div class="header-top">
                    {logo_html}
                    <div class="school-info">
                        <h1 class="school-name">{branding.get('school_name', '')}</h1>
                        <p class="school-address">{branding.get('school_address', '')}</p>
                    </div>
                </div>
                <div class="paper-info">
                    <table class="info-table">
                        <tr>
                            <td><strong>Subject:</strong> {paper.get('subject', '')}</td>
                            <td><strong>Class:</strong> {paper.get('class_level', '')}</td>
                        </tr>
                        <tr>
                            <td><strong>Exam:</strong> {paper.get('exam_name', '')}</td>
                            <td><strong>Date:</strong> {datetime.now().strftime('%d-%m-%Y')}</td>
                        </tr>
                        <tr>
                            <td><strong>Total Marks:</strong> {paper.get('total_marks', '')}</td>
                            <td><strong>Duration:</strong> {paper.get('duration_minutes', '')} minutes</td>
                        </tr>
                    </table>
                </div>
                <h2 class="marks-grid-title">Teacher Marking Grid</h2>
                {marks_grid_html}
            </div>
            <hr class="header-separator" />
            """
        else:
            header_html = f"""
            <div class="answer-key-header">
                <div class="header-top">
                    <h1 class="school-name">{paper.get('exam_name', 'Examination')}</h1>
                </div>
                <div class="paper-info">
                    <table class="info-table">
                        <tr>
                            <td><strong>Subject:</strong> {paper.get('subject', '')}</td>
                            <td><strong>Class:</strong> {paper.get('class_level', '')}</td>
                        </tr>
                        <tr>
                            <td><strong>Date:</strong> {datetime.now().strftime('%d-%m-%Y')}</td>
                            <td><strong>Duration:</strong> {paper.get('duration_minutes', '')} minutes</td>
                        </tr>
                        <tr>
                            <td colspan="2"><strong>Total Marks:</strong> {paper.get('total_marks', '')}</td>
                        </tr>
                    </table>
                </div>
                <h2 class="marks-grid-title">Teacher Marking Grid</h2>
                {marks_grid_html}
            </div>
            <hr class="header-separator" />
            """
    else:
        # Regular question paper header (without marks grid)
        if branding:
            header_html = f"""
            <div class="header">
                {'<img src="' + branding.get('logo_url', '') + '" class="logo" />' if branding.get('logo_url') else ''}
                <h1 class="school-name">{branding.get('school_name', '')}</h1>
                <p class="school-address">{branding.get('school_address', '')}</p>
                <div class="exam-info">
                    <p>{branding.get('header_line_1', paper.get('exam_name', ''))}</p>
                    <p>{branding.get('header_line_2', f"Class {paper.get('class_level', '')}")}</p>
                    <p>{branding.get('header_line_3', f"Total Marks: {paper.get('total_marks', '')} | Time: {paper.get('duration_minutes', '')} minutes")}</p>
                    <p>{branding.get('header_line_4', datetime.now().strftime('%d-%m-%Y'))}</p>
                </div>
            </div>
            <hr />
            """
        else:
            header_html = f"""
            <div class="header">
                <h1>{paper.get('exam_name', 'Examination')}</h1>
                <p>Class {paper.get('class_level', '')} - {paper.get('subject', '')}</p>
                <p>Total Marks: {paper.get('total_marks', '')} | Time: {paper.get('duration_minutes', '')} minutes</p>
                <p>Date: {datetime.now().strftime('%d-%m-%Y')}</p>
            </div>
            <hr />
            """
    
    # Build sections
    sections_html = ""
    for idx, section in enumerate(paper.get('sections', []), start=1):
        sections_html += f"""
        <div class="section">
            <h2>Section {idx}: {section.get('title', '')}</h2>
            <p class="section-instructions">{section.get('instructions', '')}</p>
        """
        
        for q_idx, question in enumerate(section.get('questions', []), start=1):
            q_num = question.get('number', q_idx)
            sections_html += f"""
            <div class="question">
                <p class="question-stem"><strong>Q{q_num}.</strong> {question.get('stem', '')} <span class="marks">[{question.get('marks', '')} marks]</span></p>
            """
            
            # Add choices for MCQs
            if question.get('choices'):
                sections_html += '<ul class="choices">'
                for choice_idx, choice in enumerate(question.get('choices', []), start=1):
                    label = chr(64 + choice_idx)  # A, B, C, D
                    sections_html += f'<li><strong>{label})</strong> {choice}</li>'
                sections_html += '</ul>'
            
            # Add answer key if requested
            if answer_key:
                sections_html += f'<p class="answer"><strong>Answer:</strong> {question.get("correct_answer", "N/A")}</p>'
                if question.get('solution_explanation'):
                    sections_html += f'<p class="solution"><strong>Solution:</strong> {question.get("solution_explanation", "")}</p>'
            
            sections_html += '</div>'
        
        sections_html += '</div>'
    
    # Complete HTML
    html = f"""
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="UTF-8">
        <title>{paper.get('title', 'Question Paper')}</title>
    </head>
    <body>
        {header_html}
        <h1 class="paper-title">{paper.get('title', 'Question Paper')}</h1>
        {sections_html}
    </body>
    </html>
    """
    
    return html

def get_pdf_css() -> str:
    """CSS for PDF generation with Urdu support"""
    return """
    @page {
        size: A4;
        margin: 2cm;
    }
    
    body {
        font-family: 'Noto Nastaliq Urdu', 'Noto Sans', Arial, sans-serif;
        font-size: 12pt;
        line-height: 1.6;
        color: #000;
    }
    
    .header {
        text-align: center;
        margin-bottom: 20px;
    }
    
    .logo {
        max-width: 80px;
        max-height: 80px;
    }
    
    .school-name {
        font-size: 18pt;
        font-weight: bold;
        margin: 10px 0;
    }
    
    .school-address {
        font-size: 10pt;
        margin: 5px 0;
    }
    
    .exam-info p {
        margin: 3px 0;
        font-size: 11pt;
    }
    
    hr {
        border: none;
        border-top: 2px solid #000;
        margin: 15px 0;
    }
    
    .header-separator {
        border: none;
        border-top: 3px double #000;
        margin: 20px 0;
    }
    
    .paper-title {
        text-align: center;
        font-size: 16pt;
        font-weight: bold;
        margin: 20px 0;
    }
    
    .section {
        margin: 20px 0;
        page-break-inside: avoid;
    }
    
    .section h2 {
        font-size: 14pt;
        font-weight: bold;
        margin-bottom: 10px;
        border-bottom: 1px solid #333;
        padding-bottom: 5px;
    }
    
    .section-instructions {
        font-style: italic;
        margin-bottom: 15px;
        font-size: 11pt;
    }
    
    .question {
        margin: 15px 0;
        padding: 10px 0;
    }
    
    .question-stem {
        margin-bottom: 10px;
        direction: auto;
    }
    
    .marks {
        float: right;
        font-style: italic;
        color: #666;
    }
    
    .choices {
        list-style: none;
        padding-left: 20px;
        margin: 10px 0;
    }
    
    .choices li {
        margin: 5px 0;
        direction: auto;
    }
    
    .answer {
        background-color: #f0f0f0;
        padding: 8px;
        margin-top: 10px;
        border-left: 3px solid #4CAF50;
    }
    
    .solution {
        background-color: #f9f9f9;
        padding: 8px;
        margin-top: 5px;
        border-left: 3px solid #2196F3;
        font-size: 11pt;
    }
    
    /* Answer Key Header Styles */
    .answer-key-header {
        margin-bottom: 25px;
        page-break-inside: avoid;
        page-break-after: avoid;
    }
    
    .answer-key-header .header-top {
        text-align: center;
        margin-bottom: 15px;
        position: relative;
    }
    
    .answer-key-header .logo {
        display: block;
        margin: 0 auto 10px auto;
    }
    
    .answer-key-header .school-info {
        text-align: center;
    }
    
    .answer-key-header .school-name {
        font-size: 20pt;
        font-weight: bold;
        margin: 5px 0;
        color: #1a1a1a;
    }
    
    .answer-key-header .school-address {
        font-size: 11pt;
        margin: 5px 0;
        color: #444;
    }
    
    .answer-key-header .paper-info {
        margin: 15px 0;
        padding: 10px;
        background-color: #f8f8f8;
        border: 1px solid #ddd;
        border-radius: 4px;
    }
    
    .info-table {
        width: 100%;
        border-collapse: collapse;
    }
    
    .info-table td {
        padding: 5px 10px;
        font-size: 11pt;
    }
    
    .info-table strong {
        font-weight: bold;
        color: #333;
    }
    
    .marks-grid-title {
        font-size: 14pt;
        font-weight: bold;
        text-align: center;
        margin: 15px 0 10px 0;
        color: #2c3e50;
        text-transform: uppercase;
        letter-spacing: 0.5px;
    }
    
    .marks-grid-container {
        margin: 15px 0;
        overflow-x: auto;
        page-break-inside: avoid;
    }
    
    .marks-grid {
        width: 100%;
        border-collapse: collapse;
        border: 2px solid #000;
        margin: 0 auto;
        font-size: 10pt;
    }
    
    .marks-grid th,
    .marks-grid td {
        border: 1px solid #333;
        padding: 8px 4px;
        text-align: center;
        min-width: 35px;
    }
    
    .marks-grid .grid-header-row th {
        background-color: #34495e;
        color: white;
        font-weight: bold;
        font-size: 10pt;
        padding: 10px 4px;
    }
    
    .marks-grid .grid-marks-row td {
        background-color: #ecf0f1;
        font-weight: bold;
        font-size: 9pt;
        color: #555;
    }
    
    .marks-grid .grid-obtained-row td {
        background-color: white;
        height: 35px;
        font-size: 11pt;
    }
    
    .marks-grid .total-cell {
        background-color: #3498db !important;
        color: white !important;
        font-weight: bold;
        min-width: 50px;
    }
    
    .marks-grid .grid-marks-row .total-cell {
        background-color: #2980b9 !important;
        color: white !important;
    }
    
    .marks-grid .grid-obtained-row .total-cell {
        background-color: #e8f4f8 !important;
        color: #000 !important;
        border: 2px solid #2980b9 !important;
    }
    """


# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
