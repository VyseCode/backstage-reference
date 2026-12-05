import { getSnapshot } from "@/lib/catalog";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return Response.json(await getSnapshot());
  } catch (error) {
    console.error("Catalog bootstrap failed", error);
    return Response.json(
      { error: "The catalog database is unavailable. Check MongoDB and refresh." },
      { status: 503 },
    );
  }
}
