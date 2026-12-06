"use client";

import { useMemo, useState } from "react";
import { Building2, Phone, Repeat, Users, Wallet } from "lucide-react";
import { toast } from "sonner";
import { Avatar } from "./avatar";
import { ActionButton } from "./buttons";
import { CreateCustomerDialog } from "./create-customer-dialog";
import { PageHeader, Panel } from "./panel";
import { StatusBadge } from "./status-badge";
import { DataTable, EmptyState, SearchField, StatCard, tdClass } from "./ui-kit";
import { useSessionProfile } from "./session-context";
import { useJams } from "./store";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@/components/ui/sheet";
import { can } from "@/lib/auth/permissions";
import { customerStats } from "@/lib/jams/data";
import { dateLabel, relativeDay, rupiah } from "@/lib/jams/format";
import type { Customer } from "@/lib/jams/types";

export function CustomersView() {
  const { customers, orders, today } = useJams();
  const profile = useSessionProfile();
  const canManageCustomers = can(profile.role, "customer.manage");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = customers.find((customer) => customer.id === selectedId) ?? null;

  const rows = useMemo(() => {
    const term = query.trim().toLowerCase();
    return customers.filter((customer) =>
      [customer.name, customer.category, customer.area, customer.phone]
        .join(" ")
        .toLowerCase()
        .includes(term),
    );
  }, [customers, query]);

  const totalSpend = customers.reduce(
    (sum, customer) => sum + customerStats(customer.id, orders).spend,
    0,
  );
  const repeat = customers.filter(
    (customer) => customerStats(customer.id, orders).completed > 1,
  ).length;

  return (
    <>
      <PageHeader
        title="Customer"
        description="Database UMKM, riwayat order, dan nilai transaksi."
        actions={
          canManageCustomers ? <CreateCustomerDialog /> : undefined
        }
      />

      <section className="grid grid-cols-2 gap-2.5 min-[850px]:grid-cols-4 xl:gap-3">
        <StatCard label="Total customer" value={customers.length} hint="UMKM terdaftar" icon={Users} tone="teal" />
        <StatCard label="Repeat order" value={`${repeat}/${customers.length}`} hint="Lebih dari 1 order" icon={Repeat} tone="blue" />
        <StatCard label="Nilai transaksi" value={rupiah(totalSpend)} hint="Order selesai" icon={Wallet} tone="grape" />
        <StatCard
          label="Rata-rata / customer"
          value={rupiah(Math.round(totalSpend / Math.max(customers.length, 1)))}
          hint="Sepanjang periode"
          icon={Building2}
          tone="amber"
        />
      </section>

      <Panel className="mt-3 overflow-hidden p-0 xl:mt-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-3 py-3 sm:px-4">
          <div>
            <h2 className="text-[13px] font-semibold">Daftar customer</h2>
            <p className="mt-0.5 text-[10px] text-ink-muted">
              {rows.length} dari {customers.length} customer
            </p>
          </div>
          <SearchField value={query} onChange={setQuery} placeholder="Cari nama usaha, area, telepon..." />
        </div>

        <DataTable head={["Customer", "Kategori", "Area", "Total order", "Selesai", "Nilai transaksi", "Order terakhir", ""]} minWidth={960}>
          {rows.map((customer) => {
            const stats = customerStats(customer.id, orders);
            return (
              <tr
                key={customer.id}
                className="cursor-pointer hover:bg-[#f8fbfa]"
                onClick={() => setSelectedId(customer.id)}
              >
                <td className={tdClass}>
                  <span className="flex items-center gap-2.5">
                    <Avatar name={customer.name} size="sm" />
                    <span className="min-w-0">
                      <b className="block truncate text-[12px] font-semibold text-[#34433f]">
                        {customer.name}
                      </b>
                      <span className="mt-0.5 block text-[9px] text-ink-muted">
                        {customer.phone}
                      </span>
                    </span>
                  </span>
                </td>
                <td className={tdClass}>{customer.category}</td>
                <td className={tdClass}>{customer.area}</td>
                <td className={tdClass}>{stats.orders}</td>
                <td className={tdClass}>{stats.completed}</td>
                <td className={tdClass}>
                  <b className="font-medium">{rupiah(stats.spend)}</b>
                </td>
                <td className={tdClass}>
                  {stats.lastOrder ? relativeDay(stats.lastOrder, today) : "-"}
                </td>
                <td className={tdClass}>
                  <ActionButton
                    variant="ghost"
                    className="h-7 px-2 text-[10px]"
                    onClick={(event) => {
                      event.stopPropagation();
                      setSelectedId(customer.id);
                    }}
                  >
                    Detail
                  </ActionButton>
                </td>
              </tr>
            );
          })}
        </DataTable>
        {!rows.length ? (
          <EmptyState
            title={customers.length ? "Customer tidak ditemukan" : "Belum ada customer"}
            description={
              customers.length
                ? "Coba kata kunci lain, atau tambahkan customer baru."
                : "Tambahkan customer pertama agar order dapat dibuat."
            }
          />
        ) : null}
      </Panel>

      <Sheet
        open={Boolean(selected)}
        onOpenChange={(open) => {
          if (!open) setSelectedId(null);
        }}
      >
        <SheetContent className="w-full gap-0 overflow-y-auto border-0 bg-white p-0 data-[side=right]:sm:max-w-[440px]">
          <SheetTitle className="sr-only">Profil customer {selected?.name}</SheetTitle>
          <SheetDescription className="sr-only">
            Informasi customer dan riwayat order.
          </SheetDescription>
          {selected ? <CustomerDetail customer={selected} /> : null}
        </SheetContent>
      </Sheet>
    </>
  );
}

