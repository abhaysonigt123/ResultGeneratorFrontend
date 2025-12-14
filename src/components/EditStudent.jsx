import React, { useState, useEffect, useMemo } from "react";
import api from "../services/api";
import { toast } from "react-hot-toast";
import { Save, Printer, ArrowLeft, FileText, Edit2, X } from "lucide-react";

export default function EditStudent({ student, onBack, onSave, classNameName }) {
  const [loading, setLoading] = useState(false);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [isEditing, setIsEditing] = useState(false); // Toggle for editing details
  
  // basic student info - Read only for now as we edit student in list view
  const [info, setInfo] = useState({
    id: student._id || student.id,
    name: student.name || "",
    admission: student.admission || "",
    roll: student.roll || "",
    session: student.session || "2024-25",
    className: student.class || classNameName?.replace("Class", "").trim() || "",
    section: student.section || "",
    dob: student.dob || "",
    motherName: student.motherName || "",
    fatherName: student.fatherName || "",
  });

  // Dynamic Subjects State
  const [subjects, setSubjects] = useState([]);
  
  // Fetch Subjects for Class
  useEffect(() => {
    const fetchSubjects = async () => {
      try {
        // Robust class name extraction
        // 1. Try classNameName prop (e.g., "Class 1")
        // 2. Try student.class (e.g., "1" or "Class 1")
        // 3. Remove "Class" prefix and whitespace
        let rawClass = classNameName || student.class || "";
        let cls = rawClass.toString().replace(/class/gi, "").trim();

        // If cls is empty, don't fetch
        if (!cls) return;

        console.log(`Fetching subjects for class: ${cls}`); // Debug log

        const response = await api.get(`/subjects/${cls}`);
        if (response.data.data && response.data.data.length > 0) {
          setSubjects(response.data.data);
        } else {
           // Fallback if no config found
           setSubjects(["English", "Hindi", "Mathematics", "Environmental Studies"]);
        }
      } catch (error) {
        console.error("Error fetching subjects:", error);
         // Fallback on error
        setSubjects(["English", "Hindi", "Mathematics", "Environmental Studies"]);
      }
    };
    
    // Only fetch if we have a valid class identifier
    if (classNameName || student.class) {
      fetchSubjects();
    }
  }, [classNameName, student.class]);
  
  const initialTerm = () =>
    subjects.map((sub) => ({
      subject: sub,
      periodic: "",
      notebook: "",
      enrichment: "",
      halfYearly: "",
      c1Written: "", c1Oral: "", c2Written: "", c2Oral: ""
    }));

  const [term1, setTerm1] = useState([]);
  const [term2, setTerm2] = useState([]);

  // Sync terms with subjects when subjects load
  useEffect(() => {
    if (subjects.length > 0) {
      setTerm1(prev => {
        // If we already have data, try to preserve it or map it
        if (prev.length > 0) return prev; 
        return initialTerm();
      });
      setTerm2(prev => {
        if (prev.length > 0) return prev;
        return initialTerm();
      });
    }
  }, [subjects]);

  const [coScholastic, setCoScholastic] = useState({
    workEdu: "B", 
    artEdu: "B", 
    health: "B", 
    discipline: "B", 
    classRemark: "VERY GOOD", 
    attendance: "0/0", 
    result: "PASS"
  });

  // Determine if Primary Class
  const isPrimary = useMemo(() => {
    const cls = (student.class || classNameName || "").toString().toUpperCase();
    return ['1', '2', 'I', 'II', '1ST', '2ND', 'KG', 'LKG', 'UKG', 'NURSERY'].some(c => 
      cls === c || cls.includes('KG')
    );
  }, [student.class, classNameName]);

  const [activeTab, setActiveTab] = useState("details");
  const [resultData, setResultData] = useState(null);

  // Fetch Marks on Mount
  useEffect(() => {
    const fetchResult = async () => {
      try {
        setLoading(true);
        const { data } = await api.get(`/results/${info.id}`);
        if (data.success && data.data) {
          const resultData = data.data;
          
          // Helper to map saved marks to current subjects config
          const mapMarks = (savedTermData) => {
             const dataMap = {};
             if (savedTermData) {
                savedTermData.forEach(item => {
                  if(item.subject) dataMap[item.subject] = item;
                });
             }

             return subjects.map(sub => {
               const saved = dataMap[sub] || {};
               return {
                 subject: sub,
                 periodic: saved.periodic || "",
                 notebook: saved.notebook || "",
                 enrichment: saved.enrichment || "",
                 halfYearly: saved.halfYearly || "",
                 c1Written: saved.c1Written || "",
                 c1Oral: saved.c1Oral || "",
                 c2Written: saved.c2Written || "",
                 c2Oral: saved.c2Oral || ""
               };
             });
          };

          setTerm1(mapMarks(resultData.term1));
          setTerm2(mapMarks(resultData.term2));
          
          if (resultData.coScholastic) setCoScholastic(resultData.coScholastic);
          setResultData(resultData);
        }
      } catch (error) {
        console.error("Failed to fetch result:", error);
         // If fetch fails but we have subjects, ensure rows exist
         if (subjects.length > 0 && term1.length === 0) {
            setTerm1(initialTerm());
            setTerm2(initialTerm());
         }
      } finally {
        setLoading(false);
      }
    };

    if (info.id && subjects.length > 0) {
      fetchResult();
    }
  }, [info.id, subjects]);

  // Check if both terms are fully fed
  const isResultReady = useMemo(() => {
    if (!resultData) return false;
    const hasTerm1 = resultData.term1 && resultData.term1.length > 0;
    const hasTerm2 = resultData.term2 && resultData.term2.length > 0;
    return hasTerm1 && hasTerm2;
  }, [resultData]);

  const handleUpdateStudent = async () => {
    try {
      setLoading(true);
      await api.put(`/students/${info.id}`, {
         name: info.name,
         admission: info.admission,
         roll: info.roll,
         session: info.session,
         class: info.className,
         section: info.section,
         dob: info.dob,
         motherName: info.motherName,
         fatherName: info.fatherName
      });
      toast.success("Student details updated successfully!");
    } catch (error) {
       console.error("Update failed:", error);
       toast.error("Failed to update student details");
    } finally {
      setLoading(false);
    }
  };

  // helpers to change term rows
  function updateTerm(setter, list, index, field, value) {
    const copy = list.map((r) => ({ ...r }));
    copy[index][field] = value;
    setter(copy);
  }

  // Calculate totals for UI display (Real calculation happens on backend)
  function computeTermTotals(termList) {
    const perSubject = termList.map((r) => {
      const p = Number(r.periodic) || 0;
      const n = Number(r.notebook) || 0;
      const e = Number(r.enrichment) || 0;
      const h = Number(r.halfYearly) || 0;
      const total = p + n + e + h;
      return { subject: r.subject, total };
    });
    return perSubject;
  }

  const handleSaveMarks = async () => {
    try {
      setLoading(true);
      
      // Save Term 1
      await api.post(`/results/${info.id}/marks`, {
        term: 'term1',
        marks: term1.map(t => ({
          subject: t.subject,
          periodic: isPrimary ? 0 : (Number(t.periodic) || 0),
          notebook: isPrimary ? 0 : (Number(t.notebook) || 0),
          enrichment: isPrimary ? 0 : (Number(t.enrichment) || 0),
          halfYearly: isPrimary ? 0 : (Number(t.halfYearly) || 0),
          c1Written: isPrimary ? (Number(t.c1Written) || 0) : 0,
          c1Oral: isPrimary ? (Number(t.c1Oral) || 0) : 0,
          c2Written: isPrimary ? (Number(t.c2Written) || 0) : 0,
          c2Oral: isPrimary ? (Number(t.c2Oral) || 0) : 0
        }))
      });

      // Save Term 2
      await api.post(`/results/${info.id}/marks`, {
        term: 'term2',
        marks: term2.map(t => ({
          subject: t.subject,
          periodic: isPrimary ? 0 : (Number(t.periodic) || 0),
          notebook: isPrimary ? 0 : (Number(t.notebook) || 0),
          enrichment: isPrimary ? 0 : (Number(t.enrichment) || 0),
          halfYearly: isPrimary ? 0 : (Number(t.halfYearly) || 0),
          c1Written: isPrimary ? (Number(t.c1Written) || 0) : 0,
          c1Oral: isPrimary ? (Number(t.c1Oral) || 0) : 0,
          c2Written: isPrimary ? (Number(t.c2Written) || 0) : 0,
          c2Oral: isPrimary ? (Number(t.c2Oral) || 0) : 0
        }))
      });

      // Save Co-Scholastic
      await api.put(`/results/${info.id}/co-scholastic`, coScholastic);
      
      toast.success("All marks saved successfully!");
      // if (onSave) onSave(); // Removed to prevent redirecting back to list
      
      // Refresh result data to get calculations
      const response = await api.get(`/results/${info.id}`);
      setResultData(response.data.data);

    } catch (error) {
      console.error("Error saving marks:", error);
      toast.error(error.response?.data?.message || "Failed to save marks");
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadPDF = async () => {
    try {
      setPdfLoading(true);
      const response = await api.get(`/results/${info.id}/marksheet`, {
        responseType: 'blob'
      });
      
      // Create a blob link to download
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${info.name}_Result.pdf`);
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);
      toast.success("Marksheet downloaded!");
    } catch (error) {
      console.error("Error downloading PDF:", error);
      toast.error("Failed to generate PDF. Ensure marks are saved first.");
    } finally {
      setPdfLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-green-100 p-3">
      {/* Top Header */}
      <div className="flex justify-between items-center mb-3 bg-white p-3 rounded shadow-sm">
        <div>
          <h2 className="text-lg font-bold text-green-900 flex items-center gap-2">
            <FileText className="w-5 h-5" />
            Result Management: {info.name}
          </h2>
          <p className="text-sm text-gray-500">Roll: {info.roll} | Class: {info.className}-{info.section}</p>
        </div>
        <div className="flex gap-2">
          <button 
            onClick={onBack} 
            className="flex items-center gap-1 bg-gray-500 hover:bg-gray-600 text-white px-4 py-2 rounded shadow transition-colors"
          >
            <ArrowLeft size={16} /> Back
          </button>
          
          <button 
            onClick={handleSaveMarks} 
            disabled={loading}
            className="flex items-center gap-1 bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded shadow transition-colors disabled:opacity-50"
          >
            <Save size={16} /> {loading ? "Saving..." : "Save All Marks"}
          </button>
          
          <button 
            onClick={handleDownloadPDF} 
            disabled={pdfLoading || !isResultReady}
            title={!isResultReady ? "Both Terms marks required" : "Download PDF"}
            className="flex items-center gap-1 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded shadow transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Printer size={16} /> {pdfLoading ? "Generating..." : "Download PDF"}
          </button>
        </div>
      </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-3">
          {["details", "term1", "term2", "marksheet"].map(tab => (
            <button 
              key={tab}
              onClick={() => {
                if (tab === "marksheet" && !isResultReady) {
                   toast.error("Please enter marks for both terms first!");
                   return;
                }
                setActiveTab(tab);
              }} 
              className={`px-4 py-2 rounded-lg font-medium transition-all ${
                activeTab === tab 
                  ? "bg-green-600 text-white shadow-md transform scale-105" 
                  : "bg-white text-gray-600 hover:bg-green-50"
              } ${tab === "marksheet" && !isResultReady ? "opacity-50 cursor-not-allowed" : ""}`}
            >
              {tab === "details" ? "Student Details" : 
               tab === "term1" ? "Term 1 Marks" : 
               tab === "term2" ? "Term 2 Marks" : "View Result"}
            </button>
          ))}
        </div>

      <div className="bg-white border border-gray-200 p-6 rounded shadow-lg min-h-[600px]">
        
        {/* TAB: Student Details */}
        {activeTab === "details" && (
          <div className="animate-in fade-in duration-300">
            <div className="flex justify-between items-center mb-6 border-b pb-2">
              <h3 className="text-xl font-semibold text-gray-800">Student Information</h3>
              <button
                onClick={() => setIsEditing(!isEditing)}
                className={`flex items-center gap-2 px-3 py-1 rounded text-sm font-medium transition-colors ${
                  isEditing 
                    ? "bg-gray-200 text-gray-700 hover:bg-gray-300"
                    : "bg-blue-100 text-blue-700 hover:bg-blue-200"
                }`}
              >
                {isEditing ? <X size={16} /> : <Edit2 size={16} />}
                {isEditing ? "Cancel Editing" : "Edit Details"}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-6">
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-600">Name</label>
                  <input 
                    disabled={!isEditing} 
                    className={`w-full border p-2 rounded ${!isEditing ? "bg-gray-50 cursor-not-allowed text-gray-600" : "bg-white focus:ring-2 focus:ring-blue-500"}`} 
                    value={info.name} 
                    onChange={(e) => setInfo({...info, name: e.target.value})} 
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-600">Admission No</label>
                  <input disabled className="w-full bg-gray-50 border p-2 rounded cursor-not-allowed" value={info.admission} />
                </div>
                <div>
                   <label className="block text-sm font-medium text-gray-600">Roll No</label>
                   <input 
                    disabled={!isEditing}
                    className={`w-full border p-2 rounded ${!isEditing ? "bg-gray-50 cursor-not-allowed text-gray-600" : "bg-white focus:ring-2 focus:ring-blue-500"}`} 
                    value={info.roll} 
                    onChange={(e) => setInfo({...info, roll: e.target.value})} 
                   />
                </div>
              </div>
              <div className="space-y-4">
                 <div>
                  <label className="block text-sm font-medium text-gray-600">Class & Section</label>
                  <div className="flex gap-2">
                     <input disabled className="w-full bg-gray-50 border p-2 rounded cursor-not-allowed" value={info.className} />
                     <input 
                      disabled={!isEditing}
                      className={`w-full border p-2 rounded ${!isEditing ? "bg-gray-50 cursor-not-allowed text-gray-600" : "bg-white focus:ring-2 focus:ring-blue-500"}`} 
                      value={info.section} 
                      onChange={(e) => setInfo({...info, section: e.target.value})} 
                     />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-600">Date of Birth</label>
                  {isEditing ? (
                    <input 
                      type="date"
                      className="w-full border p-2 rounded focus:ring-2 focus:ring-blue-500 bg-white"
                      value={info.dob ? new Date(info.dob).toISOString().split('T')[0] : ''}
                      onChange={(e) => setInfo({...info, dob: e.target.value})} 
                    />
                  ) : (
                     <input 
                      type="text"
                      disabled
                      className="w-full border p-2 rounded bg-gray-50 cursor-not-allowed text-gray-600"
                      value={info.dob ? new Date(info.dob).toLocaleDateString('en-GB').split('/').join('-') : ''} // DD-MM-YYYY
                    />
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-600">Father's Name</label>
                  <input 
                    disabled={!isEditing}
                    className={`w-full border p-2 rounded ${!isEditing ? "bg-gray-50 cursor-not-allowed text-gray-600" : "bg-white focus:ring-2 focus:ring-blue-500"}`} 
                    value={info.fatherName} 
                    onChange={(e) => setInfo({...info, fatherName: e.target.value})} 
                  />
                </div>
              </div>
            </div>
            <div className="mt-8 flex justify-end gap-3">
              {isEditing && (
                <button 
                  onClick={() => {
                    handleUpdateStudent();
                    setIsEditing(false);
                  }}
                  className="px-6 py-2 bg-green-500 text-white rounded hover:bg-green-600 transition-colors flex items-center gap-2"
                  disabled={loading}
                >
                  <Save size={16} /> Update Details
                </button>
              )}
              <button 
                onClick={() => setActiveTab("term1")} 
                className="px-6 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 transition-colors"
                disabled={isEditing} 
              >
                Proceed to Term 1
              </button>
            </div>
          </div>
        )}

        {/* TAB: Term 1 */}
        {activeTab === "term1" && (
          <div className="animate-in fade-in duration-300">
            <h4 className="text-xl font-semibold mb-4 text-gray-800">Term 1 Evaluation</h4>
            <div className="overflow-x-auto rounded-lg border">
            <div className="overflow-x-auto rounded-lg border">
              {!isPrimary ? (
              <table className="w-full text-sm">
                <thead className="bg-gray-100 text-gray-700">
                  <tr>
                    <th className="border p-3 text-left">Subject</th>
                    <th className="border p-3 w-24">Periodic (10)</th>
                    <th className="border p-3 w-24">Notebook (5)</th>
                    <th className="border p-3 w-24">Enrich (5)</th>
                    <th className="border p-3 w-24">Half Yearly (80)</th>
                    <th className="border p-3 w-24 bg-gray-50">Total (100)</th>
                  </tr>
                </thead>
                <tbody>
                  {term1.map((row, idx) => {
                     const total = (Number(row.periodic)||0) + (Number(row.notebook)||0) + (Number(row.enrichment)||0) + (Number(row.halfYearly)||0);
                     return (
                      <tr key={idx} className="border-b hover:bg-gray-50">
                        <td className="p-3 border font-medium">{row.subject}</td>
                        <td className="p-2 border"><input type="number" max="10" className="w-full border p-1 rounded focus:ring-2 focus:ring-green-500 outline-none" value={row.periodic} onChange={(e) => updateTerm(setTerm1, term1, idx, "periodic", e.target.value)} /></td>
                        <td className="p-2 border"><input type="number" max="5" className="w-full border p-1 rounded focus:ring-2 focus:ring-green-500 outline-none" value={row.notebook} onChange={(e) => updateTerm(setTerm1, term1, idx, "notebook", e.target.value)} /></td>
                        <td className="p-2 border"><input type="number" max="5" className="w-full border p-1 rounded focus:ring-2 focus:ring-green-500 outline-none" value={row.enrichment} onChange={(e) => updateTerm(setTerm1, term1, idx, "enrichment", e.target.value)} /></td>
                        <td className="p-2 border"><input type="number" max="80" className="w-full border p-1 rounded focus:ring-2 focus:ring-green-500 outline-none" value={row.halfYearly} onChange={(e) => updateTerm(setTerm1, term1, idx, "halfYearly", e.target.value)} /></td>
                        <td className="p-3 border text-center font-bold bg-gray-50">{total}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              ) : (
                <table className="w-full text-sm">
                <thead className="bg-gray-100 text-gray-700">
                  <tr>
                    <th className="border p-3 text-left" rowSpan="2">Subject</th>
                    <th className="border p-2 text-center" colSpan="2">Cycle 1 (50)</th>
                    <th className="border p-2 text-center" colSpan="2">Cycle 2 (50)</th>
                    <th className="border p-3 w-24 bg-gray-50" rowSpan="2">Total (100)</th>
                  </tr>
                  <tr>
                    <th className="border p-2 w-20 text-xs">Written (40)</th>
                    <th className="border p-2 w-20 text-xs">Oral (10)</th>
                    <th className="border p-2 w-20 text-xs">Written (40)</th>
                    <th className="border p-2 w-20 text-xs">Oral (10)</th>
                  </tr>
                </thead>
                <tbody>
                  {term1.map((row, idx) => {
                     const total = (Number(row.c1Written)||0) + (Number(row.c1Oral)||0) + (Number(row.c2Written)||0) + (Number(row.c2Oral)||0);
                     return (
                      <tr key={idx} className="border-b hover:bg-gray-50">
                        <td className="p-3 border font-medium">{row.subject}</td>
                        <td className="p-2 border"><input type="number" max="40" className="w-full border p-1 rounded focus:ring-2 focus:ring-green-500 outline-none" value={row.c1Written} onChange={(e) => updateTerm(setTerm1, term1, idx, "c1Written", e.target.value)} /></td>
                        <td className="p-2 border"><input type="number" max="10" className="w-full border p-1 rounded focus:ring-2 focus:ring-green-500 outline-none" value={row.c1Oral} onChange={(e) => updateTerm(setTerm1, term1, idx, "c1Oral", e.target.value)} /></td>
                        <td className="p-2 border"><input type="number" max="40" className="w-full border p-1 rounded focus:ring-2 focus:ring-green-500 outline-none" value={row.c2Written} onChange={(e) => updateTerm(setTerm1, term1, idx, "c2Written", e.target.value)} /></td>
                        <td className="p-2 border"><input type="number" max="10" className="w-full border p-1 rounded focus:ring-2 focus:ring-green-500 outline-none" value={row.c2Oral} onChange={(e) => updateTerm(setTerm1, term1, idx, "c2Oral", e.target.value)} /></td>
                        <td className="p-3 border text-center font-bold bg-gray-50">{total}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              )}
            </div>
            </div>

            <div className="mt-6">
              <h5 className="font-medium text-gray-700 mb-3">Co-Scholastic Areas</h5>
              <div className="grid grid-cols-3 gap-4 bg-gray-50 p-4 rounded-lg">
                <label className="block">
                  <span className="text-sm text-gray-600">Work Education</span>
                  <select className="mt-1 w-full border p-2 rounded" value={coScholastic.workEdu} onChange={(e) => setCoScholastic({ ...coScholastic, workEdu: e.target.value })}>
                    <option>A</option><option>B</option><option>C</option>
                  </select>
                </label>
                <label className="block">
                  <span className="text-sm text-gray-600">Art Education</span>
                  <select className="mt-1 w-full border p-2 rounded" value={coScholastic.artEdu} onChange={(e) => setCoScholastic({ ...coScholastic, artEdu: e.target.value })}>
                    <option>A</option><option>B</option><option>C</option>
                  </select>
                </label>
                <label className="block">
                  <span className="text-sm text-gray-600">Health & Physical</span>
                  <select className="mt-1 w-full border p-2 rounded" value={coScholastic.health} onChange={(e) => setCoScholastic({ ...coScholastic, health: e.target.value })}>
                    <option>A</option><option>B</option><option>C</option>
                  </select>
                </label>
              </div>
            </div>

            <div className="mt-6 flex justify-between">
              <button onClick={() => setActiveTab("details")} className="px-5 py-2 bg-gray-200 rounded hover:bg-gray-300">Previous</button>
              <button 
                onClick={() => {
                  handleSaveMarks(); 
                  setActiveTab("term2");
                }} 
                className="px-5 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
              >
                Save & Next
              </button>
            </div>
          </div>
        )}

        {/* TAB: Term 2 */}
        {activeTab === "term2" && (
           <div className="animate-in fade-in duration-300">
            <h4 className="text-xl font-semibold mb-4 text-gray-800">Term 2 Evaluation</h4>
            <div className="overflow-x-auto rounded-lg border">
            <div className="overflow-x-auto rounded-lg border">
              {!isPrimary ? (
              <table className="w-full text-sm">
                <thead className="bg-gray-100 text-gray-700">
                  <tr>
                    <th className="border p-3 text-left">Subject</th>
                    <th className="border p-3 w-24">Periodic (10)</th>
                    <th className="border p-3 w-24">Notebook (5)</th>
                    <th className="border p-3 w-24">Enrich (5)</th>
                    <th className="border p-3 w-24">Annual (80)</th>
                    <th className="border p-3 w-24 bg-gray-50">Total (100)</th>
                  </tr>
                </thead>
                <tbody>
                  {term2.map((row, idx) => {
                     const total = (Number(row.periodic)||0) + (Number(row.notebook)||0) + (Number(row.enrichment)||0) + (Number(row.halfYearly)||0);
                     return (
                      <tr key={idx} className="border-b hover:bg-gray-50">
                        <td className="p-3 border font-medium">{row.subject}</td>
                        <td className="p-2 border"><input type="number" max="10" className="w-full border p-1 rounded focus:ring-2 focus:ring-green-500 outline-none" value={row.periodic} onChange={(e) => updateTerm(setTerm2, term2, idx, "periodic", e.target.value)} /></td>
                        <td className="p-2 border"><input type="number" max="5" className="w-full border p-1 rounded focus:ring-2 focus:ring-green-500 outline-none" value={row.notebook} onChange={(e) => updateTerm(setTerm2, term2, idx, "notebook", e.target.value)} /></td>
                        <td className="p-2 border"><input type="number" max="5" className="w-full border p-1 rounded focus:ring-2 focus:ring-green-500 outline-none" value={row.enrichment} onChange={(e) => updateTerm(setTerm2, term2, idx, "enrichment", e.target.value)} /></td>
                        <td className="p-2 border"><input type="number" max="80" className="w-full border p-1 rounded focus:ring-2 focus:ring-green-500 outline-none" value={row.halfYearly} onChange={(e) => updateTerm(setTerm2, term2, idx, "halfYearly", e.target.value)} /></td>
                        <td className="p-3 border text-center font-bold bg-gray-50">{total}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              ) : (
                <table className="w-full text-sm">
                <thead className="bg-gray-100 text-gray-700">
                  <tr>
                    <th className="border p-3 text-left" rowSpan="2">Subject</th>
                    <th className="border p-2 text-center" colSpan="2">Cycle 3 (50)</th>
                    <th className="border p-2 text-center" colSpan="2">Cycle 4 (50)</th>
                    <th className="border p-3 w-24 bg-gray-50" rowSpan="2">Total (100)</th>
                  </tr>
                  <tr>
                    <th className="border p-2 w-20 text-xs">Written (40)</th>
                    <th className="border p-2 w-20 text-xs">Oral (10)</th>
                    <th className="border p-2 w-20 text-xs">Written (40)</th>
                    <th className="border p-2 w-20 text-xs">Oral (10)</th>
                  </tr>
                </thead>
                <tbody>
                  {term2.map((row, idx) => {
                     const total = (Number(row.c1Written)||0) + (Number(row.c1Oral)||0) + (Number(row.c2Written)||0) + (Number(row.c2Oral)||0);
                     return (
                      <tr key={idx} className="border-b hover:bg-gray-50">
                        <td className="p-3 border font-medium">{row.subject}</td>
                        <td className="p-2 border"><input type="number" max="40" className="w-full border p-1 rounded focus:ring-2 focus:ring-green-500 outline-none" value={row.c1Written} onChange={(e) => updateTerm(setTerm2, term2, idx, "c1Written", e.target.value)} /></td>
                        <td className="p-2 border"><input type="number" max="10" className="w-full border p-1 rounded focus:ring-2 focus:ring-green-500 outline-none" value={row.c1Oral} onChange={(e) => updateTerm(setTerm2, term2, idx, "c1Oral", e.target.value)} /></td>
                        <td className="p-2 border"><input type="number" max="40" className="w-full border p-1 rounded focus:ring-2 focus:ring-green-500 outline-none" value={row.c2Written} onChange={(e) => updateTerm(setTerm2, term2, idx, "c2Written", e.target.value)} /></td>
                        <td className="p-2 border"><input type="number" max="10" className="w-full border p-1 rounded focus:ring-2 focus:ring-green-500 outline-none" value={row.c2Oral} onChange={(e) => updateTerm(setTerm2, term2, idx, "c2Oral", e.target.value)} /></td>
                        <td className="p-3 border text-center font-bold bg-gray-50">{total}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              )}
            </div>
            </div>

            <div className="mt-6">
              <h5 className="font-medium text-gray-700 mb-3">Remarks & Metadata</h5>
              <div className="grid grid-cols-2 gap-4 bg-gray-50 p-4 rounded-lg">
                <label className="block">
                  <span className="text-sm text-gray-600">Class Teacher's Remark</span>
                  <input className="mt-1 w-full border p-2 rounded" value={coScholastic.classRemark} onChange={(e) => setCoScholastic({ ...coScholastic, classRemark: e.target.value })} />
                </label>
                <label className="block">
                  <span className="text-sm text-gray-600">Attendance</span>
                  <input className="mt-1 w-full border p-2 rounded" value={coScholastic.attendance} onChange={(e) => setCoScholastic({ ...coScholastic, attendance: e.target.value })} />
                </label>
                <label className="block">
                  <span className="text-sm text-gray-600">Final Result (Auto)</span>
                  <input disabled className="mt-1 w-full border p-2 rounded bg-gray-100" value={coScholastic.result || "PASS"} />
                </label>
              </div>
            </div>

            <div className="mt-6 flex justify-between">
              <button onClick={() => setActiveTab("term1")} className="px-5 py-2 bg-gray-200 rounded hover:bg-gray-300">Previous</button>
              <button 
                onClick={() => {
                  handleSaveMarks(); 
                  setActiveTab("marksheet");
                }} 
                className="px-5 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
              >
                Save & View Result
              </button>
            </div>
           </div>
        )}

        {/* TAB: Marksheet Preview */}
        {activeTab === "marksheet" && (
          <div className="animate-in fade-in duration-300 text-center">
             <div className="mb-8">
               <h2 className="text-2xl font-bold text-gray-800">Result Generated</h2>
               <p className="text-gray-600 mt-2">The marks have been saved successfully.</p>
             </div>
             
             {resultData && (
                <div className="mb-6 grid grid-cols-3 gap-4 max-w-2xl mx-auto bg-green-50 p-4 rounded-lg border border-green-200">
                    <div className="text-center">
                        <div className="text-sm text-gray-500">Percentage</div>
                        <div className="text-3xl font-bold text-green-700">{resultData.percentage}%</div>
                    </div>
                    <div className="text-center border-l border-green-200">
                        <div className="text-sm text-gray-500">Grade</div>
                        <div className="text-3xl font-bold text-green-700">{resultData.grade}</div>
                    </div>
                    <div className="text-center border-l border-green-200">
                        <div className="text-sm text-gray-500">Total Marks</div>
                        <div className="text-3xl font-bold text-green-700">{resultData.grandTotal}</div>
                    </div>
                </div>
             )}

             <button 
               onClick={handleDownloadPDF}
               className="bg-green-600 text-white px-8 py-4 rounded-lg shadow-lg hover:bg-green-700 transition-all flex items-center gap-2 mx-auto text-lg font-semibold"
             >
               <Printer size={24} /> Download Marksheet PDF
             </button>
             
             <p className="mt-4 text-sm text-gray-500">
               Clicking above will generate a professional PDF marksheet ready to print.
             </p>
          </div>
        )}

      </div>
    </div>
  );
}
