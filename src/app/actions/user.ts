"use server"

import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";

// ====== 获取用户列表 ======
export async function getUsersAction() {
  try {
    const users = await prisma.user.findMany({
      orderBy: [
        { role: 'asc' },
        { groupNo: 'asc' }
      ]
    });
    // 隐藏密码返回
    return {
      success: true,
      data: users.map(u => ({
        id: u.id,
        username: u.username,
        name: u.name,
        role: u.role,
        groupNo: u.groupNo,
        className: u.className,
        createdAt: u.createdAt
      }))
    };
  } catch (error: any) {
    return { success: false, message: error.message };
  }
}

import * as XLSX from "xlsx";

// ====== 处理带文件的直接上传 ======
export async function uploadExcelAction(formData: FormData) {
  try {
    const file = formData.get("file") as File;
    const intendedRole = formData.get("intendedRole") as string;
    if (!file) return { success: false, message: "未找到上传的文件" };

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    
    // 我们在这个纯净的后端环境解析，不用 eval 也不受浏览器 CSP 限制！
    const workbook = XLSX.read(buffer, { type: "buffer" });
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const jsonData = XLSX.utils.sheet_to_json(worksheet);

    const pureData = JSON.parse(JSON.stringify(jsonData));
    
    // 如果表格里没带角色，强制加上你点的哪个 Tab 的角色
    const mappedData = pureData.map((row: any) => {
      row.角色 = row.角色 || intendedRole;
      return row;
    });
    
    return await importUsersAction(mappedData);
  } catch (error: any) {
    return { success: false, message: `后端解析错啦: \${error.message}` };
  }
}

// ====== 导入用户逻辑 ======
export async function importUsersAction(usersData: any[]) {
  try {
    let successCount = 0;
    
    // 串行 upsert 更新或插入
    for (const data of usersData) {
      // 使用泛匹配寻找键名，无视隐形字符（如BOM头）或者前后空格
      const keys = Object.keys(data);
      const accKey = keys.find(k => k.includes("账号") || k.includes("学号") || k.includes("工号"));
      const nameKey = keys.find(k => k.includes("姓名") || k.includes("名字"));
      const roleKey = keys.find(k => k.includes("角色") || k.includes("身份")) || "角色";
      const groupKey = keys.find(k => k.includes("组号") || k.includes("小组"));
      const classKey = keys.find(k => k.includes("班级") || k.includes("班"));

      const accValue = accKey ? data[accKey] : null;
      const nameValue = nameKey ? data[nameKey] : null;
      let roleValue = data[roleKey] || "STUDENT";
      if (!accValue || !nameValue) {
        continue; // 真正缺少关键信息才跳过
      }
      
      const username = String(accValue).trim();
      const role = String(roleValue).trim().toUpperCase();
      const groupNo = groupKey && data[groupKey] ? Number(data[groupKey]) : null;
      const className = classKey && data[classKey] ? String(data[classKey]).trim() : null;
      
      const hashPassword = await bcrypt.hash(username, 10);
      
      await prisma.user.upsert({
        where: { username },
        update: {
          name: String(nameValue).trim(),
          role: role as "STUDENT" | "TUTOR" | "SECRETARY",
          groupNo,
          className,
        },
        create: {
          username,
          password: hashPassword,
          name: String(nameValue).trim(),
          role: role as "STUDENT" | "TUTOR" | "SECRETARY",
          groupNo,
          className,
        }
      });
      successCount++;
    }
    
    return { success: true, message: `成功导入/更新 \${successCount} 条人员记录` };
  } catch (error: any) {
    console.error("名单导入失败", error);
    return { success: false, message: `入库出现异常: \${error.message}` };
  }
}
