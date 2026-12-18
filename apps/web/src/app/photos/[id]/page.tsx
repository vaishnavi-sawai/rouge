import { PhotoAnalysisView } from "@/components/PhotoAnalysisView";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function PhotoPage({ params }: PageProps) {
  const { id } = await params;
  return <PhotoAnalysisView photoId={id} />;
}
