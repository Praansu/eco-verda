import { auth } from "./auth";
import { prisma } from "./prisma";
import { redirect } from "next/navigation";

/** Returns the signed-in admin user, or redirects to login. Never trusts client claims. */
export async function requireAdmin() {
  const session = await auth();
  if (!session?.user?.id) redirect("/auth/login?callbackUrl=/seller");
  const user = await prisma.user.findUnique({
    where: { id: session.user.id as string },
    select: { id: true, email: true, name: true, role: true },
  });
  if (!user || user.role !== "admin") redirect("/seller");
  return user;
}
