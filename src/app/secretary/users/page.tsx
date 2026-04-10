"use client";

import { useState, useEffect, useMemo } from "react";
import { Download, Upload, Search, ChevronUp, ChevronDown, UserSquare, GraduationCap, XCircle } from "lucide-react";
import { uploadExcelAction, getUsersAction } from "@/app/actions/user";
import { useRouter } from "next/navigation";

// 这里彻底拔除了 XLSX 库的前端引入关系，所以不会引起任何 F12 里的 CSP 报错警告！

type UserData = {
  id: string;
  username: string;
  name: string;
  role: string;
  groupNo: number | null;
  className: string | null;
};

export default function UsersManagementPage() {
  const router = useRouter();
  
  const [isUploading, setIsUploading] = useState(false);
  const [toast, setToast] = useState<{msg: string, type: 'success'|'error'} | null>(null);
  
  const [users, setUsers] = useState<UserData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  
  const [activeTab, setActiveTab] = useState<"STUDENT" | "TUTOR">("STUDENT");
  const [searchTerm, setSearchTerm] = useState("");
  const [sortConfig, setSortConfig] = useState<{ key: keyof UserData; direction: "asc" | "desc" } | null>(null);

  const fetchUsers = async () => {
    setIsLoading(true);
    const res = await getUsersAction();
    if (res.success && res.data) {
      setUsers(res.data);
    }
    setIsLoading(false);
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  // 根据目前的活跃 Tab 动态生成对应角色专属的 CSV 模板文件
  const downloadTemplate = () => {
    let csvContent = "";
    let fileName = "";
    
    if (activeTab === "STUDENT") {
      csvContent = "\uFEFF账号,姓名,组号,班级\n2026001,学生张三,1,临床本硕一班\n2026002,学生李四,1,临床本硕一班\n2026003,学生王五,2,法医二班";
      fileName = "PBL系统_学生导入模板.csv";
    } else {
      csvContent = "\uFEFF账号,姓名,组号\nT001,王导师,1\nT002,李导师,2\nT003,赵主治,3";
      fileName = "PBL系统_导师导入模板.csv";
    }

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', fileName);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // 根据目前的活跃 Tab 传不同隐含 Role 属性的值
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      // 传递前端意图，告知服务器现在导入的是哪类人员
      formData.append("intendedRole", activeTab);
      
      const res = await uploadExcelAction(formData);

      if (res.success) {
        setToast({ msg: res.message + " (由于后台分流匹配，刷新界面检查数据是否映射落入该分类)", type: "success" });
        fetchUsers(); 
      } else {
        setToast({ msg: res.message, type: "error" });
      }
    } catch (err) {
      setToast({ msg: "网络传输中断", type: "error" });
    } finally {
      setIsUploading(false);
      // 清空 input
      if (e.target) e.target.value = "";
    }
  };

  // 功能区排序检索代码不变
  const handleSort = (key: keyof UserData) => {
    let direction: "asc" | "desc" = "asc";
    if (sortConfig && sortConfig.key === key && sortConfig.direction === "asc") {
      direction = "desc";
    }
    setSortConfig({ key, direction });
  };

  const displayedUsers = useMemo(() => {
    let filtered = users.filter((u) => u.role === activeTab);
    
    if (searchTerm) {
      filtered = filtered.filter(u => 
        u.name.includes(searchTerm) || 
        u.username.includes(searchTerm) || 
        (u.className || "").includes(searchTerm)
      );
    }

    if (sortConfig !== null) {
      filtered.sort((a, b) => {
        const valA = a[sortConfig.key] === null ? "" : a[sortConfig.key]!;
        const valB = b[sortConfig.key] === null ? "" : b[sortConfig.key]!;

        if (valA < valB) return sortConfig.direction === "asc" ? -1 : 1;
        if (valA > valB) return sortConfig.direction === "asc" ? 1 : -1;
        return 0;
      });
    }

    return filtered;
  }, [users, activeTab, searchTerm, sortConfig]);

  const renderSortIcon = (columnKey: keyof UserData) => {
    if (sortConfig?.key !== columnKey) return <ChevronDown className="w-4 h-4 ml-1 opacity-20 group-hover:opacity-100 transition-opacity" />;
    return sortConfig.direction === "asc" 
      ? <ChevronUp className="w-4 h-4 ml-1 text-blue-600" /> 
      : <ChevronDown className="w-4 h-4 ml-1 text-blue-600" />;
  };

  return (
    <div className="space-y-6">
      {/* Toast 提示框 */}
      {toast && (
        <div className={`fixed top-6 right-6 z-50 flex items-center p-4 rounded-xl shadow-2xl transition-all animate-bounce \${toast.type === 'success' ? 'bg-green-100 text-green-800 border border-green-200' : 'bg-red-100 text-red-800 border border-red-200'}`}>
          <span className="font-bold">{toast.msg}</span>
          <button onClick={() => setToast(null)} className="ml-4 opacity-50 hover:opacity-100">
            <XCircle className="w-5 h-5"/>
          </button>
        </div>
      )}

      {/* 顶部标签切换栏，放在最上面用于定级整个页面的上下文 */}
      <div className="flex bg-gray-100 p-1.5 rounded-2xl w-full max-w-sm ml-auto mr-auto sm:ml-0 md:w-auto shadow-inner">
        <button 
          onClick={() => { setActiveTab("STUDENT"); setSearchTerm(""); }}
          className={`flex-1 flex justify-center items-center px-6 py-3 rounded-xl text-sm font-black transition-all duration-300 \${activeTab === 'STUDENT' ? 'bg-white text-blue-600 shadow-md transform scale-100' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-200/50 scale-95'}`}
        >
          <GraduationCap className="w-5 h-5 mr-2"/>
          学生阵营
        </button>
        <button 
          onClick={() => { setActiveTab("TUTOR"); setSearchTerm(""); }}
          className={`flex-1 flex justify-center items-center px-6 py-3 rounded-xl text-sm font-black transition-all duration-300 \${activeTab === 'TUTOR' ? 'bg-white text-purple-600 shadow-md transform scale-100' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-200/50 scale-95'}`}
        >
          <UserSquare className="w-5 h-5 mr-2"/>
          导师(Tutor)阵营
        </button>
      </div>

      <header className={`p-6 rounded-3xl shadow-sm border flex flex-col md:flex-row justify-between items-start md:items-center gap-4 transition-colors duration-500 \${activeTab === 'STUDENT' ? 'bg-blue-50/30 border-blue-100' : 'bg-purple-50/30 border-purple-100'}`}>
        <div>
          <h1 className="text-2xl font-black text-gray-900 tracking-tight">
            批量导入{activeTab === 'STUDENT' ? '【学生】' : '【导师】'}数据
          </h1>
          <p className="text-gray-500 mt-1 text-sm font-medium">
            {activeTab === 'STUDENT' 
              ? '构建属于该组号的基层学生池，系统需要姓名、班级和所绑定的组号。' 
              : '为各个无头的组分配掌舵人，导师与学生通过唯一的【组号】暗号进行结队。'
            }
          </p>
        </div>
        
        <div className="flex gap-3">
          <button 
            onClick={downloadTemplate}
            className="flex items-center px-4 py-2.5 bg-white hover:bg-gray-50 border shadow-sm text-gray-700 text-sm font-bold rounded-xl transition-all"
          >
            <Download className="w-4 h-4 mr-2" />
            获取{activeTab === 'STUDENT' ? '学生' : '导师'}模板
          </button>
          
          <label className={`relative inline-flex items-center px-5 py-2.5 text-white text-sm font-bold rounded-xl shadow-lg cursor-pointer transition-all active:scale-95 \${activeTab === 'STUDENT' ? 'bg-blue-600 shadow-blue-200 hover:bg-blue-500' : 'bg-purple-600 shadow-purple-200 hover:bg-purple-500'}`}>
            {isUploading ? (
              <span className="flex items-center animate-pulse">处理中...</span>
            ) : (
              <span className="flex items-center">
                <Upload className="w-4 h-4 mr-2" />
                就往这传{activeTab === 'STUDENT' ? '学生表' : '导师表'}
              </span>
            )}
            <input 
              type="file" 
              accept=".xlsx,.xls,.csv" 
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              onChange={handleFileUpload}
              disabled={isUploading}
            />
          </label>
        </div>
      </header>

      {/* 核心数据展板 */}
      <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden flex flex-col">
        {/* 工具栏: 搜索 */}
        <div className="flex justify-end bg-gray-50/50 p-4 border-b border-gray-100">
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input 
              type="text" 
              placeholder={`在\${activeTab === 'STUDENT' ? '学生' : '导师'}库找人...`} 
              className="w-full pl-9 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:border-transparent transition-all"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        {/* 表格区 */}
        <div className="overflow-x-auto min-h-[400px]">
          {isLoading ? (
            <div className={`flex justify-center items-center h-64 font-bold animate-pulse \${activeTab === 'STUDENT' ? 'text-blue-400' : 'text-purple-400'}`}>数据装载中...</div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-100">
                  <th className="font-semibold text-gray-500 text-xs uppercase tracking-wider px-6 py-4 cursor-pointer group" onClick={() => handleSort('username')}>
                    <div className="flex items-center">登录账号/学工号 {renderSortIcon('username')}</div>
                  </th>
                  <th className="font-semibold text-gray-500 text-xs uppercase tracking-wider px-6 py-4 cursor-pointer group" onClick={() => handleSort('name')}>
                    <div className="flex items-center">真实姓名 {renderSortIcon('name')}</div>
                  </th>
                  {activeTab === "STUDENT" && (
                    <th className="font-semibold text-gray-500 text-xs uppercase tracking-wider px-6 py-4 cursor-pointer group" onClick={() => handleSort('className')}>
                      <div className="flex items-center">行政班级 {renderSortIcon('className')}</div>
                    </th>
                  )}
                  <th className="font-semibold text-gray-500 text-xs uppercase tracking-wider px-6 py-4 cursor-pointer group" onClick={() => handleSort('groupNo')}>
                    <div className="flex items-center">PBL羁绊组号 {renderSortIcon('groupNo')}</div>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {displayedUsers.length > 0 ? (
                  displayedUsers.map((user) => (
                    <tr key={user.id} className="hover:bg-gray-50/80 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-white text-xs mr-3 \${activeTab === 'STUDENT' ? 'bg-gradient-to-br from-blue-400 to-blue-600 shadow-blue-200' : 'bg-gradient-to-br from-purple-400 to-purple-600 shadow-purple-200'} shadow-md`}>
                            {user.name.charAt(0)}
                          </div>
                          <span className="font-mono text-gray-700 text-sm font-medium">{user.username}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="font-bold text-gray-900">{user.name}</span>
                      </td>
                      {activeTab === "STUDENT" && (
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className="text-gray-600 text-sm font-medium">
                            {user.className ? user.className : <span className="text-gray-300 italic font-normal">--</span>}
                          </span>
                        </td>
                      )}
                      <td className="px-6 py-4 whitespace-nowrap">
                        {user.groupNo ? (
                          <span className={`px-3 py-1.5 rounded-lg text-xs font-black shadow-sm border \${activeTab === 'STUDENT' ? 'bg-blue-50 text-blue-700 border-blue-100' : 'bg-purple-50 text-purple-700 border-purple-100'}`}>
                            PBL {user.groupNo} 组
                          </span>
                        ) : (
                          <span className="text-gray-300 text-xs tracking-widest font-bold">无编制</span>
                        )}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={4} className="py-24 text-center">
                      <div className="flex flex-col items-center justify-center text-gray-400">
                        {activeTab === 'STUDENT' ?
                            <GraduationCap className="w-16 h-16 mb-4 opacity-20 text-blue-600" /> :
                            <UserSquare className="w-16 h-16 mb-4 opacity-20 text-purple-600" />
                        }
                        <p className="font-medium text-gray-500">此阵营空空如也！</p>
                        <p className="text-sm mt-1">下载模板 -&gt; 粘贴名单 -&gt; 一键上传</p>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>
        
        {/* 底部分页信息条 */}
        <div className="bg-gray-50 border-t border-gray-100 px-6 py-4 flex justify-between items-center shadow-inner">
          <span className="text-xs text-gray-500 font-bold uppercase tracking-widest">统计概览 / TOTAL RECORD</span>
          <span className={`px-4 py-1.5 rounded-lg text-xs font-black \${activeTab === 'STUDENT' ? 'bg-blue-100 text-blue-700' : 'bg-purple-100 text-purple-700'}`}>
            \${activeTab === 'STUDENT' ? '共在库学生' : '共任命导师'} \${displayedUsers.length} 位
          </span>
        </div>
      </div>
    </div>
  );
}
