// --------------------------------------------------------------
// api.js – Axios service
// --------------------------------------------------------------
// This file centralizes API communication for the frontend.
// Instead of calling fetch() directly everywhere, we use this
// axios instance so that all requests share the same base URL
// and can easily add headers or interceptors in the future.
// --------------------------------------------------------------

import axios from "axios";

// Create an axios instance with a base URL pointing to our backend API.
// The URL can be customized via environment variable (.env file) so
// we don't hardcode localhost for production or testing environments.

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:5001",
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 10000, // 10 second timeout
});

// Add request interceptor for debugging
api.interceptors.request.use(
  (config) => {
    console.log(`[API] ${config.method?.toUpperCase()} ${config.baseURL}${config.url}`);
    return config;
  },
  (error) => {
    console.error("[API] Request error:", error);
    return Promise.reject(error);
  }
);

// Add response interceptor for debugging and better error handling
api.interceptors.response.use(
  (response) => {
    console.log(`[API] Response:`, response.status, response.data);
    return response;
  },
  (error) => {
    console.error("[API] Response error:", error.message);
    
    // Handle network errors (no response from server)
    if (!error.response) {
      if (error.code === 'ECONNABORTED') {
        error.userMessage = 'Request timed out. The server is taking too long to respond.';
      } else if (error.message === 'Network Error' || error.code === 'ERR_NETWORK') {
        error.userMessage = 'Cannot connect to backend server.\n\nPlease check:\n1. Backend is running: cd NOVA-Server && python3 app.py\n2. Server is on port 5001\n3. No firewall blocking connections\n\nCheck browser console (F12) for more details.';
      } else {
        error.userMessage = `Network error: ${error.message}`;
      }
    } else if (error.response) {
      // Server responded with an error
      console.error("[API] Error data:", error.response.data);
      console.error("[API] Error status:", error.response.status);
      error.userMessage = error.response.data?.error || error.message;
    }
    
    return Promise.reject(error);
  }
);

// API Service Functions
// These functions provide a clean interface to all backend endpoints

// ==================== Authentication Endpoints ====================
export const authAPI = {
  // Register new user
  register: (userData) => api.post("/auth/register", userData),
  
  // Send verification code (step 1 of login)
  sendCode: (email, password) => api.post("/auth/send-code", { email, password }),
  
  // Verify code and login (step 2 of login)
  verifyCode: (email, code) => api.post("/auth/verify-code", { email, code }),
};

// ==================== User Endpoints ====================
export const userAPI = {
  // Get all users
  getAll: () => api.get("/users"),
  
  // Create a new user
  create: (userData) => api.post("/users", userData),
  
  // Get a specific user by ID
  get: (userId) => api.get(`/users/${userId}`),
  
  // Update a user
  update: (userId, userData) => api.put(`/users/${userId}`, userData),
  
  // Delete a user
  delete: (userId) => api.delete(`/users/${userId}`),
};

// ==================== Student Endpoints ====================
export const studentAPI = {
  // Get all students
  getAll: () => api.get("/students"),
  
  // Get a specific student by ID
  get: (studentId) => api.get(`/students/${studentId}`),
  
  // Create a new student
  create: (studentData) => api.post("/students", studentData),
  
  // Update a student
  update: (studentId, studentData) => api.put(`/students/${studentId}`, studentData),
  
  // Delete a student
  delete: (studentId) => api.delete(`/students/${studentId}`),
};

// ==================== Class Endpoints ====================
export const classAPI = {
  // Get all classes
  getAll: () => api.get("/classes"),
  
  // Create a new class
  create: (classData) => api.post("/classes", classData),
  
  // Get a specific class by ID
  get: (classId) => api.get(`/classes/${classId}`),
  
  // Update a class
  update: (classId, classData) => api.put(`/classes/${classId}`, classData),
  
  // Delete a class
  delete: (classId) => api.delete(`/classes/${classId}`),
  
  // Get class roster (students enrolled in a class)
  getRoster: (classId) => api.get(`/classes/${classId}/roster`),
};

// ==================== Attendance Endpoints ====================
export const attendanceAPI = {
  // Log attendance
  log: (attendanceData) => api.post("/attendance", attendanceData),
  
  // Get attendance records
  get: (classId, date) => api.get("/attendance", { params: { class_id: classId, date } }),
  
  // Get recent attendance logs (for Tap Monitor)
  getRecent: (limit = 20) => api.get("/attendance/recent", { params: { limit } }),
  
  // Get attendance statistics (for Dashboard charts)
  getStatistics: (classId) => api.get("/attendance/statistics", { params: classId ? { class_id: classId } : {} }),
  
  // Get student attendance statistics
  getStudentStats: (classId) => api.get("/attendance/student-stats", { params: classId ? { class_id: classId } : {} }),
};

// ==================== RFID & Face Recognition Endpoints ====================
export const verificationAPI = {
  // Scan RFID card - automatically matches and marks attendance
  scanRFID: (rfidId, courseCode) => api.post("/rfid/scan", { 
    rfid_id: rfidId,
    course_code: courseCode 
  }),
  
  // Verify face
  verifyFace: (studentId, photoData) => api.post("/face/verify", { student_id: studentId, photo_data: photoData }),

  // Enroll face embedding for a student (DeepFace runs on backend)
  // Body: { student_id, image_base64 } OR { rfid_id, image_base64 }
  enrollFace: (payload) => api.post("/face/enroll", payload),
};

// ==================== Comments Endpoints ====================
export const commentsAPI = {
  // Create a comment for a photo/attendance log
  create: (photoId, comment) => api.post("/comments", { photoId, comment }),
  
  // Get all comments (optional filters: log_id, student_id)
  getAll: (logId, studentId) => api.get("/comments", { 
    params: { 
      ...(logId && { log_id: logId }),
      ...(studentId && { student_id: studentId })
    } 
  }),
  
  // Get comments for a specific log
  getByLog: (logId) => api.get(`/comments/${logId}`),
};
