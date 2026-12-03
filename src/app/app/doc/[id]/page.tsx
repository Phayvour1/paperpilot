import type { Metadata } from "next";
import { Suspense } from "react";
import { ReviewScreen, ReviewSkeleton } from "@/components/review/review-screen";

export const metadata: Metadata = { title: "Review document" };

async function ReviewLoader({ params }: { params: PageProps<"/app/doc/[id]">["params"] }) {
  const { id } = await params;
  return <ReviewScreen id={id} />;
}

export default function ReviewPage({ params }: PageProps<"/app/doc/[id]">) {
  return (
    <Suspense fallback={<ReviewSkeleton />}>
      <ReviewLoader params={params} />
    </Suspense>
  );
}
