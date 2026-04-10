"use server";

import { prisma } from "@/lib/prisma";
import { uploadToCOS } from "@/lib/cos";

// ====== 案例创建 Action (真正的腾讯云 COS 接入版) ======
export async function createCaseAction(formData: FormData) {
  const title = formData.get("title") as string;
  const description = formData.get("description") as string;
  
  if (!title) return { success: false, message: "案例名称不能为空" };

  try {
    const types = ["TEACHER", "SCENE_1", "SCENE_2", "SCENE_3", "SCENE_4"];
    const documentsData = [];

    // 唯一后缀防止文件名冲突
    const uniqueSuffix = Date.now().toString(36); 

    for (const type of types) {
      const file = formData.get(`file_${type}`) as File;
      
      if (file && file.size > 0) {
        // 将上传的 File 转换为 Buffer
        const arrayBuffer = await file.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);
        
        // 清理文件名中的特殊字符
        const safeName = file.name.replace(/[^a-zA-Z0-9.\u4e00-\u9fa5_-]/g, "");
        const cosFileName = `${uniqueSuffix}_${type}_${safeName}`;
        
        // --- 核心变化：从本地存储切换为腾讯云 COS 存储 ---
        console.log(`正在上传 ${type} 到腾讯云 COS...`);
        const fileUrl = await uploadToCOS(buffer, cosFileName);
        console.log(`上传成功: ${fileUrl}`);
        
        documentsData.push({
          type: type as any,
          fileName: file.name,
          fileUrl: fileUrl
        });
      }
    }

    // 写入数据库
    await prisma.pblCase.create({
      data: {
        title,
        description,
        documents: {
          create: documentsData
        }
      }
    });

    return { success: true, message: "PBL案例与所有 PDF 资料已成功装载至腾讯云存储！" };
  } catch (error: any) {
    console.error("创建案例失败:", error);
    return { success: false, message: `装载失败: ${error.message}` };
  }
}

// ====== 案例列表拉取 Action ======
export async function getCasesAction() {
  try {
    const cases = await prisma.pblCase.findMany({
      include: {
        documents: true 
      },
      orderBy: { createdAt: 'desc' }
    });
    return { success: true, data: cases };
  } catch (error: any) {
    return { success: false, message: `拉取失败: ${error.message}` };
  }
}
