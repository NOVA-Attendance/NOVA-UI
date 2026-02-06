// --------------------------------------------------------------
// CommentTagger.jsx – Allows tagging a photo with comments
// --------------------------------------------------------------
// Lets instructors or admins write a note for the most recent
// scanned picture (e.g. "Absent today but entered late").
// Sends the data to the backend using a POST request.
// --------------------------------------------------------------

import { useState } from "react";
import { api } from "../services/api";

export default function CommentTagger({ photoId }) {
  // Local state variable to hold current comment text
  const [comment, setComment] = useState("");

  // Function to send comment to backend API
  const save = async () => {
    // Ignore empty strings
    if (!comment.trim()) return;

    try {
      // TODO: Create /comments endpoint in backend
      // For now, this will fail gracefully
      await api.post("/comments", { photoId, comment });
      
      // Clear the textbox and show quick confirmation
      setComment("");
      alert("Saved");
    } catch (error) {
      console.error("Error saving comment:", error);
      alert("Failed to save comment. The comments endpoint is not yet implemented in the backend.");
    }
  };

  return (
    <div style={{ padding: 16 }}>
      <h3>Tag a Picture</h3>

      {/* Text area for user input */}
      <textarea
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        placeholder="Enter comment…"
        rows={3}
        style={{ width: "100%" }}
      />

      {/* Submit button triggers the save() call */}
      <button onClick={save} style={{ marginTop: 8 }}>
        Submit
      </button>
    </div>
  );
}
