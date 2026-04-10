import NextAuth, { DefaultSession } from "next-auth";

declare module "next-auth" {
  // 扩展 Session 对象中的 user 属性
  interface Session {
    user: {
      id: string;
      username: string;
      role: string;
      groupNo: number | null;
    } & DefaultSession["user"];
  }

  // 扩展 User 对象，使授权回调能识别返回的数据
  interface User {
    id: string;
    username: string;
    role: string;
    groupNo: number | null;
    name?: string | null;
  }
}

declare module "next-auth/jwt" {
  // 扩展 JWT 的属性
  interface JWT {
    id: string;
    username: string;
    role: string;
    groupNo: number | null;
  }
}
