// ============================================================================
// UserManagement.jsx – NOVA User Management Page (Fixed Sorting)
// ----------------------------------------------------------------------------

import { useState, useEffect } from "react";
import {
  Paper,
  Typography,
  Box,
  Button,
  TextField,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Avatar,
  IconButton,
  Chip,
  Alert,
  Snackbar,
  Divider,
  GlobalStyles,
} from "@mui/material";
import { DataGrid } from "@mui/x-data-grid";
import AddIcon from "@mui/icons-material/Add";
import CommentIcon from "@mui/icons-material/Comment";
import PersonAddIcon from "@mui/icons-material/PersonAdd";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import RefreshIcon from "@mui/icons-material/Refresh";
import SearchIcon from "@mui/icons-material/Search";
import novaLogo from "../assets/nova-logo.png";
import { studentAPI, verificationAPI } from "../services/api";

export default function UserManagement() {
  // ---------------- State Management ----------------
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [openAddDialog, setOpenAddDialog] = useState(false);
  const [openEditDialog, setOpenEditDialog] = useState(false);
  const [openDeleteDialog, setOpenDeleteDialog] = useState(false);
  const [openCommentDialog, setOpenCommentDialog] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [snackbar, setSnackbar] = useState({ open: false, message: "", severity: "success" });

  // ---------------- Form State ----------------
  const [newUser, setNewUser] = useState({
    name: "",
    studentNumber: "",
    email: "",
    rfidKey: "",
    faceImage: null,
    notes: "",
  });
  const [editUser, setEditUser] = useState({
    id: null,
    name: "",
    rfidKey: "",
    photo_path: null,
  });

  const [comment, setComment] = useState("");

  // ---------------- Data Grid Columns ----------------
  const columns = [
    { field: "id", headerName: "ID", width: 80 },
    { field: "name", headerName: "Name", flex: 1, minWidth: 150 },
    { field: "studentNumber", headerName: "Student #", flex: 1, minWidth: 120 },
    { field: "email", headerName: "Email", flex: 1, minWidth: 200 },
    { field: "rfidKey", headerName: "RFID Key", flex: 1, minWidth: 150 },
    {
      field: "hasFace",
      headerName: "Face Registered",
      width: 150,
      renderCell: (params) => (
        <Chip
          label={params.value ? "Yes" : "No"}
          color={params.value ? "success" : "default"}
          size="small"
        />
      ),
    },
    {
      field: "actions",
      headerName: "Actions",
      width: 200,
      sortable: false,
      renderCell: (params) => (
        <Box sx={{ display: "flex", gap: 0.5 }}>
          <IconButton
            size="small"
            onClick={() => handleEditUser(params.row)}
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
          <IconButton
            size="small"
            onClick={() => handleOpenCommentDialog(params.row)}
            color="primary"
            title="Add Comment"
          >
            <CommentIcon fontSize="small" />
          </IconButton>
        </Box>
      ),
    },
  ];

  // ---------------- Load REAL Users from Backend ----------------
  useEffect(() => {
    const fetchUsers = async () => {
      setLoading(true);
      try {
        console.log("Fetching students from backend...");
        const response = await studentAPI.getAll();
        console.log("Response received:", response);
        const data = response.data;
        console.log("Data:", data);

        if (!data || data.length === 0) {
          console.warn("No students found in database");
          setUsers([]);
          setSnackbar({
            open: true,
            message: "No students found in database. Run seed_database.py to add test data.",
            severity: "warning",
          });
          return;
        }

        // Map backend fields to frontend table columns
        const formattedUsers = data.map((student) => ({
          id: student.student_id,
          name: student.name,
          studentNumber: student.student_number || "N/A",
          email: "N/A", // Email not stored in students table
          rfidKey: student.rfid_tag,
          hasFace: Boolean(student.photo_path),
          comments: []
        }));

        // === THE FIX IS HERE ===
        // This sorts the list so ID 1 comes first, and ID 7 comes LAST
        formattedUsers.sort((a, b) => a.id - b.id);

        console.log("Formatted users:", formattedUsers);
        setUsers(formattedUsers);
      } catch (error) {
        console.error("Error fetching students:", error);
        console.error("Error details:", {
          message: error.message,
          response: error.response?.data,
          status: error.response?.status,
          url: error.config?.url
        });
        setSnackbar({
          open: true,
          message: `Failed to load users: ${error.message}. Is the backend running on http://localhost:5000?`,
          severity: "error",
        });
      } finally {
        setLoading(false);
      }
    };

    fetchUsers();
  }, []);

  // ---------------- Handle Add User (Sent to Python) ----------------
  const fileToBase64 = (file) =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("Failed to read image file"));
      reader.onload = () => {
        const result = reader.result;
        if (typeof result !== "string") return reject(new Error("Invalid FileReader result"));
        // result is like: "data:image/png;base64,AAAA..."
        const commaIdx = result.indexOf(",");
        if (commaIdx === -1) return reject(new Error("Invalid data URL"));
        resolve(result.slice(commaIdx + 1));
      };
      reader.readAsDataURL(file);
    });

  const handleAddUser = async () => {
    if (!newUser.name || !newUser.name.trim()) {
      setSnackbar({
        open: true,
        message: "Name is required",
        severity: "error",
      });
      return;
    }

    setLoading(true);
    try {
      const response = await studentAPI.create({
        name: newUser.name,
        rfid_tag: newUser.rfidKey || undefined, // Backend will generate if not provided
        // photo_path is just metadata for the UI; the actual embedding is stored by calling /face/enroll.
        photo_path: newUser.faceImage ? (newUser.faceImage.name || "uploaded") : null,
        student_number: newUser.studentNumber || undefined,
        email: newUser.email || undefined,
      });

      const createdStudentId = response?.data?.student_id;
      if (newUser.faceImage && createdStudentId) {
        const imageBase64 = await fileToBase64(newUser.faceImage);
        await verificationAPI.enrollFace({
          student_id: createdStudentId,
          image_base64: imageBase64,
        });
      }

      setSnackbar({
        open: true,
        message: newUser.faceImage
          ? "User added and face enrolled successfully!"
          : "User added successfully!",
        severity: "success",
      });
      setOpenAddDialog(false);
      setNewUser({
        name: "",
        studentNumber: "",
        email: "",
        rfidKey: "",
        faceImage: null,
        notes: "",
      });
      
      // Reload users list
      const usersResponse = await studentAPI.getAll();
      const data = usersResponse.data;
      const formattedUsers = data.map((student) => ({
        id: student.student_id,
        name: student.name,
        studentNumber: student.student_number || "N/A",
        email: student.email || "N/A",
        rfidKey: student.rfid_tag,
        hasFace: Boolean(student.photo_path),
        comments: []
      }));
      formattedUsers.sort((a, b) => a.id - b.id);
      setUsers(formattedUsers);
    } catch (error) {
      console.error("Error adding user:", error);
      const errorMessage =
        error.userMessage ||
        error.response?.data?.error ||
        "Failed to add user (or enroll face)";
      setSnackbar({ open: true, message: errorMessage, severity: "error" });
    } finally {
      setLoading(false);
    }
  };

  // ---------------- Handle Edit User ----------------
  const handleEditUser = (user) => {
    setEditUser({
      id: user.id,
      name: user.name,
      rfidKey: user.rfidKey || "",
      photo_path: user.hasFace ? "existing" : null,
    });
    setOpenEditDialog(true);
  };

  const handleUpdateUser = async () => {
    if (!editUser.name.trim()) {
      setSnackbar({
        open: true,
        message: "Name is required",
        severity: "error",
      });
      return;
    }

    setLoading(true);
    try {
      await studentAPI.update(editUser.id, {
        name: editUser.name,
        rfid_tag: editUser.rfidKey || undefined,
        photo_path: editUser.photo_path,
      });

      setSnackbar({ open: true, message: "User updated successfully!", severity: "success" });
      setOpenEditDialog(false);
      
      // Reload users list
      const response = await studentAPI.getAll();
      const data = response.data;
      const formattedUsers = data.map((student) => ({
        id: student.student_id,
        name: student.name,
        studentNumber: student.student_number || "N/A",
        email: student.email || "N/A",
        rfidKey: student.rfid_tag,
        hasFace: Boolean(student.photo_path),
        comments: []
      }));
      formattedUsers.sort((a, b) => a.id - b.id);
      setUsers(formattedUsers);
    } catch (error) {
      console.error("Error updating user:", error);
      const errorMessage = error.response?.data?.error || "Failed to update user";
      setSnackbar({ open: true, message: errorMessage, severity: "error" });
    } finally {
      setLoading(false);
    }
  };

  // ---------------- Handle Delete User ----------------
  const handleOpenDeleteDialog = (user) => {
    setSelectedUser(user);
    setOpenDeleteDialog(true);
  };

  const handleDeleteUser = async () => {
    if (!selectedUser) return;

    setLoading(true);
    try {
      await studentAPI.delete(selectedUser.id);
      setSnackbar({ open: true, message: "User deleted successfully!", severity: "success" });
      setOpenDeleteDialog(false);
      
      // Reload users list
      const response = await studentAPI.getAll();
      const data = response.data;
      const formattedUsers = data.map((student) => ({
        id: student.student_id,
        name: student.name,
        studentNumber: student.student_number || "N/A",
        email: student.email || "N/A",
        rfidKey: student.rfid_tag,
        hasFace: Boolean(student.photo_path),
        comments: []
      }));
      formattedUsers.sort((a, b) => a.id - b.id);
      setUsers(formattedUsers);
    } catch (error) {
      console.error("Error deleting user:", error);
      const errorMessage = error.response?.data?.error || "Failed to delete user";
      setSnackbar({ open: true, message: errorMessage, severity: "error" });
    } finally {
      setLoading(false);
    }
  };

  // ---------------- Handle Refresh ----------------
  const handleRefresh = async () => {
    setLoading(true);
    try {
      const response = await studentAPI.getAll();
      const data = response.data;
      const formattedUsers = data.map((student) => ({
        id: student.student_id,
        name: student.name,
        studentNumber: student.student_number || "N/A",
        email: student.email || "N/A",
        rfidKey: student.rfid_tag,
        hasFace: Boolean(student.photo_path),
        comments: []
      }));
      formattedUsers.sort((a, b) => a.id - b.id);
      setUsers(formattedUsers);
      setSnackbar({ open: true, message: "Users refreshed successfully!", severity: "success" });
    } catch (error) {
      console.error("Error refreshing users:", error);
      setSnackbar({
        open: true,
        message: "Failed to refresh users",
        severity: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  // ---------------- Filtered Users ----------------
  const filteredUsers = users.filter((user) => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      user.name.toLowerCase().includes(query) ||
      user.studentNumber.toLowerCase().includes(query) ||
      user.email.toLowerCase().includes(query) ||
      user.rfidKey?.toLowerCase().includes(query)
    );
  });

  // ---------------- Handle Add Comment (Local Only) ----------------
  const handleAddComment = async () => {
    if (!comment.trim()) {
      setSnackbar({
        open: true,
        message: "Comment cannot be empty",
        severity: "error",
      });
      return;
    }

    setLoading(true);
    setTimeout(() => {
        setUsers((prev) =>
          prev.map((u) =>
            u.id === selectedUser.id
              ? { ...u, comments: [...(u.comments || []), comment.trim()] }
              : u
          )
        );
        setSnackbar({ open: true, message: "Comment added locally!", severity: "success" });
        setOpenCommentDialog(false);
        setComment("");
        setSelectedUser(null);
        setLoading(false);
    }, 200);
  };

  const handleOpenCommentDialog = (user) => {
    setSelectedUser(user);
    setComment("");
    setOpenCommentDialog(true);
  };

  const handleFileChange = (event) => {
    const file = event.target.files[0];
    if (file) {
      setNewUser({ ...newUser, faceImage: file });
    }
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
        width: "100%",
        margin: 0,
        padding: 0,
      }}
    >
      <GlobalStyles
        styles={{
          ".MuiContainer-root": {
            paddingLeft: "0 !important",
            paddingRight: "0 !important",
            marginLeft: "0 !important",
            marginRight: "0 !important",
            maxWidth: "100% !important",
            width: "100% !important",
          },
        }}
      />
      <Box sx={{ px: { xs: 2, sm: 2.5 }, py: 6, width: "100%", ml: 0 }}>
        {/* Header Section */}
        <Box sx={{ display: "flex", flexDirection: "column", alignItems: "center", mb: 4 }}>
          <Box sx={{ maxWidth: "1400px", width: "100%", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
              <Avatar src={novaLogo} sx={{ width: 56, height: 56 }} />
              <Box>
                <Typography variant="h4" fontWeight={600}>
                  User Management
                </Typography>
                <Typography variant="body1" color="text.secondary">
                  Manage users, RFID keys, faces, and comments
                </Typography>
              </Box>
            </Box>
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => setOpenAddDialog(true)}
              sx={{
                bgcolor: "primary.main",
                "&:hover": { bgcolor: "primary.dark" },
              }}
            >
              Add User
            </Button>
          </Box>
        </Box>
        <Box sx={{ display: "flex", flexDirection: "column", alignItems: "center", mb: 8 }}>
          <Box sx={{ maxWidth: "1400px", width: "100%" }}>
            <Paper sx={{ p: 4, bgcolor: "background.paper", borderRadius: 3 }}>
            <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 2 }}>
              <Typography variant="h6" fontWeight={600}>
                All Users ({filteredUsers.length})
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
                  startIcon={<PersonAddIcon />}
                  onClick={() => setOpenAddDialog(true)}
                >
                  Add New User
                </Button>
              </Box>
            </Box>
            <Box sx={{ mb: 2 }}>
              <TextField
                fullWidth
                placeholder="Search by name, student number, email, or RFID key..."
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
                rows={filteredUsers}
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
        </Box>
      </Box>

      {/* ---------------- ADD USER DIALOG ---------------- */}
      <Dialog open={openAddDialog} onClose={() => setOpenAddDialog(false)} maxWidth="md" fullWidth>
        <DialogTitle>
          <Typography variant="h6" fontWeight={600}>Add New User</Typography>
        </DialogTitle>
        <DialogContent>
          <Box sx={{ display: "flex", flexDirection: "column", gap: 2, pt: 2 }}>
            <TextField label="Name" required fullWidth value={newUser.name} onChange={(e) => setNewUser({ ...newUser, name: e.target.value })} variant="outlined" />
            <TextField label="Student Number" required fullWidth value={newUser.studentNumber} onChange={(e) => setNewUser({ ...newUser, studentNumber: e.target.value })} variant="outlined" />
            <TextField label="Email" type="email" fullWidth value={newUser.email} onChange={(e) => setNewUser({ ...newUser, email: e.target.value })} variant="outlined" />
            <TextField label="RFID Key" fullWidth value={newUser.rfidKey} onChange={(e) => setNewUser({ ...newUser, rfidKey: e.target.value })} variant="outlined" placeholder="e.g., RFID-001" />
            <Box>
              <Typography variant="body2" sx={{ mb: 1 }}>Face Image (Optional)</Typography>
              <Button variant="outlined" component="label" fullWidth>
                {newUser.faceImage ? newUser.faceImage.name : "Upload Face Image"}
                <input type="file" hidden accept="image/*" onChange={handleFileChange} />
              </Button>
            </Box>
            <TextField label="Notes" fullWidth multiline rows={3} value={newUser.notes} onChange={(e) => setNewUser({ ...newUser, notes: e.target.value })} variant="outlined" placeholder="Additional information..." />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenAddDialog(false)} color="inherit">Cancel</Button>
          <Button onClick={handleAddUser} variant="contained" disabled={loading}>{loading ? "Adding..." : "Add User"}</Button>
        </DialogActions>
      </Dialog>

      {/* ---------------- EDIT USER DIALOG ---------------- */}
      <Dialog open={openEditDialog} onClose={() => setOpenEditDialog(false)} maxWidth="md" fullWidth>
        <DialogTitle>
          <Typography variant="h6" fontWeight={600}>Edit User</Typography>
        </DialogTitle>
        <DialogContent>
          <Box sx={{ display: "flex", flexDirection: "column", gap: 2, pt: 2 }}>
            <TextField
              label="Name"
              required
              fullWidth
              value={editUser.name}
              onChange={(e) => setEditUser({ ...editUser, name: e.target.value })}
              variant="outlined"
            />
            <TextField
              label="RFID Key"
              fullWidth
              value={editUser.rfidKey}
              onChange={(e) => setEditUser({ ...editUser, rfidKey: e.target.value })}
              variant="outlined"
              placeholder="e.g., RFID-001"
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenEditDialog(false)} color="inherit">Cancel</Button>
          <Button onClick={handleUpdateUser} variant="contained" disabled={loading}>
            {loading ? "Updating..." : "Update User"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* ---------------- DELETE CONFIRMATION DIALOG ---------------- */}
      <Dialog open={openDeleteDialog} onClose={() => setOpenDeleteDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>
          <Typography variant="h6" fontWeight={600}>Delete User</Typography>
        </DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to delete <strong>{selectedUser?.name}</strong>?
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            This action cannot be undone.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenDeleteDialog(false)} color="inherit">Cancel</Button>
          <Button onClick={handleDeleteUser} variant="contained" color="error" disabled={loading}>
            {loading ? "Deleting..." : "Delete"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* ---------------- ADD COMMENT DIALOG ---------------- */}
      <Dialog open={openCommentDialog} onClose={() => setOpenCommentDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle><Typography variant="h6" fontWeight={600}>Add Comment</Typography></DialogTitle>
        <DialogContent>
          <Box sx={{ pt: 2 }}>
            <TextField label="Comment" fullWidth multiline rows={4} value={comment} onChange={(e) => setComment(e.target.value)} variant="outlined" placeholder="Enter your comment..." />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenCommentDialog(false)} color="inherit">Cancel</Button>
          <Button onClick={handleAddComment} variant="contained" disabled={loading}>{loading ? "Adding..." : "Add Comment"}</Button>
        </DialogActions>
      </Dialog>

      {/* ---------------- SNACKBAR ---------------- */}
      <Snackbar open={snackbar.open} autoHideDuration={6000} onClose={() => setSnackbar({ ...snackbar, open: false })} anchorOrigin={{ vertical: "bottom", horizontal: "right" }}>
        <Alert onClose={() => setSnackbar({ ...snackbar, open: false })} severity={snackbar.severity} sx={{ width: "100%" }}>{snackbar.message}</Alert>
      </Snackbar>

      {/* ---------------- FOOTER ---------------- */}
      <Box component="footer" sx={{ textAlign: "center", py: 2, bgcolor: "#0C1424", color: "text.secondary", borderTop: "1px solid rgba(255,255,255,0.08)", fontSize: "0.9rem", mt: 4 }}>
        © 2025 NOVA – Smart Attendance and Monitoring System (Group 9)
      </Box>
    </Box>
  );
}