import { Suspense } from "react";
import { OrderDetailPage } from "@/components/jams/order-detail-page";
import { Panel } from "@/components/jams/panel";

// Data detail berasal dari store client (mock), sehingga navigasi ke segmen ini
// memang menunggu hidrasi. Izinkan route memblokir alih-alih diprerender.
export const instant = false;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return { title: `Order ${id}` };
}

export default function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<OrderDetailSkeleton />}>
      <OrderRoute params={params} />
    </Suspense>
  );
}

async function OrderRoute({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <OrderDetailPage id={id} />;
}

function OrderDetailSkeleton() {
  return (
    <div className="mt-[26px] grid gap-3 xl:grid-cols-[minmax(0,1fr)_320px] xl:gap-4">
      <Panel className="min-h-[520px] animate-pulse p-5">
        <div className="h-5 w-32 rounded bg-[#eef2f1]" />
        <div className="mt-2 h-3 w-56 rounded bg-[#f3f6f5]" />
        <div className="mt-6 h-24 rounded-xl bg-[#f4f7f6]" />
        <div className="mt-3 grid grid-cols-2 gap-2.5">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="h-16 rounded-xl bg-[#f4f7f6]" />
          ))}
        </div>
        <div className="mt-4 h-32 rounded-xl bg-[#f4f7f6]" />
      </Panel>
      <div className="space-y-3">
        <Panel className="h-52 animate-pulse" />
        <Panel className="h-40 animate-pulse" />
      </div>
    </div>
  );
}
