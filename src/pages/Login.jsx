// ============================================================================
// Login.jsx – NOVA Login Page with 2-Step Verification
// ----------------------------------------------------------------------------

import { useState, useEffect } from "react";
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
} from "@mui/material";
import LockIcon from "@mui/icons-material/Lock";
import EmailIcon from "@mui/icons-material/Email";
import VpnKeyIcon from "@mui/icons-material/VpnKey";
import { useAuth } from "../context/AuthContext";
import { authAPI } from "../services/api";
import novaLogo from "../assets/nova-logo.png";

export default function Login() {
  const { login, isAuthenticated } = useAuth();
  const [step, setStep] = useState(1); // 1 = email/password, 2 = verification code
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [verificationCode, setVerificationCode] = useState(""); // For display in dev mode

  // Reset form when component mounts (e.g., after logout)
  useEffect(() => {
    setStep(1);
    setEmail("");
    setPassword("");
    setCode("");
    setError("");
    setVerificationCode("");
  }, []);

  const handleStep1 = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    // Client-side validation
    if (!email || !email.trim()) {
      setError("Please enter your email address");
      setLoading(false);
      return;
    }

    if (!password || !password.trim()) {
      setError("Please enter your password");
      setLoading(false);
      return;
    }

    try {
      const response = await authAPI.sendCode(email.trim().toLowerCase(), password);
      
      if (response.data.email_sent) {
        // Email was sent successfully - real 2-step verification (like all professional sites)
        setVerificationCode(""); // Clear any previous code - security: don't show in UI
        // Don't show alert - just proceed to code entry (clean UX like Gmail, etc.)
      } else if (response.data.code) {
        // Email failed - show code as fallback (dev/testing mode only)
        setVerificationCode(response.data.code);
        alert(`Email not configured!\n\nYour verification code: ${response.data.code}\n\nTo enable email 2-step verification:\n1. Run: python3 setup_email.py\n2. Or create .env file with email credentials\n\nSee README_EMAIL.md for details`);
      } else {
        // No code in response - email should have been sent
        setVerificationCode("");
      }
      
      setStep(2);
    } catch (error) {
      let errorMessage = "Login failed. Please try again.";
      
      if (error.userMessage) {
        errorMessage = error.userMessage;
      } else if (error.response?.data?.error) {
        errorMessage = error.response.data.error;
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      setError(errorMessage);
      console.error("Login error:", {
        message: error.message,
        userMessage: error.userMessage,
        response: error.response?.data,
        code: error.code
      });
    } finally {
      setLoading(false);
    }
  };

  const handleStep2 = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    // Client-side validation
    if (!code || code.length !== 6) {
      setError("Please enter the 6-digit verification code");
      setLoading(false);
      return;
    }

    try {
      const response = await authAPI.verifyCode(email, code);
      
      if (response.data.user) {
        login(response.data.user);
        // Navigation will happen automatically via App.jsx
      } else {
        setError("Login successful but user data missing. Please try again.");
      }
    } catch (error) {
      let errorMessage = "Invalid verification code. Please try again.";
      
      if (error.userMessage) {
        errorMessage = error.userMessage;
      } else if (error.response?.data?.error) {
        errorMessage = error.response.data.error;
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      setError(errorMessage);
      console.error("Verification error:", {
        message: error.message,
        userMessage: error.userMessage,
        response: error.response?.data,
        code: error.code
      });
    } finally {
      setLoading(false);
    }
  };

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
            NOVA Login
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            Next-gen Online Verification for Attendance
          </Typography>

          {error && (
            <Alert 
              severity="error" 
              sx={{ width: "100%", mb: 2 }}
              onClose={() => setError("")}
            >
              <Typography variant="body2" fontWeight={600} gutterBottom>
                Login Failed
              </Typography>
              <Typography variant="body2" component="div" sx={{ whiteSpace: "pre-line" }}>
                {error}
              </Typography>
            </Alert>
          )}

          {step === 1 ? (
            <Box component="form" onSubmit={handleStep1} sx={{ width: "100%" }}>
              <TextField
                fullWidth
                label="Email Address"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                sx={{ mb: 2 }}
                helperText="Enter the email you registered with - verification code will be sent here"
                InputProps={{
                  startAdornment: <EmailIcon sx={{ mr: 1, color: "text.secondary" }} />,
                }}
              />
              <TextField
                fullWidth
                label="Password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                sx={{ mb: 3 }}
                InputProps={{
                  startAdornment: <LockIcon sx={{ mr: 1, color: "text.secondary" }} />,
                }}
              />
              <Button
                type="submit"
                fullWidth
                variant="contained"
                size="large"
                disabled={loading}
                sx={{ mb: 2 }}
              >
                {loading ? <CircularProgress size={24} /> : "Send Verification Code"}
              </Button>
            </Box>
          ) : (
            <Box component="form" onSubmit={handleStep2} sx={{ width: "100%" }}>
              <Alert severity="info" sx={{ width: "100%", mb: 2 }}>
                <Typography variant="body2" component="div">
                  <strong>Verification code sent to:</strong> {email}
                  {verificationCode ? (
                    <>
                      <br /><br />
                      <strong style={{ color: '#ff9800' }}>Dev Mode:</strong> Email not configured
                      <br /><strong style={{ fontSize: '18px', color: '#26C6DA' }}>Code: {verificationCode}</strong>
                    </>
                  ) : (
                    <>
                      <br /><br />
                      Please check your email inbox (and spam folder) for the 6-digit verification code.
                    </>
                  )}
                </Typography>
              </Alert>
              <TextField
                fullWidth
                label="Verification Code"
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                required
                placeholder="Enter 6-digit code"
                sx={{ mb: 3 }}
                InputProps={{
                  startAdornment: <VpnKeyIcon sx={{ mr: 1, color: "text.secondary" }} />,
                }}
              />
              <Button
                type="submit"
                fullWidth
                variant="contained"
                size="large"
                disabled={loading || code.length !== 6}
                sx={{ mb: 2 }}
              >
                {loading ? <CircularProgress size={24} /> : "Verify & Login"}
              </Button>
              <Button
                fullWidth
                variant="text"
                onClick={() => {
                  setStep(1);
                  setCode("");
                  setError("");
                }}
              >
                Back to Login
              </Button>
            </Box>
          )}

          <Box sx={{ mt: 3, textAlign: "center" }}>
            <Typography variant="body2" color="text.secondary">
              Don't have an account?{" "}
              <Button
                variant="text"
                size="small"
                onClick={() => window.location.hash = "#register"}
                sx={{ textTransform: "none" }}
              >
                Register here
              </Button>
            </Typography>
          </Box>
        </Paper>
      </Container>
    </Box>
  );
}