function CustomerDetail({ customer }: { customer: Customer }) {
  const { orders } = useJams();
  const stats = customerStats(customer.id, orders);
  const history = orders.filter((order) => order.customerId === customer.id);

  return (
    <div className="p-5">
      <div className="flex items-center gap-3">
        <Avatar name={customer.name} size="xl" />
        <div className="min-w-0">
          <b className="text-[16px] font-semibold tracking-[-0.3px]">{customer.name}</b>
          <p className="mt-0.5 text-[11px] text-ink-muted">{customer.category}</p>
          <p className="mt-1 text-[10px] text-ink-muted">Bergabung {dateLabel(customer.joinedAt)}</p>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2">
        <MiniStat label="Total order" value={String(stats.orders)} />
        <MiniStat label="Selesai" value={String(stats.completed)} />
        <MiniStat label="Nilai" value={rupiah(stats.spend)} />
      </div>

      <div className="mt-4 space-y-2 rounded-xl border border-line p-3 text-[11px]">
        <div className="flex items-center gap-2 text-ink-soft">
          <Phone className="size-3.5 text-ink-muted" /> {customer.phone}
        </div>
        <div className="flex items-start gap-2 text-ink-soft">
          <Building2 className="mt-0.5 size-3.5 shrink-0 text-ink-muted" />
          {customer.pickupAddress}
        </div>
      </div>

      <section className="mt-5">
        <h3 className="text-[11px] font-semibold text-ink-soft">Riwayat order</h3>
        <div className="mt-2 space-y-2">
          {history.map((order) => (
            <div key={order.id} className="flex items-start justify-between rounded-lg border border-line px-3 py-2.5">
              <div className="min-w-0">
                <b className="block text-[11px]">{order.id}</b>
                <span className="mt-0.5 block truncate text-[9px] text-ink-muted">
                  {dateLabel(order.createdAt)} · {order.recipient.zone}
                </span>
              </div>
              <div className="text-right">
                <b className="block text-[11px]">{rupiah(order.fare)}</b>
                <div className="mt-1">
                  <StatusBadge value={order.status} />
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <div className="mt-5 border-t border-line pt-4">
        <ActionButton
          variant="primary"
          className="w-full"
          onClick={() => toast.success(`Menghubungi ${customer.name}`)}
        >
          Hubungi customer
        </ActionButton>
      </div>
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-[#f8fbfa] px-2 py-2 text-center">
      <b className="block truncate text-[12px] font-semibold">{value}</b>
      <span className="mt-0.5 block text-[9px] text-ink-muted">{label}</span>
    </div>
  );
}
