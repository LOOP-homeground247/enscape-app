import { requireUser } from "@/lib/auth/http";

export async function GET(request: Request) {
  const result = await requireUser(request);
  if ("error" in result) {
    return result.error;
  }
  return Response.json(result.user);
}
