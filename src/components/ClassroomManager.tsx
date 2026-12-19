import React, { useState, useEffect, useRef } from "react";
import { Classroom, Student } from "../types";
import ParentMessagingModal from "./ParentMessagingModal";
import {
  Users,
  Plus,
  Trash2,
  Calendar,
  CheckCircle,
  XCircle,
  Clock,
  BookOpen,
  UserPlus,
  Save,
  MessageSquare,
  Download,
  Upload
} from "lucide-react";

interface ClassroomManagerProps {
  isAr: boolean;
}

const STORAGE_KEY = "pro_teacher_classrooms_v1";

type AttendanceStatus = "present" | "absent" | "late";

interface StoredClassroom extends Classroom {
  attendanceHistory?: Record<string, Record<string, AttendanceStatus>>;
}

function readLocalClassrooms(): StoredClassroom[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.error("Error reading classrooms from localStorage:", err);
    return [];
  }
}

function writeLocalClassrooms(data: StoredClassroom[]): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch (err) {
    console.error("Error saving classrooms to localStorage:", err);
    return false;
  }
}

export default function ClassroomManager({ isAr }: ClassroomManagerProps) {
  const [classrooms, setClassrooms] = useState<StoredClassroom[]>([]);
  const [selectedClassId, setSelectedClassId] = useState<string>("");
  const [showAddClassModal, setShowAddClassModal] = useState(false);
  const [showAddStudentModal, setShowAddStudentModal] = useState(false);
  const [activeTab, setActiveTab] = useState<"students" | "attendance">("students");

  // Messaging Modal State
  const [showMessagingModal, setShowMessagingModal] = useState(false);
  const [selectedStudentForMessaging, setSelectedStudentForMessaging] = useState<Student | null>(null);

  // New Class Form
  const [newClassName, setNewClassName] = useState("");
  const [newClassGrade, setNewClassGrade] = useState("الصف التاسع الأساسي");
  const [newClassSubject, setNewClassSubject] = useState("اللغة العربية");

  // New Student Form
  const [newStudentName, setNewStudentName] = useState("");
  const [newStudentHw, setNewStudentHw] = useState(25);
  const [newStudentPart, setNewStudentPart] = useState(15);
  const [newStudentExam, setNewStudentExam] = useState(40);
  const [newStudentNotes, setNewStudentNotes] = useState("");

  // Attendance Form State
  const [attendanceDate, setAttendanceDate] = useState<string>(
    new Date().toISOString().split("T")[0]
  );
  const [attendanceEntries, setAttendanceEntries] = useState<Record<string, AttendanceStatus>>({});
  const [saveMessage, setSaveMessage] = useState("");

  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadClassrooms = (preferredId?: string) => {
    const data = readLocalClassrooms();
    setClassrooms(data);
    if (preferredId && data.some((c) => c.id === preferredId)) {
      setSelectedClassId(preferredId);
    } else if (data.length > 0 && !data.some((c) => c.id === selectedClassId)) {
      setSelectedClassId(data[0].id);
    } else if (data.length === 0) {
      setSelectedClassId("");
    }
  };

  useEffect(() => {
    loadClassrooms();
  }, []);

  const activeClassroom =
    classrooms.find((c) => c.id === selectedClassId) || classrooms[0];

  useEffect(() => {
    if (activeClassroom && activeClassroom.students) {
      const savedForDate = activeClassroom.attendanceHistory?.[attendanceDate] || {};
      const initial: Record<string, AttendanceStatus> = {};
      activeClassroom.students.forEach((s) => {
        initial[s.id] = savedForDate[s.id] || "present";
      });
      setAttendanceEntries(initial);
    } else {
      setAttendanceEntries({});
    }
  }, [activeClassroom?.id, activeClassroom?.students, attendanceDate]);

  const handleCreateClassroom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClassName.trim()) return;

    const newClass: StoredClassroom = {
      id: `cls_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      name: newClassName.trim(),
      grade: newClassGrade,
      subject: newClassSubject.trim() || "اللغة العربية",
      teacherName: "أ. وضاح زليل",
      createdAt: new Date().toISOString(),
      students: [],
      attendanceHistory: {},
    } as StoredClassroom;

    const updated = [...readLocalClassrooms(), newClass];
    if (!writeLocalClassrooms(updated)) {
      alert(isAr ? "تعذر حفظ الفصل في التخزين المحلي" : "Failed to save classroom locally");
      return;
    }

    setClassrooms(updated);
    setSelectedClassId(newClass.id);
    setShowAddClassModal(false);
    setNewClassName("");
    setSaveMessage(isAr ? "تم إنشاء الفصل وحفظه محلياً." : "Classroom saved locally.");
    setTimeout(() => setSaveMessage(""), 2500);
  };

  const handleAddStudent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStudentName.trim() || !activeClassroom) return;

    const hw = Math.max(0, Math.min(30, Number(newStudentHw) || 0));
    const part = Math.max(0, Math.min(20, Number(newStudentPart) || 0));
    const exam = Math.max(0, Math.min(50, Number(newStudentExam) || 0));
    const finalScore = hw + part + exam;

    const newStudent: Student = {
      id: `stu_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      name: newStudentName.trim(),
      homework: hw,
      participation: part,
      exam,
      finalScore,
      notes: newStudentNotes.trim(),
    } as Student;

    const updated = readLocalClassrooms().map((cls) =>
      cls.id === activeClassroom.id
        ? { ...cls, students: [...(cls.students || []), newStudent] }
        : cls
    );

    if (!writeLocalClassrooms(updated)) {
      alert(isAr ? "تعذر حفظ الطالب في التخزين المحلي" : "Failed to save student locally");
      return;
    }

    setClassrooms(updated);
    setShowAddStudentModal(false);
    setNewStudentName("");
    setNewStudentNotes("");
    setNewStudentHw(25);
    setNewStudentPart(15);
    setNewStudentExam(40);
  };

  const handleDeleteClassroom = (id: string) => {
    if (!confirm(isAr ? "هل أنت متأكد من حذف هذا الفصل وسجلات طلابه؟" : "Delete classroom?")) {
      return;
    }
    const updated = readLocalClassrooms().filter((c) => c.id !== id);
    writeLocalClassrooms(updated);
    setClassrooms(updated);
    setSelectedClassId(updated[0]?.id || "");
  };

  const handleSaveAttendance = () => {
    if (!activeClassroom) return;

    const updated = readLocalClassrooms().map((cls) => {
      if (cls.id !== activeClassroom.id) return cls;
      const history = { ...(cls.attendanceHistory || {}) };
      history[attendanceDate] = { ...attendanceEntries };
      return { ...cls, attendanceHistory: history };
    });

    if (!writeLocalClassrooms(updated)) {
      alert(isAr ? "فشل حفظ سجل الحضور محلياً" : "Failed to save attendance locally");
      return;
    }

    setClassrooms(updated);
    setSaveMessage(
      isAr
        ? "تم حفظ سجل الحضور والغياب محلياً بنجاح!"
        : "Attendance saved locally!"
    );
    setTimeout(() => setSaveMessage(""), 3000);
  };

  const handleExportJson = () => {
    const data = readLocalClassrooms();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `classrooms-backup-${new Date().toISOString().split("T")[0]}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || "[]"));
        if (!Array.isArray(parsed)) {
          alert(isAr ? "صيغة ملف النسخة الاحتياطية غير صالحة" : "Invalid backup file format");
          return;
        }
        writeLocalClassrooms(parsed);
        setClassrooms(parsed);
        setSelectedClassId(parsed[0]?.id || "");
        setSaveMessage(isAr ? "تم استيراد الفصول بنجاح." : "Classrooms imported successfully.");
        setTimeout(() => setSaveMessage(""), 3000);
      } catch {
        alert(isAr ? "تعذر قراءة ملف JSON" : "Failed to parse JSON file");
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-[#1A365D] to-[#2B4C7E] text-white p-6 rounded-2xl border-b-4 border-[#C5A021] shadow-md flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-[#C5A021] text-[#1A365D] rounded-xl flex items-center justify-center font-bold shadow-md">
            <Users className="w-7 h-7" />
          </div>
          <div>
            <h2 className="text-xl font-bold font-serif text-[#C5A021]">
              {isAr ? "إدارة الفصول الدراسية والحضور" : "Classroom & Attendance Management"}
            </h2>
            <p className="text-xs text-slate-300 mt-1">
              {isAr
                ? "وضع التخزين المحلي مفعل: تُحفظ الفصول والطلاب والحضور تلقائياً على جهازك مع دعم النسخ الاحتياطي"
                : "Local storage active: rosters and attendance persist on your device with JSON backup"}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportJson}
            className="px-3 py-2.5 rounded-lg text-xs font-bold text-white bg-white/10 hover:bg-white/20 border border-white/20 flex items-center gap-1.5 cursor-pointer transition-all"
          >
            <Download className="w-4 h-4 text-[#C5A021]" />
            <span>{isAr ? "تصدير JSON" : "Export JSON"}</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="px-3 py-2.5 rounded-lg text-xs font-bold text-white bg-white/10 hover:bg-white/20 border border-white/20 flex items-center gap-1.5 cursor-pointer transition-all"
          >
            <Upload className="w-4 h-4 text-emerald-300" />
            <span>{isAr ? "استيراد JSON" : "Import JSON"}</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            onChange={handleImportJson}
            className="hidden"
          />

          <button
            onClick={() => setShowAddClassModal(true)}
            className="px-4 py-2.5 rounded-lg text-xs font-bold text-[#1A365D] bg-[#C5A021] hover:bg-amber-400 flex items-center gap-2 cursor-pointer shadow-md transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>{isAr ? "إنشاء فصل دراسي جديد" : "Create New Classroom"}</span>
          </button>
        </div>
      </div>

      {/* Empty State when no classrooms exist */}
      {classrooms.length === 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-4 shadow-sm my-6">
          <div className="w-16 h-16 bg-[#1A365D]/10 text-[#1A365D] rounded-full flex items-center justify-center mx-auto">
            <Users className="w-8 h-8 text-[#1A365D]" />
          </div>
          <h3 className="text-xl font-serif font-bold text-[#1A365D]">
            {isAr ? "لا توجد فصول دراسية مسجلة حالياً" : "No Classrooms Registered Yet"}
          </h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
            {isAr
              ? "ابدأ بإنشاء فصلك الدراسي الأول وتنسيق بيانات الطلاب الحقيقيين لتتمكن من متابعة الدرجات والحضور ومراسلة أولياء الأمور بسهولة."
              : "Start by creating your first classroom and adding real students."}
          </p>
          <button
            onClick={() => setShowAddClassModal(true)}
            className="px-5 py-2.5 rounded-xl text-xs font-bold text-[#1A365D] bg-[#C5A021] hover:bg-amber-400 inline-flex items-center gap-2 cursor-pointer shadow-md transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>{isAr ? "إنشاء فصل دراسي جديد" : "Create New Classroom"}</span>
          </button>
        </div>
      )}

      {/* Classroom Selection Pills */}
      {classrooms.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-2">
          {classrooms.map((cls) => (
            <button
              key={cls.id}
              onClick={() => setSelectedClassId(cls.id)}
              className={`px-4 py-2 rounded-xl text-xs font-bold font-serif transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap ${
                cls.id === activeClassroom?.id
                  ? "bg-[#1A365D] text-[#C5A021] border-2 border-[#C5A021] shadow-sm"
                  : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-50"
              }`}
            >
              <BookOpen className="w-4 h-4 text-[#C5A021]" />
              <span>{cls.name}</span>
              <span className="bg-[#C5A021]/20 text-[#1A365D] px-2 py-0.5 rounded-full text-[10px]">
                {cls.students ? cls.students.length : 0} {isAr ? "طالب" : "students"}
              </span>
            </button>
          ))}
        </div>
      )}

      {/* Active Classroom Details */}
      {activeClassroom && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          {/* Header Bar */}
          <div className="p-5 bg-slate-50 border-b border-slate-200 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-lg font-bold font-serif text-[#1A365D]">
                  {activeClassroom.name}
                </h3>
                <span className="bg-[#1A365D] text-white text-[10px] px-2 py-0.5 rounded font-mono font-bold">
                  {activeClassroom.grade}
                </span>
                <span className="bg-amber-100 text-amber-800 text-[10px] px-2 py-0.5 rounded font-mono font-bold">
                  {activeClassroom.subject}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                {isAr ? "المعلم المسؤول:" : "Teacher:"} {activeClassroom.teacherName} |{" "}
                {isAr ? "تاريخ الإنشاء:" : "Created:"}{" "}
                {new Date(activeClassroom.createdAt).toLocaleDateString()}
              </p>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <div className="bg-white p-1 rounded-xl border border-slate-300 flex items-center gap-1 text-xs">
                <button
                  onClick={() => setActiveTab("students")}
                  className={`px-3 py-1.5 rounded-lg font-bold font-serif transition-colors ${
                    activeTab === "students"
                      ? "bg-[#1A365D] text-white"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {isAr ? "سجل الطلاب والدرجات" : "Students Roster"}
                </button>
                <button
                  onClick={() => setActiveTab("attendance")}
                  className={`px-3 py-1.5 rounded-lg font-bold font-serif transition-colors ${
                    activeTab === "attendance"
                      ? "bg-[#1A365D] text-white"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {isAr ? "تسجيل الحضور والغياب" : "Daily Attendance"}
                </button>
              </div>

              <button
                onClick={() => setShowAddStudentModal(true)}
                className="px-3 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs flex items-center gap-1 cursor-pointer transition-colors"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>{isAr ? "إضافة طالب" : "Add Student"}</span>
              </button>

              <button
                onClick={() => handleDeleteClassroom(activeClassroom.id)}
                className="p-2 text-rose-500 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                title={isAr ? "حذف الفصل" : "Delete Classroom"}
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Tab 1: Students Roster */}
          {activeTab === "students" && (
            <div className="p-5 space-y-4">
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-start border-collapse">
                  <thead>
                    <tr className="bg-[#1A365D] text-white font-serif font-bold text-[11px]">
                      <th className="p-3 text-start rounded-s-lg">#</th>
                      <th className="p-3 text-start">{isAr ? "اسم الطالب" : "Student Name"}</th>
                      <th className="p-3 text-center">{isAr ? "الواجبات (30)" : "Homework"}</th>
                      <th className="p-3 text-center">{isAr ? "المشاركة (20)" : "Participation"}</th>
                      <th className="p-3 text-center">{isAr ? "الاختبار (50)" : "Exam"}</th>
                      <th className="p-3 text-center">{isAr ? "المجموع (100)" : "Final Score"}</th>
                      <th className="p-3 text-start">{isAr ? "ملاحظات المعلم" : "Notes"}</th>
                      <th className="p-3 text-center rounded-e-lg">{isAr ? "إجراء الإرسال" : "Action"}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {!activeClassroom.students || activeClassroom.students.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="p-8 text-center text-slate-500 font-serif">
                          {isAr
                            ? "لا يوجد طلاب مضافين لهذا الفصل بعد. اضغط على 'إضافة طالب' لإدخال أسماء الطلاب."
                            : "No students added yet."}
                        </td>
                      </tr>
                    ) : (
                      activeClassroom.students.map((st, idx) => (
                        <tr key={st.id} className="hover:bg-slate-50 transition-colors">
                          <td className="p-3 font-mono font-bold text-slate-500">{idx + 1}</td>
                          <td className="p-3 font-bold text-[#1A365D] font-serif">{st.name}</td>
                          <td className="p-3 text-center font-mono">{st.homework}</td>
                          <td className="p-3 text-center font-mono">{st.participation}</td>
                          <td className="p-3 text-center font-mono">{st.exam}</td>
                          <td className="p-3 text-center font-mono font-bold">
                            <span
                              className={`px-2.5 py-1 rounded-full text-xs ${
                                st.finalScore >= 85
                                  ? "bg-emerald-100 text-emerald-800"
                                  : st.finalScore >= 60
                                  ? "bg-amber-100 text-amber-800"
                                  : "bg-rose-100 text-rose-800"
                              }`}
                            >
                              {st.finalScore}%
                            </span>
                          </td>
                          <td className="p-3 text-slate-600 font-serif text-[11px]">{st.notes || "-"}</td>
                          <td className="p-3 text-center">
                            <button
                              onClick={() => {
                                setSelectedStudentForMessaging(st);
                                setShowMessagingModal(true);
                              }}
                              className="px-2.5 py-1.5 bg-[#1A365D] hover:bg-[#2A4A7F] text-white rounded-lg font-bold text-[11px] inline-flex items-center gap-1 shadow-sm transition-all cursor-pointer whitespace-nowrap"
                              title={isAr ? "مراسلة ولي الأمر وإرسال تقرير المتابعة" : "Message Parent"}
                            >
                              <MessageSquare className="w-3.5 h-3.5 text-[#C5A021]" />
                              <span>{isAr ? "مراسلة ولي الأمر" : "Message Parent"}</span>
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Tab 2: Daily Attendance */}
          {activeTab === "attendance" && (
            <div className="p-5 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 bg-amber-50 p-4 rounded-xl border border-amber-200">
                <div className="flex items-center gap-3">
                  <Calendar className="w-5 h-5 text-[#1A365D]" />
                  <span className="font-bold text-xs text-[#1A365D] font-serif">
                    {isAr ? "تاريخ الحضور اليومي:" : "Date:"}
                  </span>
                  <input
                    type="date"
                    value={attendanceDate}
                    onChange={(e) => setAttendanceDate(e.target.value)}
                    className="bg-white border border-slate-300 rounded-lg p-1.5 text-xs font-mono text-[#1A365D]"
                  />
                </div>

                <button
                  onClick={handleSaveAttendance}
                  className="px-4 py-2 bg-[#1A365D] hover:bg-[#122846] text-white font-bold rounded-lg text-xs flex items-center gap-2 cursor-pointer transition-colors shadow-sm"
                >
                  <Save className="w-4 h-4 text-[#C5A021]" />
                  <span>{isAr ? "حفظ سجل الحضور" : "Save Attendance"}</span>
                </button>
              </div>

              {saveMessage && (
                <div className="bg-emerald-50 border border-emerald-300 text-emerald-800 p-3 rounded-lg text-xs font-bold flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-emerald-600" />
                  <span>{saveMessage}</span>
                </div>
              )}

              <div className="space-y-3">
                {!activeClassroom.students || activeClassroom.students.length === 0 ? (
                  <p className="text-center text-slate-500 py-6 font-serif text-xs">
                    {isAr
                      ? "أضف طلاباً للفصل أولاً لتتمكن من تسجيل الحضور والغياب."
                      : "Add students first to record attendance."}
                  </p>
                ) : (
                  activeClassroom.students.map((st) => {
                    const status: AttendanceStatus = attendanceEntries[st.id] || "present";
                    return (
                      <div
                        key={st.id}
                        className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-4"
                      >
                        <span className="font-bold text-xs text-[#1A365D] font-serif">{st.name}</span>

                        <div className="flex items-center gap-2">
                          <button
                            onClick={() =>
                              setAttendanceEntries((prev) => ({ ...prev, [st.id]: "present" }))
                            }
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer transition-all ${
                              status === "present"
                                ? "bg-emerald-600 text-white shadow-sm"
                                : "bg-white text-slate-600 border border-slate-300 hover:bg-slate-100"
                            }`}
                          >
                            <CheckCircle className="w-3.5 h-3.5" />
                            <span>{isAr ? "حاضر" : "Present"}</span>
                          </button>

                          <button
                            onClick={() =>
                              setAttendanceEntries((prev) => ({ ...prev, [st.id]: "absent" }))
                            }
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer transition-all ${
                              status === "absent"
                                ? "bg-rose-600 text-white shadow-sm"
                                : "bg-white text-slate-600 border border-slate-300 hover:bg-slate-100"
                            }`}
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>{isAr ? "غائب" : "Absent"}</span>
                          </button>

                          <button
                            onClick={() =>
                              setAttendanceEntries((prev) => ({ ...prev, [st.id]: "late" }))
                            }
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer transition-all ${
                              status === "late"
                                ? "bg-amber-600 text-white shadow-sm"
                                : "bg-white text-slate-600 border border-slate-300 hover:bg-slate-100"
                            }`}
                          >
                            <Clock className="w-3.5 h-3.5" />
                            <span>{isAr ? "متأخر" : "Late"}</span>
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Add Classroom Modal */}
      {showAddClassModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl shadow-2xl border-2 border-[#C5A021] w-full max-w-md p-6 space-y-4">
            <h3 className="font-bold text-base text-[#1A365D] font-serif border-b pb-2">
              {isAr ? "إنشاء فصل دراسي جديد" : "Create Classroom"}
            </h3>

            <form onSubmit={handleCreateClassroom} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-[#1A365D] mb-1">
                  {isAr ? "اسم الفصل والشعبة:" : "Classroom Name:"}
                </label>
                <input
                  type="text"
                  required
                  value={newClassName}
                  onChange={(e) => setNewClassName(e.target.value)}
                  placeholder="مثال: الصف التاسع - شعبة (ج)"
                  className="w-full bg-[#F8FAFC] border p-2 rounded-lg"
                />
              </div>

              <div>
                <label className="block font-bold text-[#1A365D] mb-1">
                  {isAr ? "الصف الدراسي:" : "Grade:"}
                </label>
                <select
                  value={newClassGrade}
                  onChange={(e) => setNewClassGrade(e.target.value)}
                  className="w-full bg-[#F8FAFC] border p-2 rounded-lg"
                >
                  <option value="الصف السابع الأساسي">الصف السابع الأساسي</option>
                  <option value="الصف الثامن الأساسي">الصف الثامن الأساسي</option>
                  <option value="الصف التاسع الأساسي">الصف التاسع الأساسي</option>
                  <option value="الصف الأول الثانوي">الصف الأول الثانوي</option>
                  <option value="الصف الثاني الثانوي">الصف الثاني الثانوي</option>
                  <option value="الصف الثالث الثانوي">الصف الثالث الثانوي</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-[#1A365D] mb-1">
                  {isAr ? "المادة الدراسية:" : "Subject:"}
                </label>
                <input
                  type="text"
                  value={newClassSubject}
                  onChange={(e) => setNewClassSubject(e.target.value)}
                  className="w-full bg-[#F8FAFC] border p-2 rounded-lg"
                />
              </div>

              <div className="pt-3 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddClassModal(false)}
                  className="px-3 py-1.5 rounded-lg text-slate-600 bg-slate-100"
                >
                  {isAr ? "إلغاء" : "Cancel"}
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg text-white bg-[#1A365D] font-bold"
                >
                  {isAr ? "حفظ الفصل" : "Create"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Student Modal */}
      {showAddStudentModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl shadow-2xl border-2 border-[#C5A021] w-full max-w-md p-6 space-y-4">
            <h3 className="font-bold text-base text-[#1A365D] font-serif border-b pb-2">
              {isAr ? "إضافة طالب جديد للفصل" : "Add Student"}
            </h3>

            <form onSubmit={handleAddStudent} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-[#1A365D] mb-1">
                  {isAr ? "اسم الطالب الرباعي:" : "Full Name:"}
                </label>
                <input
                  type="text"
                  required
                  value={newStudentName}
                  onChange={(e) => setNewStudentName(e.target.value)}
                  placeholder="مثال: علي محمد عبدالله اليافعي"
                  className="w-full bg-[#F8FAFC] border p-2 rounded-lg"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block font-bold text-[#1A365D] mb-1">
                    {isAr ? "الواجبات (30):" : "Homework:"}
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={30}
                    value={newStudentHw}
                    onChange={(e) => setNewStudentHw(Number(e.target.value))}
                    className="w-full bg-[#F8FAFC] border p-2 rounded-lg font-mono text-center"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#1A365D] mb-1">
                    {isAr ? "المشاركة (20):" : "Participation:"}
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={20}
                    value={newStudentPart}
                    onChange={(e) => setNewStudentPart(Number(e.target.value))}
                    className="w-full bg-[#F8FAFC] border p-2 rounded-lg font-mono text-center"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#1A365D] mb-1">
                    {isAr ? "الاختبار (50):" : "Exam:"}
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={50}
                    value={newStudentExam}
                    onChange={(e) => setNewStudentExam(Number(e.target.value))}
                    className="w-full bg-[#F8FAFC] border p-2 rounded-lg font-mono text-center"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-[#1A365D] mb-1">
                  {isAr ? "ملاحظات وتوجيهات المعلم:" : "Notes:"}
                </label>
                <input
                  type="text"
                  value={newStudentNotes}
                  onChange={(e) => setNewStudentNotes(e.target.value)}
                  placeholder="مثال: ممتازة في الخط العربي ومشاركة في الإذاعة"
                  className="w-full bg-[#F8FAFC] border p-2 rounded-lg"
                />
              </div>

              <div className="pt-3 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddStudentModal(false)}
                  className="px-3 py-1.5 rounded-lg text-slate-600 bg-slate-100"
                >
                  {isAr ? "إلغاء" : "Cancel"}
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg text-white bg-[#1A365D] font-bold"
                >
                  {isAr ? "حفظ الطالب" : "Save Student"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Parent Messaging Modal */}
      {showMessagingModal && (
        <ParentMessagingModal
          isOpen={showMessagingModal}
          onClose={() => {
            setShowMessagingModal(false);
            setSelectedStudentForMessaging(null);
          }}
          student={selectedStudentForMessaging}
          classroomSubject={activeClassroom?.subject || "اللغة العربية"}
          isAr={isAr}
        />
      )}
    </div>
  );
}
