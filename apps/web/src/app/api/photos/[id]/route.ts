import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getStorageProvider } from "@/lib/storage";
import { toPhotoResponse } from "@/lib/photos/upload";

export const runtime = "nodejs";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: Request, context: RouteContext) {
  const { id } = await context.params;
  const photo = await prisma.photo.findUnique({ where: { id } });

  if (!photo) {
    return NextResponse.json({ error: "Photo not found" }, { status: 404 });
  }

  const storage = getStorageProvider();
  const url = storage.getPublicUrl(photo.storageKey);

  return NextResponse.json(toPhotoResponse(photo, url));
}
