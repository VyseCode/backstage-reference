import { connectDb } from "@/lib/db";
import Owner from "@/models/owner";
import { z } from "zod";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const ownerSchema = z.object({
  slug: z.string().trim().min(2).max(56).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().or(z.literal("")).default(""),
  description: z.string().trim().max(240).default(""),
});

export async function GET() {
  try {
    await connectDb();
    return Response.json({ owners: await Owner.find().sort({ name: 1 }).lean() });
  } catch {
    return Response.json({ error: "Unable to load owner teams." }, { status: 503 });
  }
}

export async function POST(request: Request) {
  const parsed = ownerSchema.safeParse(await request.json());
  if (!parsed.success) return Response.json({ error: parsed.error.issues[0]?.message ?? "Invalid owner." }, { status: 400 });
  try {
    await connectDb();
    const owner = await Owner.create({ ...parsed.data, avatar: parsed.data.name.split(/\s+/).map((part) => part[0]).join("").slice(0, 2).toUpperCase(), kind: "team", members: [] });
    return Response.json({ owner }, { status: 201 });
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === 11000) return Response.json({ error: "That owner slug already exists." }, { status: 409 });
    return Response.json({ error: "Unable to create owner team." }, { status: 500 });
  }
}
