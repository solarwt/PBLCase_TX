import COS from 'cos-nodejs-sdk-v5';

// 初始化腾讯云 COS 客户端
// 这里的 SecretId 和 SecretKey 会自动读取环境变量中的配置
export const cos = new COS({
  SecretId: process.env.TENCENT_COS_SECRET_ID,
  SecretKey: process.env.TENCENT_COS_SECRET_KEY,
});

export const BUCKET = process.env.TENCENT_COS_BUCKET || '';
export const REGION = process.env.TENCENT_COS_REGION || '';

/**
 * 上传文件到腾讯云 COS
 * @param fileBuffer 文件 Buffer
 * @param fileName 存储到 COS 的文件名
 * @returns 文件的直链 URL
 */
export async function uploadToCOS(fileBuffer: Buffer, fileName: string): Promise<string> {
  return new Promise((resolve, reject) => {
    cos.putObject({
      Bucket: BUCKET,
      Region: REGION,
      Key: `cases/${fileName}`, // 存放在 cases 目录下
      Body: fileBuffer,
    }, (err, data) => {
      if (err) {
        console.error('COS 上传失败:', err);
        reject(err);
      } else {
        // 返回直链，如果环境变量配置了 TENCENT_COS_DOMAIN 则优先使用
        const domain = process.env.TENCENT_COS_DOMAIN || `https://${BUCKET}.cos.${REGION}.myqcloud.com`;
        resolve(`${domain}/cases/${fileName}`);
      }
    });
  });
}
