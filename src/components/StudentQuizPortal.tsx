import React, { useState, useEffect, useRef } from "react";
import { OnlineQuiz, StudentQuizSubmission, UserRole } from "../types";
import {
  FileCheck2,
  Clock,
  Award,
  Send,
  Sparkles,
  HelpCircle,
  Play,
  Check,
  Plus,
  Download,
  Upload
} from "lucide-react";

interface StudentQuizPortalProps {
  isAr: boolean;
  userRole: UserRole;
  studentName?: string;
}

const QUIZZES_KEY = "pro_teacher_quizzes_v1";
const SUBMISSIONS_KEY = "pro_teacher_quiz_submissions_v1";

const DEFAULT_QUIZZES: OnlineQuiz[] = [
  {
    id: "quiz_demo_ar_9",
    title: "اختبار تجريبي: النحو والبلاغة (الفصل الأول)",
    grade: "الصف التاسع الأساسي",
    subject: "اللغة العربية",
    classroomName: "الصف التاسع - شعبة (أ)",
    durationMinutes: 15,
    questions: [
      {
        questionText: "إعراب كلمة (العلمُ) في جملة: «العلمُ نورٌ» هو:",
        type: "mcq",
        options: ["مبتدأ مرفوع وعلامة رفعه الضمة", "خبر مرفوع", "فاعل مرفوع", "مفعول به منصوب"],
        correctAnswer: "مبتدأ مرفوع وعلامة رفعه الضمة",
        points: 2,
      },
      {
        questionText: "الجملة «الكتابُ خيرُ جليسٍ» تتضمن تشبيهاً بليغاً.",
        type: "true_false",
        correctAnswer: "صحيح",
        points: 2,
      },
      {
        questionText: "اذكر فائدة واحدة للغة العربية الفصحى في التعبير الأدبي.",
        type: "essay",
        points: 6,
      },
    ],
  } as unknown as OnlineQuiz,
];

