import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export const runtime = "nodejs";

/** List personal colour profiles available as analysis anchors. */
export async function GET() {
  const profiles = await prisma.personalColourProfile.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      photo: { select: { id: true, originalName: true, createdAt: true } },
    },
  });

  return NextResponse.json(
    profiles.map((p) => ({
      id: p.id,
      photoId: p.photoId,
      version: p.version,
      photoName: p.photo.originalName,
      createdAt: p.createdAt.toISOString(),
      hasSkin: Boolean(
        p.representatives &&
          typeof p.representatives === "object" &&
          "skin" in (p.representatives as object),
      ),
    })),
  );
}
