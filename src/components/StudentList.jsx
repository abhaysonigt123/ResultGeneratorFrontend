import React, { useState, useEffect, useCallback } from "react";
import { Pencil, Trash2, Link2, Plus, X } from "lucide-react";
import EditStudent from "./EditStudent";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import { toast } from "react-hot-toast";

export default function StudentList({ classNameName }) {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditComponent, setShowEditComponent] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState(null);
  
  // Extract clean class name for API (e.g., "Class 3" -> "3")
  const apiClassName = classNameName.replace("Class", "").trim();
  
  const [newStudent, setNewStudent] = useState({
    name: "",
    roll: "",
    admission: "",
    section: "",
    dob: "",
    motherName: "",
    fatherName: ""
  });
  
  const [currentPage, setCurrentPage] = useState(1);
  const { user, isAdmin } = useAuth();
  const itemsPerPage = 10;

  // Fetch next admission number
  const fetchNextAdmission = useCallback(async () => {
    try {
      const response = await api.get('/students/next-admission', {
        params: { class: apiClassName }
      });
      if (response.data.success) {
        setNewStudent(prev => ({ ...prev, admission: response.data.data }));
      }
    } catch (error) {
      console.error("Error fetching next admission:", error);
    }
  }, [apiClassName]);

  // Fetch students from API
  const fetchStudents = useCallback(async () => {
    try {
      setLoading(true);
      const response = await api.get(`/students`, {
        params: {
          class: apiClassName
        }
      });
      setStudents(response.data.data);
    } catch (error) {
      console.error("Error fetching students:", error);
      toast.error("Failed to load students");
    } finally {
      setLoading(false);
    }
  }, [apiClassName]);

  useEffect(() => {
    fetchStudents();
    setCurrentPage(1); // Reset to first page when class changes
  }, [fetchStudents]);

  const totalPages = Math.ceil(students.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const currentStudents = students.slice(startIndex, startIndex + itemsPerPage);

  const handleAddStudent = async () => {
    if (!newStudent.name || !newStudent.roll || !newStudent.admission || !newStudent.section) {
      toast.error("Please fill all required fields!");
      return;
    }

    try {
      await api.post('/students', {
        ...newStudent,
        class: apiClassName,
        session: "2024-25" // Default session
      });
      
      toast.success("Student added successfully");
      setShowAddModal(false);
      setNewStudent({ 
        name: "", roll: "", admission: "", section: "", 
        dob: "", motherName: "", fatherName: "" 
      });
      fetchStudents(); // Refresh list
    } catch (error) {
      console.error("Error adding student:", error);
      toast.error(error.response?.data?.message || "Failed to add student");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this student?")) return;
    
    try {
      await api.delete(`/students/${id}`);
      toast.success("Student deleted successfully");
      fetchStudents();
    } catch (error) {
      console.error("Error deleting student:", error);
      toast.error("Failed to delete student");
    }
  };

  const handleEdit = (student) => {
    setSelectedStudent(student);
    setShowEditComponent(true);
  };

  if (showEditComponent && selectedStudent) {
    return (
      <EditStudent
        student={selectedStudent}
        classNameName={classNameName}
        onBack={() => {
          setShowEditComponent(false);
          setSelectedStudent(null);
        }}
        onSave={(updatedStudent) => {
          // EditStudent now handles its own API calls, just refresh here
          fetchStudents();
          setShowEditComponent(false);
          setSelectedStudent(null);
        }}
      />
    );
  }

  return (
    <div className="bg-green-700 min-h-screen p-2">
      <div className="bg-green-600 text-white text-lg font-semibold px-4 py-2 rounded-t">
        Manage {classNameName} Students
      </div>

      <div className="bg-green-100 p-3 rounded-b">
        <div className="flex justify-between items-center bg-green-50 p-3 rounded-t">
          <h2 className="font-semibold text-gray-700">{classNameName} List 🔄</h2>
          <button
            onClick={() => {
              setShowAddModal(true);
              fetchNextAdmission();
            }}
            className="flex items-center gap-1 bg-blue-500 hover:bg-blue-600 text-white px-3 py-1 rounded text-sm"
          >
            <Plus size={16} /> Add New
          </button>
        </div>

        <div className="overflow-x-auto mt-3 bg-white shadow rounded min-h-[300px]">
          {loading ? (
            <div className="flex justify-center items-center h-40">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-700"></div>
            </div>
          ) : (
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="bg-gray-200 text-gray-700 text-left">
                  <th className="p-2 border">Sr No</th>
                  <th className="p-2 border">Student Name</th>
                  <th className="p-2 border">Roll No</th>
                  <th className="p-2 border">Admission No</th>
                  <th className="p-2 border">Class(section)</th>
                  <th className="p-2 border">Add Date</th>
                  <th className="p-2 border">Action</th>
                </tr>
              </thead>
              <tbody>
                {currentStudents.map((student, index) => (
                  <tr key={student._id || index} className="border-b hover:bg-gray-50 transition-colors">
                    <td className="p-2 border">{startIndex + index + 1}</td>
                    <td className="p-2 border">{student.name}</td>
                    <td className="p-2 border">{student.roll}</td>
                    <td className="p-2 border">{student.admission}</td>
                    <td className="p-2 border">
                      {student.class}({student.section})
                    </td>
                    <td className="p-2 border">
                      {new Date(student.createdAt || student.addedDate).toLocaleDateString()}
                    </td>
                    <td className="p-2 border flex items-center gap-2">
                      <Link2 className="w-4 h-4 text-blue-500 cursor-pointer" />
                      <Pencil
                        onClick={() => handleEdit(student)}
                        className="w-4 h-4 text-green-600 cursor-pointer"
                      />
                      {isAdmin && (
                        <Trash2
                          onClick={() => handleDelete(student._id)}
                          className="w-4 h-4 text-red-500 cursor-pointer"
                        />
                      )}
                    </td>
                  </tr>
                ))}
                {currentStudents.length === 0 && (
                  <tr>
                    <td colSpan="7" className="text-center py-4 text-gray-500">
                      No students found for {classNameName}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>

        {/* Pagination */}
        {!loading && students.length > 0 && (
          <div className="flex justify-between items-center mt-3 text-sm text-gray-600">
            <p>
              showing {startIndex + 1} to{" "}
              {Math.min(startIndex + itemsPerPage, students.length)} of{" "}
              {students.length} entries
            </p>
            <div className="flex items-center gap-1">
              <button
                className="px-2 py-1 border rounded disabled:opacity-50"
                onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
                disabled={currentPage === 1}
              >
                Previous
              </button>
              {[...Array(totalPages)].map((_, i) => (
                <button
                  key={i}
                  onClick={() => setCurrentPage(i + 1)}
                  className={`px-2 py-1 border rounded ${currentPage === i + 1 ? "bg-blue-500 text-white" : "bg-white"
                    }`}
                >
                  {i + 1}
                </button>
              ))}
              <button
                className="px-2 py-1 border rounded disabled:opacity-50"
                onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
                disabled={currentPage === totalPages}
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Add Student Modal */}
      {showAddModal && (
        <div className="fixed inset-0 flex items-center justify-center bg-black/50 backdrop-blur-sm z-50">
          <div className="bg-white p-6 rounded-lg shadow-2xl w-96 relative animate-in fade-in zoom-in duration-200">
            <button
              onClick={() => setShowAddModal(false)}
              className="absolute top-2 right-2 text-gray-500 hover:text-red-500"
            >
              <X />
            </button>
            <h3 className="text-lg font-semibold mb-4">Add New Student</h3>
            <div className="space-y-3">
              <input
                type="text"
                placeholder="Student Name *"
                value={newStudent.name}
                onChange={(e) => setNewStudent({ ...newStudent, name: e.target.value })}
                className="w-full border p-2 rounded"
              />
              <input
                type="text"
                placeholder="Roll No *"
                value={newStudent.roll}
                onChange={(e) => setNewStudent({ ...newStudent, roll: e.target.value })}
                className="w-full border p-2 rounded"
              />
              <input
                type="text"
                placeholder="Admission No *"
                value={newStudent.admission}
                readOnly
                className="w-full border p-2 rounded bg-gray-100 cursor-not-allowed"
              />
              <input
                type="text"
                placeholder="Section (e.g. A) *"
                value={newStudent.section}
                onChange={(e) => setNewStudent({ ...newStudent, section: e.target.value })}
                className="w-full border p-2 rounded"
              />
              <div className="flex gap-2">
                 <input
                  type="date"
                  placeholder="DOB"
                  value={newStudent.dob}
                  onChange={(e) => setNewStudent({ ...newStudent, dob: e.target.value })}
                  className="w-full border p-2 rounded"
                />
              </div>
               <input
                type="text"
                placeholder="Father's Name"
                value={newStudent.fatherName}
                onChange={(e) => setNewStudent({ ...newStudent, fatherName: e.target.value })}
                className="w-full border p-2 rounded"
              />
               <input
                type="text"
                placeholder="Mother's Name"
                value={newStudent.motherName}
                onChange={(e) => setNewStudent({ ...newStudent, motherName: e.target.value })}
                className="w-full border p-2 rounded"
              />
            </div>
            <button
              type="button"
              onClick={handleAddStudent}
              className="mt-4 w-full bg-green-600 hover:bg-green-700 text-white py-2 rounded"
            >
              Submit
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
