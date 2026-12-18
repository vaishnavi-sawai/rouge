import { ProfileVisualization } from "@/components/visualization/ProfileVisualization";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function VisualizePage({ params }: PageProps) {
  const { id } = await params;
  return <ProfileVisualization photoId={id} />;
}
