import { redirect } from "next/navigation";

export default async function SeriesDetailPage({
  params,
}: {
  params: Promise<{ seriesId: string }>;
}) {
  const { seriesId } = await params;
  redirect(`/dashboard/video-studio?selected=${seriesId}`);
}
