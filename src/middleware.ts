import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";

export default withAuth(
  function middleware(req) {
    const token = req.nextauth.token;
    const path = req.nextUrl.pathname;

    // 根据角色重定向拦截逻辑
    if (!token) {
      return NextResponse.redirect(new URL("/login", req.url));
    }

    if (path.startsWith("/secretary") && token.role !== "SECRETARY") {
      return NextResponse.redirect(new URL("/unauthorized", req.url));
    }

    if (path.startsWith("/tutor") && token.role !== "TUTOR") {
      return NextResponse.redirect(new URL("/unauthorized", req.url));
    }

    if (path.startsWith("/student") && token.role !== "STUDENT") {
      return NextResponse.redirect(new URL("/unauthorized", req.url));
    }

    // 访问根目录根据角色进行路由分发
    if (path === "/") {
      if (token.role === "SECRETARY") return NextResponse.redirect(new URL("/secretary", req.url));
      if (token.role === "TUTOR") return NextResponse.redirect(new URL("/tutor", req.url));
      if (token.role === "STUDENT") return NextResponse.redirect(new URL("/student", req.url));
    }
  },
  {
    callbacks: {
      authorized: ({ token }) => !!token,
    },
    pages: {
      signIn: "/login",
    }
  }
);

// 保护那些需要拦截的路由，排除静态文件和公开 API
export const config = {
  matcher: [
    "/",
    "/secretary/:path*",
    "/tutor/:path*",
    "/student/:path*",
  ],
};
