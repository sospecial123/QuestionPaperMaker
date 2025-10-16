import requests
import sys
import json
from datetime import datetime

class PTBAPITester:
    def __init__(self, base_url="https://examcrafter-4.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.tests_run = 0
        self.tests_passed = 0
        self.created_question_id = None
        self.created_paper_id = None
        self.created_branding_id = None

    def run_test(self, name, method, endpoint, expected_status, data=None, params=None):
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint}"
        headers = {'Content-Type': 'application/json'}

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, params=params)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=headers)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    return success, response.json() if response.content else {}
                except:
                    return success, {}
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                print(f"   Response: {response.text[:200]}")
                return False, {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_root_endpoint(self):
        """Test API root endpoint"""
        return self.run_test("API Root", "GET", "", 200)

    def test_get_questions(self):
        """Test getting all questions"""
        success, response = self.run_test("Get All Questions", "GET", "questions", 200)
        if success:
            print(f"   Found {len(response)} questions")
        return success, response

    def test_filter_questions(self):
        """Test question filtering"""
        # Test class filter
        success1, response1 = self.run_test(
            "Filter Questions by Class 5", 
            "GET", 
            "questions", 
            200, 
            params={"class_level": 5}
        )
        if success1:
            print(f"   Found {len(response1)} questions for Class 5")

        # Test subject filter
        success2, response2 = self.run_test(
            "Filter Questions by Subject", 
            "GET", 
            "questions", 
            200, 
            params={"subject": "Mathematics"}
        )
        if success2:
            print(f"   Found {len(response2)} questions for Mathematics")

        return success1 and success2

    def test_create_question(self):
        """Test creating a new question"""
        question_data = {
            "class_level": 5,
            "subject": "Test Subject",
            "chapter": "Test Chapter",
            "topic": "Test Topic",
            "difficulty": 3,
            "question_type": "MCQ",
            "stem": "What is 2 + 2?",
            "choices": ["2", "3", "4", "5"],
            "correct_answer": "4",
            "solution_explanation": "Basic addition",
            "marks": 1.0,
            "language": "en"
        }
        
        success, response = self.run_test(
            "Create Question", 
            "POST", 
            "questions", 
            200, 
            data=question_data
        )
        
        if success and response.get('id'):
            self.created_question_id = response['id']
            print(f"   Created question with ID: {self.created_question_id}")
        
        return success

    def test_get_single_question(self):
        """Test getting a single question"""
        if not self.created_question_id:
            print("❌ Skipping - No question ID available")
            return False
            
        return self.run_test(
            "Get Single Question", 
            "GET", 
            f"questions/{self.created_question_id}", 
            200
        )[0]

    def test_update_question(self):
        """Test updating a question"""
        if not self.created_question_id:
            print("❌ Skipping - No question ID available")
            return False
            
        update_data = {
            "class_level": 5,
            "subject": "Updated Subject",
            "chapter": "Updated Chapter",
            "topic": "Updated Topic",
            "difficulty": 4,
            "question_type": "Short",
            "stem": "What is 3 + 3?",
            "correct_answer": "6",
            "marks": 2.0,
            "language": "en"
        }
        
        return self.run_test(
            "Update Question", 
            "PUT", 
            f"questions/{self.created_question_id}", 
            200, 
            data=update_data
        )[0]

    def test_get_papers(self):
        """Test getting all papers"""
        success, response = self.run_test("Get All Papers", "GET", "papers", 200)
        if success:
            print(f"   Found {len(response)} papers")
        return success, response

    def test_create_paper(self):
        """Test creating a new paper"""
        paper_data = {
            "title": "Test Paper",
            "class_level": 5,
            "subject": "Mathematics",
            "exam_name": "Test Exam",
            "total_marks": 10.0,
            "duration_minutes": 60,
            "creation_mode": "manual",
            "sections": [{
                "title": "Section A",
                "instructions": "Answer all questions",
                "questions": [{
                    "number": 1,
                    "stem": "What is 1 + 1?",
                    "question_type": "Short",
                    "marks": 2,
                    "correct_answer": "2"
                }]
            }]
        }
        
        success, response = self.run_test(
            "Create Paper", 
            "POST", 
            "papers", 
            200, 
            data=paper_data
        )
        
        if success and response.get('id'):
            self.created_paper_id = response['id']
            print(f"   Created paper with ID: {self.created_paper_id}")
        
        return success

    def test_get_single_paper(self):
        """Test getting a single paper"""
        if not self.created_paper_id:
            print("❌ Skipping - No paper ID available")
            return False
            
        return self.run_test(
            "Get Single Paper", 
            "GET", 
            f"papers/{self.created_paper_id}", 
            200
        )[0]

    def test_get_branding(self):
        """Test getting all branding"""
        success, response = self.run_test("Get All Branding", "GET", "branding", 200)
        if success:
            print(f"   Found {len(response)} branding configs")
        return success, response

    def test_create_branding(self):
        """Test creating branding"""
        branding_data = {
            "school_name": "Test School",
            "school_address": "Test Address",
            "header_line_1": "Test Exam",
            "header_line_2": "Class: ___ Section: ___",
            "header_line_3": "Total Marks: ___ Time: ___ minutes",
            "header_line_4": "Date: __________"
        }
        
        success, response = self.run_test(
            "Create Branding", 
            "POST", 
            "branding", 
            200, 
            data=branding_data
        )
        
        if success and response.get('id'):
            self.created_branding_id = response['id']
            print(f"   Created branding with ID: {self.created_branding_id}")
        
        return success

    def test_ptb_endpoints(self):
        """Test PTB structure endpoints"""
        success1 = self.run_test("Get PTB Classes", "GET", "ptb/classes", 200)[0]
        success2 = self.run_test("Get PTB Subjects", "GET", "ptb/subjects", 200, params={"class_level": 5})[0]
        return success1 and success2

    def test_pdf_export(self):
        """Test PDF export functionality"""
        if not self.created_paper_id:
            print("❌ Skipping PDF export - No paper ID available")
            return False
            
        # Test question paper export
        success1 = self.run_test(
            "Export Question Paper PDF", 
            "GET", 
            f"papers/{self.created_paper_id}/export-pdf", 
            200,
            params={"answer_key": False}
        )[0]
        
        # Test answer key export
        success2 = self.run_test(
            "Export Answer Key PDF", 
            "GET", 
            f"papers/{self.created_paper_id}/export-pdf", 
            200,
            params={"answer_key": True}
        )[0]
        
        return success1 and success2

    def cleanup_test_data(self):
        """Clean up created test data"""
        print("\n🧹 Cleaning up test data...")
        
        if self.created_question_id:
            success = self.run_test(
                "Delete Test Question", 
                "DELETE", 
                f"questions/{self.created_question_id}", 
                200
            )[0]
            if success:
                print("   ✅ Test question deleted")

def main():
    print("🚀 Starting PTB Question Paper Generator API Tests")
    print("=" * 60)
    
    tester = PTBAPITester()
    
    # Run all tests
    tests = [
        ("API Root", tester.test_root_endpoint),
        ("Get Questions", tester.test_get_questions),
        ("Filter Questions", tester.test_filter_questions),
        ("Create Question", tester.test_create_question),
        ("Get Single Question", tester.test_get_single_question),
        ("Update Question", tester.test_update_question),
        ("Get Papers", tester.test_get_papers),
        ("Create Paper", tester.test_create_paper),
        ("Get Single Paper", tester.test_get_single_paper),
        ("Get Branding", tester.test_get_branding),
        ("Create Branding", tester.test_create_branding),
        ("PTB Endpoints", tester.test_ptb_endpoints),
        ("PDF Export", tester.test_pdf_export)
    ]
    
    for test_name, test_func in tests:
        try:
            test_func()
        except Exception as e:
            print(f"❌ {test_name} failed with exception: {str(e)}")
    
    # Cleanup
    tester.cleanup_test_data()
    
    # Print results
    print("\n" + "=" * 60)
    print(f"📊 Test Results: {tester.tests_passed}/{tester.tests_run} tests passed")
    
    if tester.tests_passed == tester.tests_run:
        print("🎉 All tests passed!")
        return 0
    else:
        print(f"⚠️  {tester.tests_run - tester.tests_passed} tests failed")
        return 1

if __name__ == "__main__":
    sys.exit(main())