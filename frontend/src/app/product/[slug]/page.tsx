import { redirect } from "next/navigation";

export default async function OldProduct({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  redirect(`/shop/${slug}`);
}