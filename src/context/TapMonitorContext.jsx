// ============================================================================
// TapMonitorContext.jsx – Shared State for Tap Monitor Data
// ----------------------------------------------------------------------------
// Author: Eknoor Goraya (NOVA Team 9)
// Purpose: Provides shared tap-in data that updates in real-time across pages.
// ----------------------------------------------------------------------------
// Description:
//    • Maintains a rotating list of tap-ins that updates every 5 seconds.
//    • Shared between TapMonitor and Dashboard pages.
//    • Automatically rotates the order to simulate real-time updates.
// ============================================================================

import { createContext, useContext, useState, useEffect, useMemo } from "react";
import { attendanceAPI } from "../services/api";

const TapMonitorContext = createContext();

export function TapMonitorProvider({ children }) {
  const [tapLogs, setTapLogs] = useState([]);

  // Fetch real attendance data from backend every 5 seconds
  useEffect(() => {
    const fetchTapLogs = async () => {
      try {
        const response = await attendanceAPI.getRecent(20);
        const logs = response.data;

        // Format logs for display
        const formattedLogs = logs.map((log) => {
          const timestamp = new Date(log.timestamp);
          const walkIn = timestamp.toLocaleTimeString('en-US', { 
            hour: '2-digit', 
            minute: '2-digit',
            hour12: true 
          });

          // For now, assume walkOut is 80 minutes later (typical class duration)
          const walkOutTime = new Date(timestamp.getTime() + 80 * 60000);
          const walkOut = walkOutTime.toLocaleTimeString('en-US', { 
            hour: '2-digit', 
            minute: '2-digit',
            hour12: true 
          });

          return {
            id: log.log_id,
            name: log.name,
            studentNumber: log.student_id.toString(), // Using student_id as placeholder
            walkIn: walkIn,
            walkOut: walkOut,
            status: log.status === 'Present' ? 'success' : 'error',
            photo: log.photo_path || null,
          };
        });

        setTapLogs(formattedLogs);
      } catch (error) {
        console.error("Error fetching tap logs:", error);
        // Keep existing logs on error
      }
    };

    // Fetch immediately
    fetchTapLogs();

    // Then fetch every 5 seconds
    const interval = setInterval(fetchTapLogs, 5000);

    return () => clearInterval(interval);
  }, []);

  // Get the most recent tap-in (first item in the array)
  const mostRecent = useMemo(() => tapLogs[0] || null, [tapLogs]);

  const value = {
    tapLogs,
    mostRecent,
  };

  return (
    <TapMonitorContext.Provider value={value}>
      {children}
    </TapMonitorContext.Provider>
  );
}

export function useTapMonitor() {
  const context = useContext(TapMonitorContext);
  if (!context) {
    throw new Error("useTapMonitor must be used within TapMonitorProvider");
  }
  return context;
}
