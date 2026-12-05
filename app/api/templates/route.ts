import { connectDb } from "@/lib/db";
import Template from "@/models/template";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await connectDb();
    return Response.json({ templates: await Template.find().sort({ title: 1 }).lean() });
  } catch {
    return Response.json({ error: "Unable to load software templates." }, { status: 503 });
  }
}
