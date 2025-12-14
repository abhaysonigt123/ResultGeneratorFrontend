import React, { useState, useEffect } from "react";
import api from "../services/api";
import { toast } from "react-hot-toast";
import { Plus, X, Save, BookOpen } from "lucide-react";

export default function ManageSubjects() {
  const [configs, setConfigs] = useState([]);
  const [selectedClass, setSelectedClass] = useState("");
  const [subjects, setSubjects] = useState([]);
  const [newSubject, setNewSubject] = useState("");
  const [loading, setLoading] = useState(false);

  // Pre-defined Classes List (Matches Sidebar)
  const classOptions = [
    "1", "2", "3", "4", "5", "6", "7", "8",
    "KG 1", "KG 2", "NURSERY"
  ];

  // Fetch all configs on mount
  useEffect(() => {
    fetchConfigs();
  }, []);

  const fetchConfigs = async () => {
    try {
      const response = await api.get("/subjects");
      setConfigs(response.data.data);
    } catch (error) {
      console.error("Error fetching configs:", error);
    }
  };

  // Fetch subjects when class is selected
  useEffect(() => {
    if (selectedClass) {
      const config = configs.find(c => c.className === selectedClass);
      if (config) {
        setSubjects(config.subjects);
      } else {
        // Default subjects if not configured yet
        setSubjects(["English", "Hindi", "Mathematics", "Environmental Studies"]);
      }
    } else {
      setSubjects([]);
    }
  }, [selectedClass, configs]);

  const handleAddSubject = () => {
    if (!newSubject.trim()) return;
    
    // Split by comma to allow multiple
    const newSubjects = newSubject.split(',').map(s => s.trim()).filter(s => s);
    
    // Filter out duplicates
    const uniqueNew = newSubjects.filter(s => !subjects.includes(s));
    
    if (uniqueNew.length === 0) {
       toast.error("Subject(s) already exist or invalid!");
       return;
    }

    setSubjects([...subjects, ...uniqueNew]);
    setNewSubject("");
    toast.success(`Added ${uniqueNew.length} subject(s)`);
  };

  const handleRemoveSubject = (sub) => {
    setSubjects(subjects.filter(s => s !== sub));
  };

  const handleSave = async () => {
    if (!selectedClass) return;
    try {
      setLoading(true);
      await api.post("/subjects", {
        className: selectedClass,
        subjects
      });
      toast.success(`Subjects saved for ${selectedClass}`);
      fetchConfigs(); // Refresh
    } catch (error) {
      console.error("Error saving subjects:", error);
      toast.error("Failed to save subjects");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      <div className="max-w-4xl mx-auto bg-white rounded-lg shadow-md p-6">
        <h2 className="text-2xl font-bold text-gray-800 mb-6 flex items-center gap-2">
          <BookOpen className="text-blue-600" />
          Manage Class Subjects
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Class Selection */}
          <div className="col-span-1 border-r pr-6">
            <h3 className="font-semibold text-gray-700 mb-3">Select Class</h3>
            <div className="space-y-1 max-h-[60vh] overflow-y-auto">
              {classOptions.map(cls => (
                <button
                  key={cls}
                  onClick={() => setSelectedClass(cls)}
                  className={`w-full text-left px-4 py-3 rounded-lg transition-colors ${
                    selectedClass === cls 
                      ? "bg-blue-100 text-blue-700 font-semibold shadow-sm" 
                      : "hover:bg-gray-100 text-gray-600"
                  }`}
                >
                  Class {cls}
                </button>
              ))}
            </div>
          </div>

          {/* Subject Management */}
          <div className="col-span-2">
            {!selectedClass ? (
              <div className="flex flex-col items-center justify-center h-64 text-gray-400">
                <BookOpen size={48} className="mb-2 opacity-50" />
                <p>Select a class to manage subjects</p>
              </div>
            ) : (
              <div className="animate-in fade-in duration-300">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="font-semibold text-lg text-gray-800">
                    Subjects for Class {selectedClass}
                  </h3>
                  <button
                    onClick={handleSave}
                    disabled={loading}
                    className="flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg shadow disabled:opacity-50"
                  >
                    <Save size={18} />
                    {loading ? "Saving..." : "Save Changes"}
                  </button>
                </div>

                {/* Add Subject Input */}
                <div className="flex gap-2 mb-6">
                  <input
                    type="text"
                    placeholder="Enter subjects (comma separated)..."
                    className="flex-1 border p-2 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                    value={newSubject}
                    onChange={(e) => setNewSubject(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleAddSubject()}
                  />
                  <button
                    onClick={handleAddSubject}
                    className="bg-blue-500 hover:bg-blue-600 text-white p-2 rounded-lg"
                  >
                    <Plus size={24} />
                  </button>
                </div>

                {/* Subject List */}
                <div className="flex flex-wrap gap-3">
                  {subjects.length === 0 ? (
                    <p className="text-gray-500 italic">No subjects configured. Add one above.</p>
                  ) : (
                    subjects.map((sub, idx) => (
                      <div 
                        key={idx}
                        className="flex items-center gap-2 bg-blue-50 text-blue-800 px-3 py-1.5 rounded-full border border-blue-100"
                      >
                        <span className="font-medium">{sub}</span>
                        <button 
                          onClick={() => handleRemoveSubject(sub)}
                          className="text-blue-400 hover:text-red-500 transition-colors"
                        >
                          <X size={16} />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
