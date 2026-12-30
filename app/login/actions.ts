"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE } from "../../server/core/security/tokens";

export async function logout() {
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/login");
}
