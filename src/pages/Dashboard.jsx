// ============================================================================
// Dashboard.jsx – NOVA Dashboard (Dark Themed, Full-width Analytics Layout)
// ----------------------------------------------------------------------------
// Author: Eknoor Goraya (NOVA Team 9)
// Project: NOVA – Smart Attendance and Monitoring System
// ----------------------------------------------------------------------------
// Purpose:
//    Implements the primary dashboard view for NOVA’s Smart Attendance System.
//    Displays key analytics, system metrics, and student attendance logs in a
//    responsive dark-mode interface that aligns with the NOVA design language.
//
// Description:
//    • Designed for full-width use with edge-to-edge containers.
//    • Integrates multiple analytic components (charts, tables, system widgets).
//    • Uses mock data as placeholders until backend (Firebase / NOVA-Server)
//      integration is complete.
//    • Fully responsive for desktops and large laptop screens.
//
// Features:
//    ✓ Three main analytics charts (Line, Pie, Bar) with uniform grid spacing.
//    ✓ Student attendance overview table with real-time progress visuals.
//    ✓ Lower section for recent student capture photo + system health monitor.
//    ✓ Consistent NOVA branding with header, footer, and dark gradient theme.
// ----------------------------------------------------------------------------
// Layout Summary:
//    Header     → NOVA branding and app subtitle
//    Top Row    → 3 Charts (Lecture Attendance, Overall Attendance, Avg Time)
//    Mid Row    → Student Attendance Overview Table
//    Bottom Row → Recent Photo Capture + System Health with Comment Tagger
//    Footer     → Project acknowledgment (Group 9)
//
// Dependencies:
//    • Material UI (MUI v5) for layout and theming
//    • Recharts for analytics visualizations
//    • NOVA custom components (SystemHealth, LogTable, CommentTagger, etc.)
// ----------------------------------------------------------------------------
// Notes for Developers:
//    - Replace mock data with live backend data in production.
//    - Maintain “md={3.9}” grid for perfect horizontal alignment at 100% zoom.
//    - Use <GlobalStyles> for theme overrides (avoid inline colors).
// ----------------------------------------------------------------------------
// Last Updated: October 2025
// ============================================================================

import { useState, useEffect } from "react";
import {
  Container,
  Grid,
  Paper,
  Typography,
  Box,
  AppBar,
  Toolbar,
  Avatar,
  LinearProgress,
  GlobalStyles,
} from "@mui/material";

// ---------------- Component Imports ----------------
import LogTable from "../components/LogTable";
import RecentPhoto from "../components/RecentPhoto";
import SystemHealth from "../components/SystemHealth";
import CommentTagger from "../components/CommentTagger";
import AttendanceLineChart from "../components/AttendanceLineChart";
import AvgTimeBarChart from "../components/AvgTimeBarChart";
import AttendancePieChart from "../components/AttendancePieChart";
import { useTapMonitor } from "../context/TapMonitorContext.jsx";
import { studentAPI, attendanceAPI } from "../services/api";

// ---------------- Asset Imports ----------------
import novaLogo from "../assets/nova-logo.png";

