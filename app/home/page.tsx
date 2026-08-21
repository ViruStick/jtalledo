import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { verifyToken } from "@/lib/auth";
import { findUserById } from "@/lib/db";
import HomeClient from "./HomeClient";

export default async function HomePage() {
  const cookieStore = await cookies();
  const token = cookieStore.get("token")?.value;

  if (!token) redirect("/");

  let session;
  try {
    session = verifyToken(token);
  } catch {
    redirect("/");
  }

  const storedUser = await findUserById(session.id);
  if (!storedUser) redirect("/");

  const user = {
    id: storedUser.id,
    name: storedUser.name,
    username: storedUser.username,
    role: storedUser.role,
    despachoFiscal: storedUser.despachoFiscal,
  };

  return <HomeClient user={user} />;
}
