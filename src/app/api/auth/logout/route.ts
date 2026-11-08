import { NextResponse } from "next/server";
import { removeAdminCookie } from "@/lib/auth";

export async function POST() {
  const response = NextResponse.json({
    success: true,
    message: "Logout berhasil",
  });
  removeAdminCookie(response);
  return response;
}
