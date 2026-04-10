import { prisma } from "@/lib/prisma";

// 这使得页面默认不缓存，保证看板数据绝对实时
export const dynamic = 'force-dynamic'

export default async function SecretaryDashboard() {
  // 服务端组件直接拉取数据库状态
  const userCount = await prisma.user.count();
  const studentCount = await prisma.user.count({ where: { role: 'STUDENT' } });
  const tutorCount = await prisma.user.count({ where: { role: 'TUTOR' } });
  
  const caseCount = await prisma.pblCase.count();
  const recentPushes = await prisma.pushRecord.findMany({
    take: 5,
    orderBy: { pushedAt: 'desc'},
    include: { case: true }
  });

  return (
    <div className="space-y-6">
      <header className="mb-8">
        <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">秘书数据看板</h1>
        <p className="text-gray-500 mt-2 text-sm">欢迎来到全局控制台，这是目前系统的运行概况。</p>
      </header>

      {/* 数据大卡片区域 */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 flex flex-col">
          <div className="flex items-center justify-between">
            <h3 className="text-gray-500 text-sm font-medium">总入驻学生</h3>
            <span className="p-2 bg-blue-50 rounded-lg text-blue-600">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
              </svg>
            </span>
          </div>
          <p className="text-4xl font-black text-gray-800 mt-4">{studentCount}</p>
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 flex flex-col">
          <div className="flex items-center justify-between">
            <h3 className="text-gray-500 text-sm font-medium">活跃 Tutor</h3>
            <span className="p-2 bg-purple-50 rounded-lg text-purple-600">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
            </span>
          </div>
          <p className="text-4xl font-black text-gray-800 mt-4">{tutorCount}</p>
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 flex flex-col">
          <div className="flex items-center justify-between">
            <h3 className="text-gray-500 text-sm font-medium">已上线案例库</h3>
            <span className="p-2 bg-pink-50 rounded-lg text-pink-600">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
              </svg>
            </span>
          </div>
          <p className="text-4xl font-black text-gray-800 mt-4">{caseCount}</p>
        </div>
      </div>

      {/* 最新动态流 */}
      <div className="mt-8 bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="px-6 py-5 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
          <h2 className="text-lg font-bold text-gray-800">全网实时推送记录</h2>
        </div>
        <div className="p-6">
          {recentPushes.length === 0 ? (
            <div className="text-center py-10">
              <p className="text-gray-400 text-sm">暂无推送动态，请先从名单中心录入人员并在底库建立案例。</p>
            </div>
          ) : (
            <ul className="space-y-4">
              {recentPushes.map((push) => (
                <li key={push.id} className="flex items-start">
                  <div className="flex-shrink-0 w-2 h-2 mt-2 rounded-full bg-blue-500"></div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-800">
                      Tutor <span className="text-blue-600 font-bold">{push.pushedBy}</span> 向 <span className="font-bold underline decoration-blue-200">第 {push.groupNo} 组</span> 推送了情境资料：
                      <span className="font-mono bg-amber-100 text-amber-800 px-2 py-0.5 rounded ml-2">{push.type}</span>
                    </p>
                    <p className="text-xs text-gray-400 mt-1">
                      涉及案例：{push.case.title} • {new Date(push.pushedAt).toLocaleString()}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
