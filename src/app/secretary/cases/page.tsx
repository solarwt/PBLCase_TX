"use client";

import { useState, useEffect } from "react";
import { Plus, BookOpen, FileText, XCircle, FilePlus, Layers, CheckCircle } from "lucide-react";
import { createCaseAction, getCasesAction } from "@/app/actions/cases";

const DOC_TYPES = [
  { key: "TEACHER", label: "👨‍🏫 教师全版 (TUTOR)", desc: "包含教学指引" },
  { key: "SCENE_1", label: "🎬 第一幕情境 (SCENE 1)", desc: "第一天的推演病历" },
  { key: "SCENE_2", label: "🎬 第二幕情境 (SCENE 2)", desc: "化验与第一轮进展" },
  { key: "SCENE_3", label: "🎬 第三幕情境 (SCENE 3)", desc: "疑难与急救展开" },
  { key: "SCENE_4", label: "🎬 第四幕情境 (SCENE 4)", desc: "结算与最终预后" },
];

export default function CasesManagementPage() {
  const [cases, setCases] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  
  // 弹窗与表单状态
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [toast, setToast] = useState<{msg: string, type: 'success'|'error'} | null>(null);

  const fetchCases = async () => {
    setIsLoading(true);
    const res = await getCasesAction();
    if (res.success && res.data) {
      setCases(res.data);
    }
    setIsLoading(false);
  };

  useEffect(() => {
    fetchCases();
  }, []);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    // 原生利用 FormData 获取包含文件在内的整个表单
    const formData = new FormData(e.currentTarget);
    const res = await createCaseAction(formData);

    if (res.success) {
      setToast({ msg: res.message, type: "success" });
      setIsModalOpen(false);
      fetchCases();
    } else {
      setToast({ msg: res.message, type: "error" });
    }
    setIsSubmitting(false);
  };

  return (
    <div className="space-y-6">
      {/* Toast */}
      {toast && (
        <div className={`fixed top-6 right-6 z-50 flex items-center p-4 rounded-xl shadow-2xl transition-all animate-bounce \${toast.type === 'success' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
          <span className="font-bold">{toast.msg}</span>
          <button onClick={() => setToast(null)} className="ml-4 opacity-50 hover:opacity-100">
            <XCircle className="w-5 h-5"/>
          </button>
        </div>
      )}

      {/* 头部区 */}
      <header className="p-6 bg-gradient-to-r from-indigo-50 to-white rounded-3xl shadow-sm border border-indigo-100 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-black text-indigo-900 tracking-tight flex items-center">
            <BookOpen className="w-7 h-7 mr-3 text-indigo-600" />
            PBL 案例引擎中枢
          </h1>
          <p className="text-gray-500 mt-2 text-sm font-medium">全校所有的 PBL 剧本库均在此构建。必须准备好教师版及四个小幕。</p>
        </div>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="px-6 py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl shadow-lg shadow-indigo-200 transition-all flex items-center active:scale-95"
        >
          <Plus className="w-5 h-5 mr-1" />装载新 PBL 剧本
        </button>
      </header>

      {/* 案例卡片列表展示区 */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {isLoading ? (
          <div className="col-span-full h-32 flex justify-center items-center font-bold text-indigo-400 animate-pulse">案例库加载中...</div>
        ) : cases.length > 0 ? (
          cases.map(c => (
            <div key={c.id} className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 hover:shadow-xl transition-shadow group relative overflow-hidden">
              <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-50 rounded-bl-[100px] -z-10 group-hover:scale-110 transition-transform"></div>
              <h3 className="text-xl font-bold text-gray-800 line-clamp-1">{c.title}</h3>
              <p className="text-sm text-gray-500 mt-2 line-clamp-2 h-10">{c.description || "无额外剧情描述..."}</p>
              
              <div className="mt-5 space-y-2 relative z-10">
                <div className="text-xs font-bold text-indigo-400 uppercase tracking-widest mb-3 border-b pb-2">已挂载文档 (\${c.documents.length}/5)</div>
                {['TEACHER', 'SCENE_1', 'SCENE_2', 'SCENE_3', 'SCENE_4'].map(typeKey => {
                  const doc = c.documents.find((d: any) => d.type === typeKey);
                  return (
                    <div key={typeKey} className="flex justify-between items-center text-sm bg-gray-50 p-2 rounded-lg">
                      <span className="font-medium text-gray-700 flex items-center">
                        \${doc ? <CheckCircle className="w-4 h-4 text-green-500 mr-2"/> : <XCircle className="w-4 h-4 text-gray-300 mr-2"/>} 
                        \${DOC_TYPES.find(d => d.key === typeKey)?.label.split(" ")[1]}
                      </span>
                      {doc ? (
                        <a href={doc.fileUrl} target="_blank" className="text-indigo-500 text-xs font-bold hover:underline">预览</a>
                      ) : (
                        <span className="text-xs text-gray-300">缺漏</span>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          ))
        ) : (
          <div className="col-span-full py-24 text-center">
            <Layers className="w-16 h-16 mb-4 opacity-20 text-indigo-600 mx-auto" />
            <p className="font-medium text-gray-500 text-lg">武库空空如也！</p>
            <p className="text-sm mt-1 text-gray-400">点击右上角，挂载你的第一套 PBL 剧本档案！</p>
          </div>
        )}
      </div>

      {/* 弹窗遮罩与本体 */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-gray-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-2xl rounded-[32px] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-6 border-b bg-gray-50/50 flex justify-between items-center shrink-0">
              <h2 className="text-2xl font-black text-gray-800">装载新剧本</h2>
              <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-gray-200 rounded-full transition"><XCircle className="w-6 h-6 text-gray-500"/></button>
            </div>
            
            <div className="p-8 overflow-y-auto w-full">
              <form id="caseForm" onSubmit={handleSubmit} className="space-y-6">
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1">案例核心代号 (案名) <span className="text-red-500">*</span></label>
                  <input required name="title" type="text" className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500" placeholder="例如: 呼吸科 - 李建国胸闷气短疑云" />
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1">背景线索简述 (选填)</label>
                  <textarea name="description" rows={2} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500" placeholder="对该案的简单批注，例如大模型AI介入方案、重点考核疾病等..." />
                </div>
                
                <div className="pt-4 border-t">
                  <h3 className="text-sm font-bold text-gray-700 mb-4 flex items-center">
                    <FilePlus className="w-4 h-4 mr-2" />剧本文档列阵装载 (全支持 PDF / DOCX)
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {DOC_TYPES.map((type) => (
                      <div key={type.key} className="bg-gray-50 border border-gray-200 p-3 rounded-xl hover:border-indigo-300 transition-colors">
                        <label className="block text-xs font-bold text-gray-800 mb-1">{type.label}</label>
                        <p className="text-[10px] text-gray-400 mb-2">{type.desc}</p>
                        <input type="file" name={`file_\${type.key}`} accept=".pdf,.doc,.docx" className="text-xs text-gray-600 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100" />
                      </div>
                    ))}
                  </div>
                </div>
              </form>
            </div>
            
            <div className="p-6 border-t bg-gray-50 shrink-0 flex justify-end gap-3">
              <button type="button" onClick={() => setIsModalOpen(false)} className="px-6 py-2.5 bg-white border font-bold text-gray-600 rounded-xl hover:bg-gray-100 transition">战术撤退</button>
              <button type="submit" form="caseForm" disabled={isSubmitting} className="px-6 py-2.5 bg-indigo-600 font-bold text-white rounded-xl shadow-lg shadow-indigo-200 hover:bg-indigo-500 transition disabled:opacity-50">
                {isSubmitting ? '剧本重载构建中...' : '确认部署装载!'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
