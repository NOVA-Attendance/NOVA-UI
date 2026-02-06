// ============================================================================
// ClassManagement.jsx – NOVA Class Management Page
// ----------------------------------------------------------------------------

import { useState, useEffect } from "react";
import {
  Container,
  Paper,
  Typography,
  Box,
  Button,
  TextField,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  AppBar,
  Toolbar,
  Avatar,
  IconButton,
  Chip,
  Alert,
  Snackbar,
  Divider,
  MenuItem,
  Select,
  FormControl,
  InputLabel,
} from "@mui/material";
import { DataGrid } from "@mui/x-data-grid";
import AddIcon from "@mui/icons-material/Add";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import RefreshIcon from "@mui/icons-material/Refresh";
import SearchIcon from "@mui/icons-material/Search";
import PeopleIcon from "@mui/icons-material/People";
import novaLogo from "../assets/nova-logo.png";
import { classAPI, userAPI, studentAPI } from "../services/api";

export default function ClassManagement() {
  // ---------------- State Management ----------------
  const [classes, setClasses] = useState([]);
  const [students, setStudents] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [openAddDialog, setOpenAddDialog] = useState(false);
  const [openEditDialog, setOpenEditDialog] = useState(false);
  const [openDeleteDialog, setOpenDeleteDialog] = useState(false);
  const [openRosterDialog, setOpenRosterDialog] = useState(false);
  const [selectedClass, setSelectedClass] = useState(null);
  const [roster, setRoster] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [snackbar, setSnackbar] = useState({ open: false, message: "", severity: "success" });

  // ---------------- Form State ----------------
  const [newClass, setNewClass] = useState({
    class_name: "",
    teacher_id: "",
    schedule: "",
  });
  const [editClass, setEditClass] = useState({
    id: null,
    class_name: "",
    teacher_id: "",
    schedule: "",
  });

  // ---------------- Data Grid Columns ----------------
  const columns = [
    { field: "id", headerName: "ID", width: 80 },
    { field: "class_name", headerName: "Class Name", flex: 1, minWidth: 200 },
    { field: "teacher_name", headerName: "Teacher", flex: 1, minWidth: 150 },
    { field: "schedule", headerName: "Schedule", flex: 1, minWidth: 150 },
    { field: "student_count", headerName: "Students", width: 120 },
    {
      field: "actions",
      headerName: "Actions",
      width: 250,
      sortable: false,
      renderCell: (params) => (
        <Box sx={{ display: "flex", gap: 0.5 }}>
          <IconButton
            size="small"
            onClick={() => handleViewRoster(params.row)}
            color="primary"
            title="View Roster"
          >
            <PeopleIcon fontSize="small" />
          </IconButton>
          <IconButton
            size="small"
            onClick={() => handleEditClass(params.row)}
            color="primary"
            title="Edit"
          >
            <EditIcon fontSize="small" />
          </IconButton>
          <IconButton
            size="small"
            onClick={() => handleOpenDeleteDialog(params.row)}
            color="error"
            title="Delete"
          >
            <DeleteIcon fontSize="small" />
          </IconButton>
        </Box>
      ),
    },
  ];

  // ---------------- Load Data from Backend ----------------
  useEffect(() => {
    fetchClasses();
    fetchTeachers();
  }, []);

  const fetchClasses = async () => {
    setLoading(true);
    try {
      const response = await classAPI.getAll();
      const data = response.data;
      
      const formattedClasses = data.map((classItem) => ({
        id: classItem.class_id,
        class_name: classItem.class_name,
        teacher_id: classItem.teacher_id,
        teacher_name: classItem.teacher_name || "N/A",
        schedule: classItem.schedule || "N/A",
        student_count: classItem.student_count || 0,
      }));
      
      setClasses(formattedClasses);
    } catch (error) {
      console.error("Error fetching classes:", error);
      setSnackbar({
        open: true,
        message: "Failed to load classes",
        severity: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchTeachers = async () => {
    try {
      const response = await userAPI.getAll();
      const data = response.data;
      // Filter for teachers only
      const teachers = data.filter(user => user.role === 'teacher');
      setTeachers(teachers);
    } catch (error) {
      console.error("Error fetching teachers:", error);
      setTeachers([]);
    }
  };

  // ---------------- Handle Add Class ----------------
  const handleAddClass = async () => {
    if (!newClass.class_name || !newClass.teacher_id) {
      setSnackbar({
        open: true,
        message: "Class name and teacher are required",
        severity: "error",
      });
      return;
    }

    setLoading(true);
    try {
      await classAPI.create({
        class_name: newClass.class_name,
        teacher_id: parseInt(newClass.teacher_id),
        schedule: newClass.schedule,
      });

      setSnackbar({ open: true, message: "Class created successfully!", severity: "success" });
      setOpenAddDialog(false);
      setNewClass({ class_name: "", teacher_id: "", schedule: "" });
      fetchClasses();
    } catch (error) {
      console.error("Error creating class:", error);
      const errorMessage = error.response?.data?.error || "Failed to create class";
      setSnackbar({ open: true, message: errorMessage, severity: "error" });
    } finally {
      setLoading(false);
    }
  };

  // ---------------- Handle Edit Class ----------------
  const handleEditClass = (classItem) => {
    setEditClass({
      id: classItem.id,
      class_name: classItem.class_name,
      teacher_id: classItem.teacher_id?.toString() || "",
      schedule: classItem.schedule || "",
    });
    setOpenEditDialog(true);
  };

  const handleUpdateClass = async () => {
    if (!editClass.class_name || !editClass.teacher_id) {
      setSnackbar({
        open: true,
        message: "Class name and teacher are required",
        severity: "error",
      });
      return;
    }

    setLoading(true);
    try {
      await classAPI.update(editClass.id, {
        class_name: editClass.class_name,
        teacher_id: parseInt(editClass.teacher_id),
        schedule: editClass.schedule,
      });

      setSnackbar({ open: true, message: "Class updated successfully!", severity: "success" });
      setOpenEditDialog(false);
      fetchClasses();
    } catch (error) {
      console.error("Error updating class:", error);
      const errorMessage = error.response?.data?.error || "Failed to update class";
      setSnackbar({ open: true, message: errorMessage, severity: "error" });
    } finally {
      setLoading(false);
    }
  };

  // ---------------- Handle Delete Class ----------------
  const handleOpenDeleteDialog = (classItem) => {
    setSelectedClass(classItem);
    setOpenDeleteDialog(true);
  };

  const handleDeleteClass = async () => {
    if (!selectedClass) return;

    setLoading(true);
    try {
      await classAPI.delete(selectedClass.id);
      setSnackbar({ open: true, message: "Class deleted successfully!", severity: "success" });
      setOpenDeleteDialog(false);
      fetchClasses();
    } catch (error) {
      console.error("Error deleting class:", error);
      const errorMessage = error.response?.data?.error || "Failed to delete class";
      setSnackbar({ open: true, message: errorMessage, severity: "error" });
    } finally {
      setLoading(false);
    }
  };

  // ---------------- Handle View Roster ----------------
  const handleViewRoster = async (classItem) => {
    try {
      const response = await classAPI.getRoster(classItem.id);
      setRoster(response.data);
      setSelectedClass(classItem);
      setOpenRosterDialog(true);
    } catch (error) {
      console.error("Error fetching roster:", error);
      setSnackbar({
        open: true,
        message: "Failed to load roster",
        severity: "error",
      });
    }
  };

  // ---------------- Handle Refresh ----------------
  const handleRefresh = () => {
    fetchClasses();
    setSnackbar({ open: true, message: "Classes refreshed!", severity: "success" });
  };

  // ---------------- Filtered Classes ----------------
  const filteredClasses = classes.filter((classItem) => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      classItem.class_name?.toLowerCase().includes(query) ||
      classItem.teacher_name?.toLowerCase().includes(query) ||
      classItem.schedule?.toLowerCase().includes(query)
    );
  });

  return (
    <Box
      sx={{
        flexGrow: 1,
        minHeight: "100vh",
        bgcolor: "background.default",
        color: "text.primary",
      }}
    >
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
              Class Management
            </Typography>
            <Typography variant="body2" color="primary.main">
              Manage classes, enrollments, and schedules
            </Typography>
          </Box>
          <Box sx={{ flexGrow: 1 }} />
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => setOpenAddDialog(true)}
            sx={{
              bgcolor: "primary.main",
              "&:hover": { bgcolor: "primary.dark" },
            }}
          >
            Add Class
          </Button>
        </Toolbar>
      </AppBar>

      <Container maxWidth={false} disableGutters>
        <Box sx={{ px: { xs: 2, sm: 3 }, py: 4 }}>
          <Paper sx={{ p: 3 }}>
            <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 2 }}>
              <Typography variant="h6" fontWeight={600}>
                All Classes ({filteredClasses.length})
              </Typography>
              <Box sx={{ display: "flex", gap: 1 }}>
                <Button
                  variant="outlined"
                  startIcon={<RefreshIcon />}
                  onClick={handleRefresh}
                  disabled={loading}
                >
                  Refresh
                </Button>
                <Button
                  variant="outlined"
                  startIcon={<AddIcon />}
                  onClick={() => setOpenAddDialog(true)}
                >
                  Add New Class
                </Button>
              </Box>
            </Box>
            <Box sx={{ mb: 2 }}>
              <TextField
                fullWidth
                placeholder="Search by class name, teacher, or schedule..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                InputProps={{
                  startAdornment: <SearchIcon sx={{ mr: 1, color: "text.secondary" }} />,
                }}
                sx={{ maxWidth: 500 }}
              />
            </Box>
            <Divider sx={{ mb: 2 }} />
            <Box sx={{ height: 600, width: "100%" }}>
              <DataGrid
                rows={filteredClasses}
                columns={columns}
                loading={loading}
                pageSizeOptions={[5, 10, 25]}
                initialState={{
                  pagination: {
                    paginationModel: { pageSize: 10 },
                  },
                }}
                sx={{
                  "& .MuiDataGrid-cell": { color: "text.primary" },
                  "& .MuiDataGrid-columnHeaders": { backgroundColor: "rgba(255,255,255,0.05)", color: "text.primary" },
                  "& .MuiDataGrid-row:hover": { backgroundColor: "rgba(255,255,255,0.02)" },
                }}
              />
            </Box>
          </Paper>
        </Box>
      </Container>

      {/* ---------------- ADD CLASS DIALOG ---------------- */}
      <Dialog open={openAddDialog} onClose={() => setOpenAddDialog(false)} maxWidth="md" fullWidth>
        <DialogTitle>
          <Typography variant="h6" fontWeight={600}>Add New Class</Typography>
        </DialogTitle>
        <DialogContent>
          <Box sx={{ display: "flex", flexDirection: "column", gap: 2, pt: 2 }}>
            <TextField
              label="Class Name"
              required
              fullWidth
              value={newClass.class_name}
              onChange={(e) => setNewClass({ ...newClass, class_name: e.target.value })}
              variant="outlined"
            />
            <FormControl fullWidth required>
              <InputLabel>Teacher</InputLabel>
              <Select
                value={newClass.teacher_id}
                label="Teacher"
                onChange={(e) => setNewClass({ ...newClass, teacher_id: e.target.value })}
              >
                <MenuItem value="">Select a teacher</MenuItem>
                {teachers.map((teacher) => (
                  <MenuItem key={teacher.user_id} value={teacher.user_id}>
                    {teacher.username}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            <TextField
              label="Schedule"
              fullWidth
              value={newClass.schedule}
              onChange={(e) => setNewClass({ ...newClass, schedule: e.target.value })}
              variant="outlined"
              placeholder="e.g., Mon/Wed/Fri 10:00-11:20"
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenAddDialog(false)} color="inherit">Cancel</Button>
          <Button onClick={handleAddClass} variant="contained" disabled={loading}>
            {loading ? "Creating..." : "Create Class"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* ---------------- EDIT CLASS DIALOG ---------------- */}
      <Dialog open={openEditDialog} onClose={() => setOpenEditDialog(false)} maxWidth="md" fullWidth>
        <DialogTitle>
          <Typography variant="h6" fontWeight={600}>Edit Class</Typography>
        </DialogTitle>
        <DialogContent>
          <Box sx={{ display: "flex", flexDirection: "column", gap: 2, pt: 2 }}>
            <TextField
              label="Class Name"
              required
              fullWidth
              value={editClass.class_name}
              onChange={(e) => setEditClass({ ...editClass, class_name: e.target.value })}
              variant="outlined"
            />
            <FormControl fullWidth required>
              <InputLabel>Teacher</InputLabel>
              <Select
                value={editClass.teacher_id}
                label="Teacher"
                onChange={(e) => setEditClass({ ...editClass, teacher_id: e.target.value })}
              >
                {teachers.map((teacher) => (
                  <MenuItem key={teacher.user_id} value={teacher.user_id}>
                    {teacher.username}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            <TextField
              label="Schedule"
              fullWidth
              value={editClass.schedule}
              onChange={(e) => setEditClass({ ...editClass, schedule: e.target.value })}
              variant="outlined"
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenEditDialog(false)} color="inherit">Cancel</Button>
          <Button onClick={handleUpdateClass} variant="contained" disabled={loading}>
            {loading ? "Updating..." : "Update Class"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* ---------------- DELETE CONFIRMATION DIALOG ---------------- */}
      <Dialog open={openDeleteDialog} onClose={() => setOpenDeleteDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>
          <Typography variant="h6" fontWeight={600}>Delete Class</Typography>
        </DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to delete <strong>{selectedClass?.class_name}</strong>?
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            This action cannot be undone.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenDeleteDialog(false)} color="inherit">Cancel</Button>
          <Button onClick={handleDeleteClass} variant="contained" color="error" disabled={loading}>
            {loading ? "Deleting..." : "Delete"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* ---------------- ROSTER DIALOG ---------------- */}
      <Dialog open={openRosterDialog} onClose={() => setOpenRosterDialog(false)} maxWidth="md" fullWidth>
        <DialogTitle>
          <Typography variant="h6" fontWeight={600}>
            Class Roster: {selectedClass?.class_name}
          </Typography>
        </DialogTitle>
        <DialogContent>
          <Box sx={{ pt: 2 }}>
            {roster.length === 0 ? (
              <Typography color="text.secondary">No students enrolled in this class.</Typography>
            ) : (
              <Box>
                {roster.map((student) => (
                  <Box key={student.student_id} sx={{ py: 1, borderBottom: "1px solid rgba(255,255,255,0.1)" }}>
                    <Typography>{student.name}</Typography>
                    <Typography variant="body2" color="text.secondary">
                      RFID: {student.rfid_tag || "N/A"}
                    </Typography>
                  </Box>
                ))}
              </Box>
            )}
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenRosterDialog(false)}>Close</Button>
        </DialogActions>
      </Dialog>

      {/* ---------------- SNACKBAR ---------------- */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
      >
        <Alert
          onClose={() => setSnackbar({ ...snackbar, open: false })}
          severity={snackbar.severity}
          sx={{ width: "100%" }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}
