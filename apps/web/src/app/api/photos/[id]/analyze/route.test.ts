import { describe, expect, it, vi, beforeEach } from "vitest";

const findUniquePhoto = vi.fn();
const getStorageGet = vi.fn();

vi.mock("@/lib/db", () => ({
  prisma: {
    photo: { findUnique: findUniquePhoto },
    faceAnalysis: { findUnique: vi.fn() },
  },
}));

vi.mock("@/lib/storage", () => ({
  getStorageProvider: () => ({
    get: getStorageGet,
  }),
}));

vi.mock("@/lib/config", () => ({
  getVisionApiUrl: () => "http://vision.test",
}));

describe("POST /api/photos/[id]/analyze", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("returns 404 when photo is missing", async () => {
    findUniquePhoto.mockResolvedValue(null);
    const { POST } = await import("@/app/api/photos/[id]/analyze/route");
    const response = await POST(new Request("http://localhost"), {
      params: Promise.resolve({ id: "missing" }),
    });
    expect(response.status).toBe(404);
  });

  it("forwards the stored image to the vision service", async () => {
    findUniquePhoto.mockResolvedValue({
      id: "photo_1",
      originalName: "face.png",
      mimeType: "image/png",
      storageKey: "2026-09-04/face.png",
    });
    getStorageGet.mockResolvedValue(Buffer.from("image-bytes"));

    const visionPayload = {
      id: "fa_1",
      photoId: "photo_1",
      detectionConfidence: 0.9,
      landmarks: [],
      regions: [{ name: "forehead", polygon: [[1, 2], [3, 4], [5, 6]] }],
      warnings: [],
      imageWidth: 10,
      imageHeight: 10,
      createdAt: "2026-09-04T00:00:00.000Z",
    };

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => visionPayload,
    });
    vi.stubGlobal("fetch", fetchMock);

    const { POST } = await import("@/app/api/photos/[id]/analyze/route");
    const response = await POST(new Request("http://localhost"), {
      params: Promise.resolve({ id: "photo_1" }),
    });

    expect(response.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledWith(
      "http://vision.test/analyze/face",
      expect.objectContaining({ method: "POST" }),
    );
    const body = await response.json();
    expect(body.detectionConfidence).toBe(0.9);
    expect(body.regions[0].name).toBe("forehead");
  });
});