export default function Dashboard() {
  // Get most recent tap-in from shared context (auto-updates every 5 seconds)
  const { mostRecent } = useTapMonitor();

  // ---------------- State Management ----------------
  const [loading, setLoading] = useState(true);
  const [logs, setLogs] = useState([]);
  const [attendanceData, setAttendanceData] = useState([]);
  const [avgTimeData, setAvgTimeData] = useState([]);
  const [attendanceStats, setAttendanceStats] = useState({ attended: 0, absent: 0 });

  // ---------------- Fetch Real Data from Backend ----------------
  useEffect(() => {
    const fetchDashboardData = async () => {
      setLoading(true);
      try {
        // Fetch students
        const studentsResponse = await studentAPI.getAll();
        const students = studentsResponse.data;

        // Fetch student attendance statistics
        const statsResponse = await attendanceAPI.getStudentStats();
        const studentStats = statsResponse.data;

        // Map students with their attendance stats
        const formattedLogs = students.map((student) => {
          const stats = studentStats.find(s => s.student_id === student.student_id);
          const totalDays = stats?.days_present || 0;
          const totalAttendance = stats?.total_attendance || 0;
          
          return {
            id: student.student_id,
            name: student.name,
            studentNumber: student.student_number || "N/A",
            status: "In Class", // Could be calculated from recent attendance
            totalAttendance: `${totalDays} / ${totalDays + 5}`, // Simplified for now
            avgTime: Math.min(100, Math.max(0, (totalDays / (totalDays + 5)) * 100)), // Percentage
          };
        });

        setLogs(formattedLogs.sort((a, b) => a.name.localeCompare(b.name)));

        // Fetch attendance statistics for charts
        const attendanceStatsResponse = await attendanceAPI.getStatistics();
        const stats = attendanceStatsResponse.data;
        
        // Format for line chart (last 10 days)
        const formattedAttendanceData = stats.slice(0, 10).reverse().map((stat, index) => ({
          lecture: `${index + 1}`,
          count: stat.count || 0,
        }));
        setAttendanceData(formattedAttendanceData.length > 0 ? formattedAttendanceData : [
          { lecture: "1", count: 0 },
          { lecture: "2", count: 0 },
          { lecture: "3", count: 0 },
          { lecture: "4", count: 0 },
          { lecture: "5", count: 0 },
        ]);

        // Format for bar chart (student attendance percentages)
        const formattedAvgTimeData = formattedLogs.map((log) => ({
          name: log.name.split(" ")[0], // First name only
          avgTime: log.avgTime,
        }));
        setAvgTimeData(formattedAvgTimeData);

        // Calculate pie chart data
        const presentCount = formattedLogs.filter(log => log.avgTime > 50).length;
        const absentCount = formattedLogs.length - presentCount;
        setAttendanceStats({ attended: presentCount, absent: absentCount });

      } catch (error) {
        console.error("Error fetching dashboard data:", error);
        // Fallback to empty data
        setLogs([]);
        setAttendanceData([
          { lecture: "1", count: 0 },
          { lecture: "2", count: 0 },
          { lecture: "3", count: 0 },
          { lecture: "4", count: 0 },
          { lecture: "5", count: 0 },
        ]);
        setAvgTimeData([]);
        setAttendanceStats({ attended: 0, absent: 0 });
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
    // Refresh every 30 seconds
    const interval = setInterval(fetchDashboardData, 30000);
    return () => clearInterval(interval);
  }, []);

  // Use most recent from TapMonitor context (updates in real-time)
  const recent = mostRecent ? {
    id: mostRecent.id,
    name: mostRecent.name,
    photoUrl: mostRecent.photo,
  } : {
    id: 101,
    name: "No recent tap-ins",
    photoUrl: null,
  };

  // ========================================================================
  // LAYOUT + STRUCTURE
  // ========================================================================
  return (
    <Box
      sx={{
        flexGrow: 1,
        minHeight: "100vh",
        bgcolor: "background.default",
        color: "text.primary",
      }}
    >
      {/* ---------------- Global Styles ---------------- */}
      <GlobalStyles
        styles={{
          ".MuiContainer-root": {
            paddingLeft: "0 !important",
            paddingRight: "0 !important",
          },
          ".MuiPaper-root": {
            backgroundColor: "#0f172a !important",
            borderRadius: "12px !important",
          },
        }}
      />

      {/* ---------------- HEADER BAR ---------------- */}
      <AppBar
        position="static"
        color="default"
        sx={{
          bgcolor: "background.paper",
          borderBottom: "1px solid rgba(255,255,255,0.08)",
        }}
      >
        <Toolbar>
          <Avatar src={novaLogo} sx={{ width: 56, height: 56, mr: 2 }} />
          <Box>
            <Typography variant="h5" fontWeight={700}>
              NOVA Dashboard
            </Typography>
            <Typography variant="body2" color="primary.main">
              Next-gen Online Verification for Attendance
            </Typography>
          </Box>
        </Toolbar>
      </AppBar>

      {/* ---------------- MAIN CONTENT ---------------- */}
      <Container maxWidth={false} disableGutters>
        <Box sx={{ px: { xs: 2, sm: 3 }, py: 4 }}>
          {/* ========================================================================
              TOP ROW – 3 CHARTS (Even spacing at 100% zoom)
              ======================================================================== */}
          <Grid container spacing={3}>
            {/* Chart 1 – Attendance per Lecture */}
            <Grid item xs={12} md={4}>
              <Paper sx={{ p: 3, height: 850, display: "flex", flexDirection: "column" }}>
                <Typography variant="subtitle1" gutterBottom sx={{ fontSize: "1.1rem", fontWeight: 600, mb: 2 }}>
                  Attendance per Lecture
                </Typography>
                <Box
                  sx={{
                    flex: 1,
                    minHeight: 0,
                    width: "100%",
                  }}
                >
                  <AttendanceLineChart data={attendanceData} />
                </Box>
              </Paper>
            </Grid>

            {/* Chart 2 – Lecture Attendance (Pie) */}
            <Grid item xs={12} md={4}>
              <Paper
                sx={{
                  p: 3,
                  height: 850,
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "center",
                  alignItems: "center",
                  transform: "scale(1.01)",
                  transition: "transform 0.3s ease",
                  "&:hover": { transform: "scale(1.02)" },
                }}
              >
                <AttendancePieChart attended={attendanceStats.attended} absent={attendanceStats.absent} />
              </Paper>
            </Grid>

            {/* Chart 3 – Avg Time per Student */}
            <Grid item xs={12} md={4}>
              <Paper sx={{ p: 3, height: 850, display: "flex", flexDirection: "column" }}>
                <Typography variant="subtitle1" gutterBottom sx={{ fontSize: "1.1rem", fontWeight: 600, mb: 2 }}>
                  Average Time per Student (min)
                </Typography>
                <Box
                  sx={{
                    flex: 1,
                    minHeight: 0,
                    width: "100%",
                  }}
                >
                  <AvgTimeBarChart data={avgTimeData} />
                </Box>
              </Paper>
            </Grid>
          </Grid>

          {/* ========================================================================
              TABLE – Student Attendance Overview
              ======================================================================== */}
          <Grid item xs={12} sx={{ mt: 4 }}>
            <Paper sx={{ p: 3 }}>
              <Typography variant="h6" gutterBottom>
                Student Attendance Overview
              </Typography>

              {/* Table Header */}
              <Box
                sx={{
                  display: "grid",
                  gridTemplateColumns: "2fr 1fr 1fr 1fr 2fr",
                  gap: 2,
                  py: 1,
                  px: 1,
                  fontWeight: 600,
                  borderBottom: "1px solid rgba(255,255,255,0.1)",
                }}
              >
                <Typography>Name</Typography>
                <Typography>Student #</Typography>
                <Typography>Status</Typography>
                <Typography>Total Attendance</Typography>
                <Typography>Avg Time (min)</Typography>
              </Box>

              {/* Table Rows */}
              {logs.map((log) => (
                <Box
                  key={log.id}
                  sx={{
                    display: "grid",
                    gridTemplateColumns: "2fr 1fr 1fr 1fr 2fr",
                    gap: 2,
                    alignItems: "center",
                    py: 1.5,
                    px: 1,
                    borderBottom: "1px solid rgba(255,255,255,0.04)",
                    "&:hover": { bgcolor: "rgba(255,255,255,0.02)" },
                  }}
                >
                  <Typography>{log.name}</Typography>
                  <Typography>{log.studentNumber}</Typography>
                  <Typography
                    color={
                      log.status === "In Class" ? "success.main" : "error.main"
                    }
                  >
                    {log.status}
                  </Typography>
                  <Typography>{log.totalAttendance}</Typography>
                  <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                    <Typography sx={{ width: 30 }}>{log.avgTime}%</Typography>
                    <LinearProgress
                      variant="determinate"
                      value={log.avgTime}
                      sx={{
                        flexGrow: 1,
                        height: 6,
                        borderRadius: 2,
                        bgcolor: "rgba(255,255,255,0.08)",
                      }}
                    />
                  </Box>
                </Box>
              ))}
            </Paper>
          </Grid>

          {/* ========================================================================
              LOWER ROW – Photo + System Health
              ======================================================================== */}
          <Grid container spacing={3} sx={{ mt: 2 }}>
            <Grid item xs={12} md={6}>
              <Paper sx={{ p: 3, height: "100%" }}>
                <RecentPhoto name={recent.name} photoUrl={recent.photoUrl} />
              </Paper>
            </Grid>

            <Grid item xs={12} md={6}>
              <Paper sx={{ p: 3, height: "100%" }}>
                <SystemHealth />
                <Box sx={{ mt: 2 }}>
                  <CommentTagger photoId={recent.id} />
                </Box>
              </Paper>
            </Grid>
          </Grid>
        </Box>
      </Container>

      {/* ---------------- FOOTER ---------------- */}
      <Box
        component="footer"
        sx={{
          textAlign: "center",
          py: 2,
          bgcolor: "#0C1424",
          color: "text.secondary",
          borderTop: "1px solid rgba(255,255,255,0.08)",
          fontSize: "0.9rem",
        }}
      >
        © 2025 NOVA – Smart Attendance and Monitoring System (Group 9)
      </Box>
    </Box>
  );
}
