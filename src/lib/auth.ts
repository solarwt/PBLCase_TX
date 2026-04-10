import { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { prisma } from "./prisma";

export const authOptions: NextAuthOptions = {
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60, // 30 Days
  },
  pages: {
    signIn: "/login",
  },
  providers: [
    CredentialsProvider({
      name: "学号密码",
      credentials: {
        username: { label: "UID/学号", type: "text", placeholder: "输入你的学号/工号" },
        password: { label: "密码", type: "password", placeholder: "默认密码同账号" }
      },
      async authorize(credentials) {
        if (!credentials?.username || !credentials?.password) {
          throw new Error("请输入账号和密码");
        }

        const user = await prisma.user.findUnique({
          where: { username: credentials.username }
        });

        if (!user) {
          throw new Error("账号不存在");
        }

        const isValid = await bcrypt.compare(credentials.password, user.password);

        if (!isValid) {
          throw new Error("密码错误");
        }

        return {
          id: user.id,
          name: user.name,
          username: user.username,
          role: user.role,
          groupNo: user.groupNo,
        };
      }
    })
  ],
  callbacks: {
    async jwt({ token, user }) {
      // 当第一次登录时，user 有值，合并到 token
      if (user) {
        token.id = user.id;
        token.username = user.username;
        token.role = user.role;
        token.groupNo = user.groupNo;
      }
      return token;
    },
    async session({ session, token }) {
      if (token && session.user) {
        session.user.id = token.id as string;
        session.user.username = token.username as string;
        session.user.role = token.role as string;
        session.user.groupNo = token.groupNo as number | null;
      }
      return session;
    }
  }
};
