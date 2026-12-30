import "server-only";
import { cookies } from "next/headers";
import { SESSION_COOKIE } from "../../core/security/tokens";
import type { AuthUserDto } from "./auth.types";
import { getAuthService } from "./auth.service";

/** Текущий авторизованный пользователь для серверных компонентов. */
export async function getCurrentAuthUser(): Promise<AuthUserDto | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const auth = getAuthService();
  const user = auth.userFromToken(token);
  return user ? auth.buildUserDto(user) : null;
}
