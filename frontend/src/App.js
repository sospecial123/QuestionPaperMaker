import { useState, useEffect } from "react";
import "@/App.css";
import { BrowserRouter, Routes, Route, Link, useNavigate } from "react-router-dom";
import axios from "axios";
import Dashboard from "./pages/Dashboard";
import QuestionBank from "./pages/QuestionBank";
import PaperCreator from "./pages/PaperCreator";
import BrandingSettings from "./pages/BrandingSettings";
import PDFImport from "./pages/PDFImport";
import PapersList from "./pages/PapersList";
import ViewPaper from "./pages/ViewPaper";
import CSVImport from "./pages/CSVImport";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

function App() {
  return (
    <div className="App">
      <BrowserRouter>
        <Routes>
          <Route path="/view-paper/:paperId/:type" element={<ViewPaper />} />
          <Route path="/" element={<MainLayout />}>
            <Route index element={<Dashboard />} />
            <Route path="question-bank" element={<QuestionBank />} />
            <Route path="create-paper" element={<PaperCreator />} />
            <Route path="branding" element={<BrandingSettings />} />
            <Route path="pdf-import" element={<PDFImport />} />
            <Route path="csv-import" element={<CSVImport />} />
            <Route path="papers" element={<PapersList />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </div>
  );
}

const MainLayout = () => {
  const [isSidebarOpen, setSidebarOpen] = useState(true);

  return (
    <div className="layout">
      <Sidebar isOpen={isSidebarOpen} setIsOpen={setSidebarOpen} />
      <div className={`main-content ${isSidebarOpen ? 'sidebar-open' : 'sidebar-closed'}`}>
        <Header />
        <div className="page-content">
          <Routes>
            <Route index element={<Dashboard />} />
            <Route path="question-bank" element={<QuestionBank />} />
            <Route path="create-paper" element={<PaperCreator />} />
            <Route path="branding" element={<BrandingSettings />} />
            <Route path="pdf-import" element={<PDFImport />} />
            <Route path="papers" element={<PapersList />} />
          </Routes>
        </div>
      </div>
    </div>
  );
};

const Sidebar = ({ isOpen, setIsOpen }) => {
  return (
    <div className={`sidebar ${isOpen ? 'open' : 'closed'}`}>
      <div className="sidebar-header">
        <h2>PTB Generator</h2>
      </div>
      <nav className="sidebar-nav">
        <Link to="/" className="nav-item" data-testid="nav-dashboard">
          <span className="nav-icon">📊</span>
          <span className="nav-text">Dashboard</span>
        </Link>
        <Link to="/question-bank" className="nav-item" data-testid="nav-question-bank">
          <span className="nav-icon">📚</span>
          <span className="nav-text">Question Bank</span>
        </Link>
        <Link to="/create-paper" className="nav-item" data-testid="nav-create-paper">
          <span className="nav-icon">📝</span>
          <span className="nav-text">Create Paper</span>
        </Link>
        <Link to="/papers" className="nav-item" data-testid="nav-papers">
          <span className="nav-icon">📄</span>
          <span className="nav-text">My Papers</span>
        </Link>
        <Link to="/pdf-import" className="nav-item" data-testid="nav-pdf-import">
          <span className="nav-icon">📤</span>
          <span className="nav-text">Import PDF</span>
        </Link>
        <Link to="/csv-import" className="nav-item" data-testid="nav-csv-import">
          <span className="nav-icon">📊</span>
          <span className="nav-text">Import CSV</span>
        </Link>
        <Link to="/branding" className="nav-item" data-testid="nav-branding">
          <span className="nav-icon">🎨</span>
          <span className="nav-text">Branding</span>
        </Link>
      </nav>
    </div>
  );
};

const Header = () => {
  return (
    <div className="header">
      <h1>PTB Question Paper Generator</h1>
      <p className="subtitle">Punjab Textbook Board - Classes 2-10</p>
    </div>
  );
};

export default App;
