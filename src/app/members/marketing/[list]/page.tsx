import { notFound } from "next/navigation";
import { SHEET_LISTS } from "@/lib/members/tracker";
import SheetListPage from "./SheetListPage";

export default async function Page({ params }: { params: Promise<{ list: string }> }) {
  const { list: slug } = await params;
  if (!SHEET_LISTS.some((list) => list.slug === slug)) notFound();
  return <SheetListPage key={slug} slug={slug} />;
}
