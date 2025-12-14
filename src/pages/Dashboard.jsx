import { useState, useEffect } from "react";
import Sidebar from "../components/Sidebar";
import StudentList from "../components/StudentList";
import ManageSubjects from "../components/ManageSubjects";
import Navbar from "../components/Navbar";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";

export default function Dashboard() {
  const [selectedClass, setSelectedClass] = useState(null);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  // Protect route (double check in case wrapper failed)
  useEffect(() => {
    if (!user) {
      navigate('/login');
    }
  }, [user, navigate]);

  if (!user) return null;

  return (
    <div className="flex flex-col h-screen">
      {/* Full-width Navbar at top */}
      <Navbar user={user} onLogout={logout} />

      {/* Sidebar and Content below */}
      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar */}
        <Sidebar onSelectClass={setSelectedClass} />

        {/* Main Content Area */}
        <div className="flex-1 bg-gray-100 overflow-y-auto " display="flex" justifyContent="center">
          {selectedClass === "ManageSubjects" ? (
             <ManageSubjects />
          ) : selectedClass ? (
            <StudentList classNameName={selectedClass} />
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-gray-500">
              <div className="bg-white p-8 rounded-2xl shadow-sm text-center">
                <h2 className="text-xl font-semibold text-gray-700 mb-2">Welcome, {user.name}!</h2>
                <p>Select a class from the sidebar to manage students and results.</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
