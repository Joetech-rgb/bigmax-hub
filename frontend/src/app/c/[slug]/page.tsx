import { redirect } from "next/navigation";

// Tracked campaign entry from the spec: /c/v14 behaves like /v/14
export default async function CampaignEntry({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  redirect(`/v/${slug.replace(/^v(?=\d)/i, "")}`);
}