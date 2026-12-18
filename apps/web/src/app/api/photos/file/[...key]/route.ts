import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getStorageProvider } from "@/lib/storage";

export const runtime = "nodejs";

type RouteContext = {
  params: Promise<{ key: string[] }>;
};

export async function GET(_request: Request, context: RouteContext) {
  const { key: segments } = await context.params;
  const key = segments.join("/");

  const photo = await prisma.photo.findFirst({
    where: { storageKey: key },
  });

  if (!photo) {
    return NextResponse.json({ error: "Photo not found" }, { status: 404 });
  }

  try {
    const storage = getStorageProvider();
    const data = await storage.get(key);
    return new NextResponse(new Uint8Array(data), {
      status: 200,
      headers: {
        "Content-Type": photo.mimeType,
        "Cache-Control": "private, max-age=3600",
        "Content-Length": String(data.length),
      },
    });
  } catch {
    return NextResponse.json(
      { error: "File missing from storage" },
      { status: 404 },
    );
  }
}
