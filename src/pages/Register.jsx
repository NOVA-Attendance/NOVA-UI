// ============================================================================
// Register.jsx – NOVA Registration Page
// ----------------------------------------------------------------------------

import { useState } from "react";
import {
  Box,
  Container,
  Paper,
  Typography,
  TextField,
  Button,
  Alert,
  CircularProgress,
  Avatar,
  MenuItem,
  Select,
  FormControl,
  InputLabel,
} from "@mui/material";
import PersonAddIcon from "@mui/icons-material/PersonAdd";
import { authAPI } from "../services/api";
import novaLogo from "../assets/nova-logo.png";

export default function Register() {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    course_code: "",
    role: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    // Client-side validation with specific messages
    if (!formData.name || !formData.name.trim()) {
      setError("Please enter your full name");
      setLoading(false);
      return;
    }

    if (!formData.email || !formData.email.trim()) {
      setError("Please enter your email address");
      setLoading(false);
      return;
    }

    if (!formData.email.includes('@') || !formData.email.includes('.')) {
      setError("Please enter a valid email address");
      setLoading(false);
      return;
    }

    if (!formData.course_code || !formData.course_code.trim()) {
      setError("Please enter a course code");
      setLoading(false);
      return;
    }

    if (!formData.role) {
      setError("Please select a role (Professor or TA)");
      setLoading(false);
      return;
    }

    if (!formData.password || formData.password.length < 6) {
      setError("Password must be at least 6 characters long");
      setLoading(false);
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError("Passwords do not match. Please make sure both password fields are the same.");
      setLoading(false);
      return;
    }

    try {
      const response = await authAPI.register({
        name: formData.name.trim(),
        email: formData.email.trim().toLowerCase(),
        password: formData.password,
        course_code: formData.course_code.trim().toUpperCase(),
        role: formData.role,
      });

      setSuccess(true);
      setTimeout(() => {
        window.location.hash = "#login";
      }, 2000);
    } catch (error) {
      // Show specific error message from backend, or a helpful default
      let errorMessage = "Registration failed. Please try again.";
      
      // Use user-friendly message from interceptor if available
      if (error.userMessage) {
        errorMessage = error.userMessage;
      } else if (error.response?.data?.error) {
        // Backend returned a specific error
        errorMessage = error.response.data.error;
      } else if (error.message) {
        // Other error messages
        errorMessage = error.message;
      }
      
      setError(errorMessage);
      console.error("Registration error:", {
        message: error.message,
        userMessage: error.userMessage,
        response: error.response?.data,
        code: error.code,
        request: error.request,
        fullError: error
      });
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <Box
        sx={{
          height: "100vh",
          width: "100vw",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          bgcolor: "background.default",
          position: "fixed",
          top: 0,
          left: 0,
        }}
      >
        <Container maxWidth="sm">
          <Paper sx={{ p: 4, textAlign: "center" }}>
            <Alert severity="success" sx={{ mb: 2 }}>
              Registration successful! Redirecting to login...
            </Alert>
            <Button variant="contained" onClick={() => window.location.hash = "#login"}>
              Go to Login
            </Button>
          </Paper>
        </Container>
      </Box>
    );
  }

  return (
    <Box
      sx={{
        height: "100vh",
        width: "100vw",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        bgcolor: "background.default",
        backgroundImage: "linear-gradient(135deg, #0B1220 0%, #1a1f35 100%)",
        position: "fixed",
        top: 0,
        left: 0,
        overflow: "auto",
      }}
    >
      <Container maxWidth="sm">
        <Paper
          sx={{
            p: 4,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            bgcolor: "background.paper",
          }}
        >
          <Avatar src={novaLogo} sx={{ width: 80, height: 80, mb: 2 }} />
          <Typography variant="h4" fontWeight={700} gutterBottom>
            Create Account
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            Register for NOVA Attendance System
          </Typography>

          {error && (
            <Alert 
              severity="error" 
              sx={{ width: "100%", mb: 2 }}
              onClose={() => setError("")}
            >
              <Typography variant="body2" fontWeight={600} gutterBottom>
                Registration Failed
              </Typography>
              <Typography variant="body2" component="div" sx={{ whiteSpace: "pre-line" }}>
                {error}
              </Typography>
            </Alert>
          )}

          <Box component="form" onSubmit={handleSubmit} sx={{ width: "100%" }}>
            <TextField
              fullWidth
              label="Full Name"
              name="name"
              value={formData.name}
              onChange={handleChange}
              required
              sx={{ mb: 2 }}
            />
            <TextField
              fullWidth
              label="Email Address"
              name="email"
              type="email"
              value={formData.email}
              onChange={handleChange}
              required
              sx={{ mb: 2 }}
              helperText="This is where you'll receive verification codes for 2-step verification"
            />
            <TextField
              fullWidth
              label="Course Code"
              name="course_code"
              value={formData.course_code}
              onChange={handleChange}
              required
              placeholder="e.g., CS3001"
              sx={{ mb: 2 }}
              helperText="The course code you'll be managing attendance for"
            />
            <FormControl fullWidth required sx={{ mb: 2 }}>
              <InputLabel>Role</InputLabel>
              <Select
                name="role"
                value={formData.role}
                label="Role"
                onChange={handleChange}
              >
                <MenuItem value="prof">Professor</MenuItem>
                <MenuItem value="ta">Teaching Assistant (TA)</MenuItem>
              </Select>
            </FormControl>
            <TextField
              fullWidth
              label="Password"
              name="password"
              type="password"
              value={formData.password}
              onChange={handleChange}
              required
              sx={{ mb: 2 }}
              helperText="Minimum 6 characters"
            />
            <TextField
              fullWidth
              label="Confirm Password"
              name="confirmPassword"
              type="password"
              value={formData.confirmPassword}
              onChange={handleChange}
              required
              sx={{ mb: 3 }}
            />
            <Button
              type="submit"
              fullWidth
              variant="contained"
              size="large"
              disabled={loading}
              startIcon={loading ? <CircularProgress size={20} /> : <PersonAddIcon />}
              sx={{ mb: 2 }}
            >
              {loading ? "Creating Account..." : "Create Account"}
            </Button>
            <Button
              fullWidth
              variant="text"
              onClick={() => window.location.hash = "#login"}
            >
              Already have an account? Login
            </Button>
          </Box>
        </Paper>
      </Container>
    </Box>
  );
}
