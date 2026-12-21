"use client";

import Link from "next/link";
import { ArrowLeft, Building2, CalendarDays, Phone, Wallet } from "lucide-react";
import { useJams } from "@/components/jams/store";
import { OrderDetail } from "@/components/jams/order-detail";
import { PageHeader, Panel } from "@/components/jams/panel";
import { StatusBadge } from "@/components/jams/status-badge";
import { ActionButton } from "@/components/jams/buttons";
import { Avatar } from "@/components/jams/avatar";
import { customerStats } from "@/lib/jams/data";
import { dateLabel, rupiah } from "@/lib/jams/format";

export function OrderDetailPage({ id }: { id: string }) {
  const { orders, customers, cashReceipts } = useJams();
  const order = orders.find((item) => item.id === id);
  const cashReceipt = order
    ? cashReceipts.find((receipt) => receipt.orderId === order.id)
    : undefined;

  if (!order) {
    return (
      <>
        <PageHeader title="Order tidak ditemukan" description={`Order ${id} tidak tersedia.`} />
        <Panel className="py-16 text-center">
          <p className="text-[13px] font-medium">Data order mungkin sudah dihapus.</p>
          <Link href="/order" className="mt-3 inline-block">
            <ActionButton variant="primary">
              <ArrowLeft /> Kembali ke daftar order
            </ActionButton>
          </Link>
        </Panel>
      </>
    );
  }

  const customer = customers.find((item) => item.id === order.customerId);
  const stats = customerStats(order.customerId, orders);

  return (
    <>
      <PageHeader
        title={order.id}
        description={`${order.customerName} → ${order.recipient.name} · ${order.recipient.zone}`}
        eyebrow={
          <Link
            href="/order"
            className="mb-2 inline-flex items-center gap-1.5 text-[11px] font-medium text-ink-muted transition-colors hover:text-brand-deep"
          >
            <ArrowLeft className="size-3.5" /> Kembali ke order
          </Link>
        }
        actions={
          <>
            <StatusBadge value={order.status} className="px-3 py-2 text-[11px]" />
            <StatusBadge
              value={order.paymentStatus}
              kind="payment"
              className="px-3 py-2 text-[11px]"
            />
          </>
        }
      />

      <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_320px] xl:gap-4">
        <Panel className="mx-auto w-full max-w-[760px] p-0 xl:mx-0">
          <OrderDetail key={order.id} order={order} />
        </Panel>

        <div className="space-y-3 xl:space-y-4">
          <Panel>
            <div className="flex items-center gap-2.5">
              <Avatar name={order.customerName} size="lg" />
              <div className="min-w-0">
                <b className="block truncate text-[13px] font-semibold">{order.customerName}</b>
                <small className="mt-0.5 block text-[10px] text-ink-muted">
                  {customer?.category}
                </small>
              </div>
            </div>
            <div className="mt-4 space-y-2.5 border-t border-line pt-3 text-[11px]">
              <InfoRow icon={<Phone className="size-3.5" />} label={customer?.phone ?? "-"} />
              <InfoRow
                icon={<Building2 className="size-3.5" />}
                label={customer?.area ?? "-"}
              />
              <InfoRow
                icon={<CalendarDays className="size-3.5" />}
                label={`Bergabung ${customer ? dateLabel(customer.joinedAt) : "-"}`}
              />
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <div className="rounded-lg bg-[#f8fbfa] px-3 py-2">
                <span className="text-[9px] text-ink-muted">Total order</span>
                <b className="mt-0.5 block text-[14px]">{stats.orders}</b>
              </div>
              <div className="rounded-lg bg-[#f8fbfa] px-3 py-2">
                <span className="text-[9px] text-ink-muted">Nilai transaksi</span>
                <b className="mt-0.5 block text-[14px]">{rupiah(stats.spend)}</b>
              </div>
            </div>
            <Link
              href="/customer"
              className="mt-3 inline-block text-[10px] font-semibold text-brand-deep hover:underline"
            >
              Lihat profil customer →
            </Link>
          </Panel>

          <Panel>
            <div className="flex items-center gap-2">
              <span className="grid size-8 place-items-center rounded-full bg-grape-soft text-grape">
                <Wallet className="size-4" />
              </span>
              <b className="text-[12px] font-semibold">Ringkasan pembayaran</b>
            </div>
            <div className="mt-3 space-y-2 text-[11px]">
              <SummaryRow label="Tarif pengiriman" value={rupiah(order.fare)} />
              <SummaryRow label="Metode" value={order.method} />
              {order.method === "COD" ? (
                <SummaryRow
                  label="Titik penagihan"
                  value={order.codCollectionPoint}
                />
              ) : null}
              {cashReceipt ? (
                <>
                  <SummaryRow
                    label="Dilaporkan driver"
                    value={rupiah(cashReceipt.amount)}
                  />
                  <SummaryRow
                    label="Rekonsiliasi"
                    value={
                      cashReceipt.reconciledAt
                        ? "Sudah diterima Finance"
                        : cashReceipt.amount === order.fare
                          ? "Sesuai tagihan, menunggu setoran"
                          : `Selisih ${rupiah(Math.abs(cashReceipt.amount - order.fare))}`
                    }
                  />
                </>
              ) : null}
              <SummaryRow label="Status" value={order.paymentStatus} />
              <div className="flex items-center justify-between border-t border-line pt-2">
                <span className="font-medium">Total tagihan</span>
                <b className="text-[14px]">{rupiah(order.fare)}</b>
              </div>
            </div>
          </Panel>

          <Panel className="bg-[#f8fbfa]">
            <span className="text-[10px] font-semibold tracking-[0.5px] text-ink-muted uppercase">
              Jadwal
            </span>
            <div className="mt-2 flex items-baseline justify-between">
              <div>
                <b className="text-[15px] tracking-[-0.3px]">{order.pickupWindow}</b>
                <p className="mt-0.5 text-[10px] text-ink-muted">Jendela pickup–drop-off</p>
              </div>
              <span className="text-[10px] text-ink-muted">{order.recipient.distanceKm} km</span>
            </div>
          </Panel>
        </div>
      </div>
    </>
  );
}

function InfoRow({ icon, label }: { icon: React.ReactNode; label: string }) {
  return (
    <div className="flex items-center gap-2 text-ink-soft">
      <span className="text-ink-muted">{icon}</span>
      {label}
    </div>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-ink-muted">{label}</span>
      <span className="font-medium">{value}</span>
    </div>
  );
}