function readQuizzes(): OnlineQuiz[] {
  try {
    const raw = localStorage.getItem(QUIZZES_KEY);
    if (!raw) {
      localStorage.setItem(QUIZZES_KEY, JSON.stringify(DEFAULT_QUIZZES));
      return DEFAULT_QUIZZES;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : DEFAULT_QUIZZES;
  } catch {
    return DEFAULT_QUIZZES;
  }
}

function writeQuizzes(list: OnlineQuiz[]) {
  try {
    localStorage.setItem(QUIZZES_KEY, JSON.stringify(list));
  } catch (err) {
    console.error("Failed saving quizzes locally:", err);
  }
}

function saveSubmissionLocally(sub: StudentQuizSubmission) {
  try {
    const raw = localStorage.getItem(SUBMISSIONS_KEY);
    const list: StudentQuizSubmission[] = raw ? JSON.parse(raw) : [];
    const next = Array.isArray(list) ? [sub, ...list] : [sub];
    localStorage.setItem(SUBMISSIONS_KEY, JSON.stringify(next));
  } catch (err) {
    console.error("Failed saving submission locally:", err);
  }
}

export default function StudentQuizPortal({
  isAr,
  userRole,
  studentName = "محمد علي الخولاني",
}: StudentQuizPortalProps) {
  const [quizzes, setQuizzes] = useState<OnlineQuiz[]>([]);
  const [activeQuiz, setActiveQuiz] = useState<OnlineQuiz | null>(null);
  const [userAnswers, setUserAnswers] = useState<Record<number, string>>({});
  const [submissionResult, setSubmissionResult] = useState<StudentQuizSubmission | null>(null);
  const [timeLeft, setTimeLeft] = useState<number>(0);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Quick local quiz creator modal state
  const [showCreateQuiz, setShowCreateQuiz] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newGrade, setNewGrade] = useState("الصف التاسع الأساسي");
  const [newClassName, setNewClassName] = useState("الصف التاسع - شعبة (أ)");
  const [newQuestionText, setNewQuestionText] = useState("");
  const [newOptionA, setNewOptionA] = useState("");
  const [newOptionB, setNewOptionB] = useState("");
  const [newCorrectOption, setNewCorrectOption] = useState<"A" | "B">("A");

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setQuizzes(readQuizzes());
  }, []);

  // Timer Countdown Effect
  useEffect(() => {
    if (!activeQuiz || timeLeft <= 0 || submissionResult) return;

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          handleSubmitQuiz();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [activeQuiz, timeLeft, submissionResult]);

  const handleStartQuiz = (quiz: OnlineQuiz) => {
    setActiveQuiz(quiz);
    setUserAnswers({});
    setSubmissionResult(null);
    setTimeLeft((quiz.durationMinutes || 10) * 60);
  };

  const handleSubmitQuiz = () => {
    if (!activeQuiz || isSubmitting) return;
    setIsSubmitting(true);

    let score = 0;
    let totalPoints = 0;
    let autoGradedCount = 0;
    let correctAutoCount = 0;

    (activeQuiz.questions || []).forEach((q: any, idx: number) => {
      const pts = Number(q.points) || 1;
      totalPoints += pts;
      const ans = (userAnswers[idx] || "").trim();

      if (q.type === "mcq" || q.type === "true_false") {
        autoGradedCount += 1;
        if (q.correctAnswer && ans === String(q.correctAnswer).trim()) {
          score += pts;
          correctAutoCount += 1;
        }
      } else if (ans.length > 0) {
        // منح درجة مبدئية للأسئلة المقالية لحين مراجعة المعلم
        score += Math.round(pts * 0.7);
      }
    });

    const percentage = totalPoints > 0 ? Math.round((score / totalPoints) * 100) : 0;
    const feedback =
      percentage >= 85
        ? isAr
          ? "أداء ممتاز ومشرّف! إجاباتك تعكس فهماً عميقاً للمادة."
          : "Excellent performance!"
        : percentage >= 60
        ? isAr
          ? "أداء جيد، ويُستحسن مراجعة بعض النقاط لتعزيز الدرجة."
          : "Good job, review key topics to improve."
        : isAr
        ? "تحتاج إلى خطة مراجعة داعمة؛ تواصل مع معلمك لتحديد نقاط الضعف."
        : "Needs remedial review with your teacher.";

    const submission: StudentQuizSubmission = {
      id: `sub_${Date.now()}`,
      quizId: activeQuiz.id,
      studentId: "st-local",
      studentName,
      score,
      totalPoints,
      percentage,
      teacherFeedback:
        autoGradedCount > 0
          ? `${feedback} (${isAr ? "تم تصحيح" : "Auto-graded"} ${correctAutoCount}/${autoGradedCount} ${isAr ? "موضوعياً" : "objective items"})`
          : feedback,
      submittedAt: new Date().toISOString(),
    } as StudentQuizSubmission;

    saveSubmissionLocally(submission);
    setSubmissionResult(submission);
    setIsSubmitting(false);
  };

  const handleSelectOption = (qIdx: number, option: string) => {
    setUserAnswers((prev) => ({
      ...prev,
      [qIdx]: option,
    }));
  };

  const handleCreateQuickQuiz = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newQuestionText.trim() || !newOptionA.trim() || !newOptionB.trim()) {
      return;
    }

    const correctAnswer = newCorrectOption === "A" ? newOptionA.trim() : newOptionB.trim();
    const quiz: OnlineQuiz = {
      id: `quiz_${Date.now()}`,
      title: newTitle.trim(),
      grade: newGrade,
      subject: "اللغة العربية",
      classroomName: newClassName.trim() || "الفصل الدراسي",
      durationMinutes: 10,
      questions: [
        {
          questionText: newQuestionText.trim(),
          type: "mcq",
          options: [newOptionA.trim(), newOptionB.trim()],
          correctAnswer,
          points: 5,
        },
      ],
    } as unknown as OnlineQuiz;

    const updated = [quiz, ...readQuizzes()];
    writeQuizzes(updated);
    setQuizzes(updated);
    setShowCreateQuiz(false);
    setNewTitle("");
    setNewQuestionText("");
    setNewOptionA("");
    setNewOptionB("");
  };

  const handleExportQuizzes = () => {
    const data = readQuizzes();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `quizzes-backup-${new Date().toISOString().split("T")[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportQuizzes = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || "[]"));
        if (!Array.isArray(parsed)) {
          alert(isAr ? "صيغة ملف الاختبارات غير صالحة" : "Invalid quizzes JSON");
          return;
        }
        writeQuizzes(parsed);
        setQuizzes(parsed);
      } catch {
        alert(isAr ? "تعذر قراءة ملف JSON" : "Failed to read JSON");
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s < 10 ? "0" : ""}${s}`;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-[#1A365D] to-[#122846] text-white p-6 rounded-2xl border-b-4 border-[#C5A021] shadow-md flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-[#C5A021] text-[#1A365D] rounded-xl flex items-center justify-center font-bold shadow-md">
            <FileCheck2 className="w-7 h-7" />
          </div>
          <div>
            <h2 className="text-xl font-bold font-serif text-[#C5A021]">
              {isAr ? "بوابة الاختبارات الإلكترونية والتصحيح الآلي" : "Online Student Quizzes"}
            </h2>
            <p className="text-xs text-slate-300 mt-1">
              {isAr
                ? "وضع التخزين المحلي مفعل: حل الاختبارات، التصحيح الفوري، وحفظ النتائج على الجهاز"
                : "Local storage active: timed quizzes, instant grading & saved results"}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!activeQuiz && !submissionResult && userRole === "teacher" && (
            <>
              <button
                type="button"
                onClick={() => setShowCreateQuiz(true)}
                className="px-3 py-2 rounded-lg text-xs font-bold text-[#1A365D] bg-[#C5A021] hover:bg-amber-400 flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>{isAr ? "إضافة اختبار سريع" : "Add Quiz"}</span>
              </button>
              <button
                type="button"
                onClick={handleExportQuizzes}
                className="px-3 py-2 rounded-lg text-xs font-bold text-white bg-white/10 hover:bg-white/20 border border-white/20 flex items-center gap-1 cursor-pointer"
              >
                <Download className="w-4 h-4 text-[#C5A021]" />
                <span>{isAr ? "تصدير" : "Export"}</span>
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-3 py-2 rounded-lg text-xs font-bold text-white bg-white/10 hover:bg-white/20 border border-white/20 flex items-center gap-1 cursor-pointer"
              >
                <Upload className="w-4 h-4 text-emerald-300" />
                <span>{isAr ? "استيراد" : "Import"}</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json"
                onChange={handleImportQuizzes}
                className="hidden"
              />
            </>
          )}

          {activeQuiz && !submissionResult && (
            <div className="bg-[#122846] px-4 py-2 rounded-xl border border-amber-400 flex items-center gap-2 font-mono text-amber-300 font-bold text-sm">
              <Clock className="w-4 h-4 text-amber-400 animate-pulse" />
              <span>{isAr ? "الوقت المتبقي:" : "Time Left:"}</span>
              <span>{formatTime(timeLeft)}</span>
            </div>
          )}
        </div>
      </div>

      {/* Mode 1: Quiz In-Progress Screen */}
      {activeQuiz && !submissionResult && (
        <div className="bg-white rounded-2xl border-2 border-[#C5A021] p-6 shadow-lg space-y-6">
          <div className="flex items-center justify-between border-b pb-4">
            <div>
              <span className="bg-[#1A365D] text-white text-[10px] px-2.5 py-1 rounded font-bold font-mono">
                {activeQuiz.grade} | {activeQuiz.subject}
              </span>
              <h3 className="text-lg font-bold font-serif text-[#1A365D] mt-2">
                {activeQuiz.title}
              </h3>
            </div>

            <div className="text-end">
              <span className="text-xs text-slate-500 font-mono">
                {isAr ? "عدد الأسئلة:" : "Questions:"} {activeQuiz.questions.length}
              </span>
            </div>
          </div>

          <div className="space-y-6">
            {activeQuiz.questions.map((q: any, idx: number) => {
              const selectedAns = userAnswers[idx];
              return (
                <div
                  key={idx}
                  className="p-5 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3"
                >
                  <div className="flex items-start gap-2">
                    <span className="bg-[#1A365D] text-white w-6 h-6 rounded-full flex items-center justify-center font-bold text-xs flex-shrink-0 font-mono">
                      {idx + 1}
                    </span>
                    <p className="font-bold text-sm text-[#1A365D] font-serif leading-relaxed">
                      {q.questionText}
                    </p>
                  </div>

                  {q.type === "mcq" && q.options && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2">
                      {q.options.map((opt: string, oIdx: number) => (
                        <button
                          key={oIdx}
                          type="button"
                          onClick={() => handleSelectOption(idx, opt)}
                          className={`p-3 rounded-lg text-xs font-serif text-start border transition-all cursor-pointer flex items-center justify-between ${
                            selectedAns === opt
                              ? "bg-[#1A365D] text-white border-[#1A365D] font-bold shadow-sm"
                              : "bg-white text-slate-700 border-slate-300 hover:border-slate-400"
                          }`}
                        >
                          <span>{opt}</span>
                          {selectedAns === opt && <Check className="w-4 h-4 text-[#C5A021]" />}
                        </button>
                      ))}
                    </div>
                  )}

                  {q.type === "true_false" && (
                    <div className="flex items-center gap-3 pt-2">
                      {["صحيح", "خطأ"].map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => handleSelectOption(idx, opt)}
                          className={`px-6 py-2.5 rounded-lg text-xs font-bold font-serif border transition-all cursor-pointer flex items-center gap-2 ${
                            selectedAns === opt
                              ? "bg-[#1A365D] text-white border-[#1A365D] shadow-sm"
                              : "bg-white text-slate-700 border-slate-300 hover:border-slate-400"
                          }`}
                        >
                          <span>{opt}</span>
                          {selectedAns === opt && <Check className="w-4 h-4 text-[#C5A021]" />}
                        </button>
                      ))}
                    </div>
                  )}

                  {q.type === "essay" && (
                    <div className="pt-2">
                      <textarea
                        rows={2}
                        value={userAnswers[idx] || ""}
                        onChange={(e) => handleSelectOption(idx, e.target.value)}
                        placeholder={isAr ? "اكتب إجابتك هنا بدقة..." : "Write answer here..."}
                        className="w-full bg-white border border-slate-300 rounded-lg p-2.5 text-xs text-[#1A365D]"
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="pt-4 border-t flex justify-between items-center">
            <button
              onClick={() => setActiveQuiz(null)}
              className="px-4 py-2 rounded-lg text-xs text-slate-600 bg-slate-100 hover:bg-slate-200"
            >
              {isAr ? "إلغاء والعودة" : "Cancel"}
            </button>

            <button
              onClick={handleSubmitQuiz}
              disabled={isSubmitting}
              className="px-6 py-2.5 rounded-lg text-xs font-bold text-[#1A365D] bg-[#C5A021] hover:bg-amber-400 flex items-center gap-2 shadow-md cursor-pointer transition-all"
            >
              <Send className="w-4 h-4" />
              <span>{isAr ? "تسليم الاختبار وتأكيد الإجابات" : "Submit Quiz"}</span>
            </button>
          </div>
        </div>
      )}

      {/* Mode 2: Submission Result View */}
      {submissionResult && (
        <div className="bg-white rounded-2xl border-2 border-emerald-500 p-8 shadow-xl space-y-6 text-center">
          <div className="w-16 h-16 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center mx-auto shadow-md">
            <Award className="w-10 h-10" />
          </div>

          <div className="space-y-2">
            <h3 className="text-xl font-bold font-serif text-[#1A365D]">
              {isAr ? "تم تسليم الاختبار وتصحيحه محلياً!" : "Quiz Submitted & Graded Locally!"}
            </h3>
            <p className="text-xs text-slate-600 font-serif">
              {isAr ? "النتيجة الإجمالية للطالب:" : "Student Score:"}{" "}
              <span className="font-bold text-[#1A365D]">{submissionResult.studentName}</span>
            </p>
          </div>

          <div className="bg-emerald-50 p-6 rounded-2xl border border-emerald-200 inline-block min-w-[280px]">
            <div className="text-4xl font-extrabold font-mono text-emerald-800">
              {submissionResult.score} / {submissionResult.totalPoints}
            </div>
            <div className="text-sm font-bold font-mono text-emerald-600 mt-1">
              النسبة المئوية: {submissionResult.percentage}%
            </div>
          </div>

          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-start space-y-2">
            <h4 className="font-bold text-xs text-[#1A365D] flex items-center gap-1.5 font-serif">
              <Sparkles className="w-4 h-4 text-[#C5A021]" />
              <span>{isAr ? "تقييم وتوجيه المعلم:" : "Feedback:"}</span>
            </h4>
            <p className="text-xs text-slate-700 leading-relaxed font-serif">
              {submissionResult.teacherFeedback}
            </p>
          </div>

          <div className="pt-4">
            <button
              onClick={() => {
                setActiveQuiz(null);
                setSubmissionResult(null);
              }}
              className="px-6 py-2.5 rounded-lg text-xs font-bold text-white bg-[#1A365D] hover:bg-[#122846] cursor-pointer"
            >
              {isAr ? "العودة لقائمة الاختبارات المتاحة" : "Back to Quizzes"}
            </button>
          </div>
        </div>
      )}

      {/* Mode 3: Published Quizzes List */}
      {!activeQuiz && !submissionResult && (
        <div className="space-y-4">
          <h3 className="text-base font-bold font-serif text-[#1A365D] flex items-center gap-2">
            <HelpCircle className="w-5 h-5 text-[#C5A021]" />
            <span>{isAr ? "الاختبارات النشطة المتاحة للحل:" : "Available Quizzes:"}</span>
          </h3>

          {quizzes.length === 0 ? (
            <div className="bg-white p-12 text-center rounded-2xl border border-slate-200 text-slate-500">
              <FileCheck2 className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <p className="font-bold text-sm text-[#1A365D]">
                {isAr ? "لا توجد اختبارات إلكترونية منشورة حالياً." : "No active quizzes."}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {quizzes.map((q) => (
                <div
                  key={q.id}
                  className="bg-white p-5 rounded-2xl border border-slate-200 hover:border-[#C5A021] shadow-sm hover:shadow-md transition-all space-y-4 flex flex-col justify-between"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="bg-[#1A365D] text-white text-[10px] px-2 py-0.5 rounded font-bold font-mono">
                        {q.grade}
                      </span>
                      <span className="text-[11px] text-slate-500 font-mono flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-amber-600" />
                        {q.durationMinutes} {isAr ? "دقيقة" : "mins"}
                      </span>
                    </div>

                    <h4 className="font-bold text-base text-[#1A365D] font-serif leading-snug">
                      {q.title}
                    </h4>

                    <p className="text-xs text-slate-600">
                      {isAr ? "الفصل المستهدف:" : "Target Class:"}{" "}
                      <span className="font-bold">{q.classroomName}</span> |{" "}
                      {isAr ? "عدد الأسئلة:" : "Questions:"} {q.questions.length}
                    </p>
                  </div>

                  <button
                    onClick={() => handleStartQuiz(q)}
                    className="w-full py-2.5 bg-[#1A365D] hover:bg-[#122846] text-[#C5A021] font-bold rounded-xl text-xs flex items-center justify-center gap-2 cursor-pointer shadow-sm transition-all"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>{isAr ? "بدء الاختبار الآن" : "Start Quiz"}</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Quick Local Quiz Modal */}
      {showCreateQuiz && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="bg-white rounded-2xl border-2 border-[#C5A021] w-full max-w-md p-6 space-y-4">
            <h3 className="font-bold text-base text-[#1A365D] font-serif border-b pb-2">
              {isAr ? "إضافة اختبار إلكتروني محلي" : "Add Local Quiz"}
            </h3>
            <form onSubmit={handleCreateQuickQuiz} className="space-y-3 text-xs">
              <input
                type="text"
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder={isAr ? "عنوان الاختبار" : "Quiz title"}
                className="w-full bg-[#F8FAFC] border p-2 rounded-lg"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={newGrade}
                  onChange={(e) => setNewGrade(e.target.value)}
                  className="w-full bg-[#F8FAFC] border p-2 rounded-lg"
                />
                <input
                  type="text"
                  value={newClassName}
                  onChange={(e) => setNewClassName(e.target.value)}
                  className="w-full bg-[#F8FAFC] border p-2 rounded-lg"
                />
              </div>
              <textarea
                rows={2}
                required
                value={newQuestionText}
                onChange={(e) => setNewQuestionText(e.target.value)}
                placeholder={isAr ? "نص السؤال" : "Question text"}
                className="w-full bg-[#F8FAFC] border p-2 rounded-lg"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  required
                  value={newOptionA}
                  onChange={(e) => setNewOptionA(e.target.value)}
                  placeholder={isAr ? "الخيار الأول" : "Option A"}
                  className="w-full bg-[#F8FAFC] border p-2 rounded-lg"
                />
                <input
                  type="text"
                  required
                  value={newOptionB}
                  onChange={(e) => setNewOptionB(e.target.value)}
                  placeholder={isAr ? "الخيار الثاني" : "Option B"}
                  className="w-full bg-[#F8FAFC] border p-2 rounded-lg"
                />
              </div>
              <select
                value={newCorrectOption}
                onChange={(e) => setNewCorrectOption(e.target.value as "A" | "B")}
                className="w-full bg-[#F8FAFC] border p-2 rounded-lg"
              >
                <option value="A">{isAr ? "الإجابة الصحيحة: الخيار الأول" : "Correct: Option A"}</option>
                <option value="B">{isAr ? "الإجابة الصحيحة: الخيار الثاني" : "Correct: Option B"}</option>
              </select>
              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowCreateQuiz(false)}
                  className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-600"
                >
                  {isAr ? "إلغاء" : "Cancel"}
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-[#1A365D] text-white font-bold"
                >
                  {isAr ? "حفظ الاختبار" : "Save Quiz"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
