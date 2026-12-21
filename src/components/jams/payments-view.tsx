"use client";

import { useMemo, useState, useTransition } from "react";
import {
  Banknote,
  CircleCheck,
  Clock3,
  Download,
  ReceiptText,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { ActionButton } from "./buttons";
import { PageHeader, Panel } from "./panel";
import { StatusBadge } from "./status-badge";
import { DataTable, EmptyState, FilterTabs, SearchField, StatCard, tdClass } from "./ui-kit";
import { useJams } from "./store";
import { dateLabel, dateTimeLabel, rupiah, timeLabel } from "@/lib/jams/format";
import type { PaymentStatus } from "@/lib/jams/types";

const statuses: Array<PaymentStatus | "Semua"> = [
  "Semua",
  "Menunggu verifikasi",
  "Belum disetor",
  "Lunas",
  "Belum bayar",
];

export function PaymentsView() {
  const { payments, orders, cashReceipts, verifyPayment, settleCash } = useJams();
  const [pending, startTransition] = useTransition();
  const [tab, setTab] = useState<PaymentStatus | "Semua">("Semua");
  const [query, setQuery] = useState("");

  const billed = orders
    .filter((order) => order.status !== "Dibatalkan")
    .reduce((sum, order) => sum + order.fare, 0);
  const received = payments
    .filter((payment) => payment.status === "Lunas")
    .reduce((sum, payment) => sum + payment.amount, 0);
  const waiting = payments
    .filter((payment) => payment.status === "Menunggu verifikasi")
    .reduce((sum, payment) => sum + payment.amount, 0);
  const cash = payments
    .filter((payment) => payment.status === "Belum disetor")
    .reduce((sum, payment) => sum + payment.amount, 0);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return payments.filter((payment) => {
      if (tab !== "Semua" && payment.status !== tab) return false;
      if (!term) return true;
      return [payment.id, payment.orderId, payment.customerName, payment.reference]
        .join(" ")
        .toLowerCase()
        .includes(term);
    });
  }, [payments, tab, query]);

  return (
    <>
      <PageHeader
        title="Pembayaran"
        description="Rekonsiliasi transfer, QRIS, dan setoran COD driver."
        actions={
          <ActionButton
            variant="outline"
            onClick={() =>
              toast.success("Rekap pembayaran diekspor", {
                description: `${filtered.length} transaksi disiapkan untuk rekonsiliasi bank.`,
              })
            }
          >
            <Download /> Export rekap
          </ActionButton>
        }
      />

      <section className="grid grid-cols-2 gap-2.5 min-[850px]:grid-cols-4 xl:gap-3">
        <StatCard label="Total tagihan" value={rupiah(billed)} hint={`${orders.length} order`} icon={ReceiptText} tone="teal" />
        <StatCard label="Pembayaran diterima" value={rupiah(received)} hint="Sudah lunas" icon={CircleCheck} tone="blue" />
        <StatCard label="Menunggu verifikasi" value={rupiah(waiting)} hint="Transfer & QRIS" icon={Clock3} tone="amber" />
        <StatCard label="COD belum disetor" value={rupiah(cash)} hint="Setoran driver" icon={Banknote} tone="grape" />
      </section>

      <Panel className="mt-3 overflow-hidden p-0 xl:mt-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-3 py-3 sm:px-4">
          <FilterTabs
            value={tab}
            onChange={setTab}
            items={statuses.map((status) => ({
              value: status,
              label: status,
              count:
                status === "Semua"
                  ? payments.length
                  : payments.filter((payment) => payment.status === status).length,
            }))}
          />
          <SearchField value={query} onChange={setQuery} placeholder="Cari order, customer, referensi..." />
        </div>

        <DataTable head={["Transaksi", "Order", "Customer", "Metode", "Jumlah", "Laporan driver", "Status", "Waktu", ""]} minWidth={1160}>
          {filtered.map((payment) => {
            const receipt = cashReceipts.find(
              (item) => item.orderId === payment.orderId,
            );
            const order = orders.find((item) => item.id === payment.orderId);
            return (
            <tr key={payment.id} className="hover:bg-[#f8fbfa]">
              <td className={tdClass}>
                <span className="block font-semibold text-[#34433f]">{payment.reference}</span>
                <span className="mt-0.5 block text-[9px] text-ink-muted">{payment.id}</span>
              </td>
              <td className={tdClass}>{payment.orderId}</td>
              <td className={tdClass}>
                <span className="block">{payment.customerName}</span>
                <span className="mt-0.5 block text-[9px] text-ink-muted">
                  {dateLabel(payment.date)}
                </span>
              </td>
              <td className={tdClass}>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#f4f6f9] px-2 py-1 text-[10px] text-ink-soft">
                  <Wallet className="size-2.5" /> {payment.method}
                </span>
              </td>
              <td className={tdClass}>
                <b className="text-[12px] font-semibold">{rupiah(payment.amount)}</b>
              </td>
              <td className={`${tdClass} max-w-[220px]`}>
                {payment.method !== "COD" ? (
                  <span className="text-[10px] text-ink-muted">—</span>
                ) : receipt ? (
                  <>
                    <b className="block text-[11px] font-semibold">
                      {rupiah(receipt.amount)}
                    </b>
                    <span className="mt-0.5 block text-[9px] text-ink-muted">
                      Titik {receipt.collectionPoint} ·{" "}
                      {dateTimeLabel(receipt.receivedAt)}
                    </span>
                    <span
                      className={
                        receipt.amount === payment.amount
                          ? "mt-0.5 block text-[9px] font-medium text-brand-deep"
                          : "mt-0.5 block text-[9px] font-medium text-danger"
                      }
                    >
                      {receipt.amount === payment.amount
                        ? "Sesuai tagihan"
                        : `Selisih ${rupiah(Math.abs(receipt.amount - payment.amount))}`}
                      {receipt.reconciledAt ? " · sudah direkonsiliasi" : ""}
                    </span>
                    {receipt.note ? (
                      <span
                        className="mt-0.5 block truncate text-[9px] text-ink-muted"
                        title={receipt.note}
                      >
                        {receipt.note}
                      </span>
                    ) : null}
                  </>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-warn-soft px-2 py-1 text-[9px] font-medium text-[#a87a1c]">
                    Belum ada laporan driver
                  </span>
                )}
              </td>
              <td className={tdClass}>
                <StatusBadge value={payment.status} kind="payment" />
                {order?.codCollectionPoint && payment.method === "COD" ? (
                  <span className="mt-1 block text-[9px] text-ink-muted">
                    Titik {order.codCollectionPoint}
                  </span>
                ) : null}
              </td>
              <td className={tdClass}>
                <span className="text-[11px]">{timeLabel(payment.date)}</span>
              </td>
              <td className={tdClass}>
                {payment.status === "Menunggu verifikasi" ||
                (payment.status === "Belum bayar" && payment.method !== "COD") ? (
                  <ActionButton
                    variant="subtle"
                    className="h-7 px-2.5 text-[10px]"
                    disabled={pending}
                    onClick={() =>
                      startTransition(async () => {
                        await verifyPayment(payment.orderId);
                      })
                    }
                  >
                    Verifikasi
                  </ActionButton>
                ) : payment.status === "Belum disetor" ? (
                  <ActionButton
                    variant="subtle"
                    className="h-7 px-2.5 text-[10px]"
                    disabled={pending}
                    onClick={() =>
                      startTransition(async () => {
                        await settleCash(payment.orderId);
                      })
                    }
                  >
                    Konfirmasi setor
                  </ActionButton>
                ) : payment.status === "Lunas" ? (
                  <ActionButton
                    variant="ghost"
                    className="h-7 px-2 text-[10px]"
                    onClick={() =>
                      toast.info("Bukti pembayaran", {
                        description: `Bukti ${payment.reference} tersedia pada penyimpanan dokumen.`,
                      })
                    }
                  >
                    Lihat bukti
                  </ActionButton>
                ) : (
                  <ActionButton
                    variant="ghost"
                    className="h-7 px-2 text-[10px]"
                    onClick={() =>
                      toast.success("Pengingat dikirim", {
                        description: `Customer ${payment.customerName} diingatkan untuk menyelesaikan pembayaran.`,
                      })
                    }
                  >
                    Kirim pengingat
                  </ActionButton>
                )}
              </td>
            </tr>
            );
          })}
        </DataTable>
        {!filtered.length ? (
          <EmptyState
            title="Transaksi tidak ditemukan"
            description="Ubah filter status atau kata kunci pencarian untuk melihat transaksi lain."
          />
        ) : null}
      </Panel>
    </>
  );
}
