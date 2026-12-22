"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  EllipsisVertical,
  Filter,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import { toast } from "sonner";
import { CreateOrderDialog } from "./create-order-dialog";
import { AppSelect } from "./app-select";
import { ActionButton, IconButton } from "./buttons";
import { PageHeader, Panel } from "./panel";
import { StatusBadge } from "./status-badge";
import { OrderDetail } from "./order-detail";
import { useJams } from "./store";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar } from "./avatar";
import { useSessionProfile } from "./session-context";
import { can } from "@/lib/auth/permissions";
import { dateLabel, kg, rupiah, timeLabel } from "@/lib/jams/format";
import { evaluateDriverReadiness } from "@/lib/jams/readiness";
import type { Order, OrderStatus } from "@/lib/jams/types";
import { cn } from "@/lib/utils";

const TABS: Array<OrderStatus | "Semua"> = [
  "Semua",
  "Menunggu",
  "Divalidasi",
  "Pickup",
  "Pengantaran",
  "Selesai",
  "Bermasalah",
  "Dibatalkan",
];

const PAGE_SIZE = 10;

export function OrdersView() {
  const { orders, drivers } = useJams();
  const profile = useSessionProfile();
  const canManageOrders = can(profile.role, "order.manage");
  const [tab, setTab] = useState<OrderStatus | "Semua">("Semua");
  const [query, setQuery] = useState("");
  const [service, setService] = useState("Semua");
  const [driver, setDriver] = useState("Semua");
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return orders.filter((order) => {
      if (tab !== "Semua" && order.status !== tab) return false;
      if (service !== "Semua" && order.service !== service) return false;
      if (driver === "Belum ditugaskan" && order.driverId) return false;
      if (
        driver !== "Semua" &&
        driver !== "Belum ditugaskan" &&
        order.driverId !== driver
      )
        return false;
      if (!term) return true;
      return [order.id, order.customerName, order.recipient.name, order.recipient.zone]
        .join(" ")
        .toLowerCase()
        .includes(term);
    });
  }, [orders, tab, query, service, driver]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const rows = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const selected = orders.find((order) => order.id === selectedId) ?? null;

  const assignedDrivers = useMemo(
    () =>
      Array.from(
        new Map(
          orders
            .filter((order) => order.driverId)
            .map((order) => [
              order.driverId,
              drivers.find((driver) => driver.id === order.driverId)?.name ??
                "Driver",
            ]),
        ).entries(),
      ),
    [orders, drivers],
  );

  function resetFilters() {
    setTab("Semua");
    setQuery("");
    setService("Semua");
    setDriver("Semua");
    setPage(1);
  }

  const filtersActive = tab !== "Semua" || query || service !== "Semua" || driver !== "Semua";

  return (
    <>
      <PageHeader
        title="Order"
        description="Semua pesanan same day delivery dari customer dan input manual."
        actions={
          <>
            <ActionButton
              variant="outline"
              onClick={() =>
                toast.success("Export dimulai", {
                  description: `${filtered.length} order disiapkan sebagai file Excel.`,
                })
              }
            >
              <Download /> Export
            </ActionButton>
            {canManageOrders ? <CreateOrderDialog /> : null}
          </>
        }
      />

      <Panel className="overflow-hidden p-0">
        <div className="flex flex-col gap-3 border-b border-line px-3 py-3 sm:px-4">
          <div className="no-scrollbar flex items-center gap-1 overflow-x-auto">
            {TABS.map((item) => {
              const count =
                item === "Semua"
                  ? orders.length
                  : orders.filter((order) => order.status === item).length;
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => {
                    setTab(item);
                    setPage(1);
                  }}
                  className={cn(
                    "inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-medium transition-colors",
                    tab === item
                      ? "bg-forest text-white"
                      : "text-ink-muted hover:bg-[#f2f8f6] hover:text-ink",
                  )}
                >
                  {item}
                  <span
                    className={cn(
                      "rounded-full px-1.5 text-[9px]",
                      tab === item ? "bg-white/20" : "bg-[#f1f4f3] text-ink-muted",
                    )}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex h-9 min-w-[200px] flex-1 items-center gap-2 rounded-full border border-line-strong px-3 sm:max-w-[300px]">
              <Search className="size-3.5 shrink-0 text-ink-muted" />
              <input
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setPage(1);
                }}
                placeholder="Cari ID, customer, penerima..."
                className="w-full bg-transparent text-[11px] outline-none placeholder:text-[#a5aeac]"
              />
            </div>
            <AppSelect
              value={service}
              onChange={(next) => {
                setService(next);
                setPage(1);
              }}
              options={[
                { value: "Semua", label: "Semua layanan" },
                { value: "Frozen", label: "Frozen" },
                { value: "Chilled", label: "Chilled" },
              ]}
              size="sm"
              aria-label="Filter layanan"
              className="w-auto min-w-[150px] border-line-strong"
            />
            <AppSelect
              value={driver}
              onChange={(next) => {
                setDriver(next);
                setPage(1);
              }}
              options={[
                { value: "Semua", label: "Semua driver" },
                { value: "Belum ditugaskan", label: "Belum ditugaskan" },
                ...assignedDrivers.flatMap(([id, name]) =>
                  id ? [{ value: id, label: name }] : [],
                ),
              ]}
              size="sm"
              aria-label="Filter driver"
              className="w-auto min-w-[150px] border-line-strong"
            />
            {filtersActive ? (
              <ActionButton variant="ghost" className="h-9 px-3" onClick={resetFilters}>
                <Filter /> Reset
              </ActionButton>
            ) : (
              <span className="ml-auto hidden items-center gap-1.5 text-[10px] text-ink-muted sm:flex">
                <SlidersHorizontal className="size-3.5" />
                {filtered.length} order ditampilkan
              </span>
            )}
          </div>
        </div>

        <div className="overflow-x-auto">
          <Table className="min-w-[1020px] text-[12px]">
            <TableHeader>
              <TableRow className="border-0 hover:bg-transparent">
                {[
                  "ID Order",
                  "Customer",
                  "Rute",
                  "Layanan",
                  "Berat",
                  "Tarif",
                  "Pembayaran",
                  "Driver",
                  "Status",
                  "",
                ].map((head) => (
                  <TableHead
                    key={head || "actions"}
                    className="bg-[#f7f9f9] px-3 py-2.5 text-[10px] font-medium tracking-[0.3px] whitespace-nowrap text-[#96a09d] uppercase first:rounded-l-md last:rounded-r-md"
                  >
                    {head}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((order) => (
                <TableRow
                  key={order.id}
                  onClick={() => setSelectedId(order.id)}
                  className="cursor-pointer border-b border-[#f0f2f2] hover:bg-[#f8fbfa]"
                >
                  <TableCell className="px-3 py-3">
                    <span className="block font-semibold text-[#34433f]">{order.id}</span>
                    <span className="mt-0.5 block text-[10px] text-ink-muted">
                      {dateLabel(order.createdAt)} · {timeLabel(order.createdAt)}
                    </span>
                  </TableCell>
                  <TableCell className="px-3 py-3">
                    <span className="block font-medium whitespace-nowrap">{order.customerName}</span>
                    <span className="mt-0.5 block text-[10px] text-ink-muted">
                      {order.recipient.name}
                    </span>
                  </TableCell>
                  <TableCell className="px-3 py-3">
                    <span className="block whitespace-nowrap">{order.recipient.zone}</span>
                    <span className="mt-0.5 block text-[10px] text-ink-muted">
                      {order.recipient.distanceKm} km
                    </span>
                  </TableCell>
                  <TableCell className="px-3 py-3">
                    <StatusBadge value={order.service} kind="service" />
                  </TableCell>
                  <TableCell className="px-3 py-3 whitespace-nowrap">
                    {kg(order.actualWeightKg ?? order.weightKg)}
                    {order.actualWeightKg ? (
                      <span className="mt-0.5 block text-[9px] text-[#b1812a]">aktual</span>
                    ) : null}
                  </TableCell>
                  <TableCell className="px-3 py-3 font-medium whitespace-nowrap">
                    {rupiah(order.fare)}
                  </TableCell>
                  <TableCell className="px-3 py-3">
                    <StatusBadge value={order.paymentStatus} kind="payment" />
                    <span className="mt-0.5 block text-[9px] text-ink-muted">{order.method}</span>
                  </TableCell>
                  <TableCell className="px-3 py-3">
                    {order.driverId ? (
                      <span className="flex items-center gap-1.5">
                        <Avatar
                          name={
                            drivers.find((driver) => driver.id === order.driverId)
                              ?.name ?? "Driver"
                          }
                          size="xs"
                        />
                        <span className="max-w-[92px] truncate text-[11px]">
                          {drivers.find((driver) => driver.id === order.driverId)
                            ?.name ?? "Driver"}
                        </span>
                      </span>
                    ) : (
                      <span className="text-[10px] text-[#a5aeac]">Belum ada</span>
                    )}
                  </TableCell>
                  <TableCell className="px-3 py-3">
                    <StatusBadge value={order.status} />
                  </TableCell>
                  <TableCell className="px-2 py-3" onClick={(event) => event.stopPropagation()}>
                    <RowMenu order={order} onOpen={() => setSelectedId(order.id)} />
                  </TableCell>
                </TableRow>
              ))}
              {!rows.length ? (
                <TableRow className="hover:bg-transparent">
                  <TableCell colSpan={10} className="px-4 py-14 text-center">
                    {orders.length === 0 ? (
                      <>
                        <p className="text-[12px] font-medium text-ink">
                          Belum ada order
                        </p>
                        <p className="mt-1 text-[11px] text-ink-muted">
                          {canManageOrders
                            ? "Buat order pertama setelah customer dan armada tersedia."
                            : "Order akan muncul setelah Operator membuatnya."}
                        </p>
                        <div className="mt-3 flex justify-center">
                          {canManageOrders ? <CreateOrderDialog /> : null}
                        </div>
                      </>
                    ) : (
                      <>
                        <p className="text-[12px] font-medium text-ink">
                          Order tidak ditemukan
                        </p>
                        <p className="mt-1 text-[11px] text-ink-muted">
                          Ubah kata kunci atau reset filter untuk melihat semua
                          order.
                        </p>
                        <ActionButton
                          variant="outline"
                          className="mt-3"
                          onClick={resetFilters}
                        >
                          Reset filter
                        </ActionButton>
                      </>
                    )}
                  </TableCell>
                </TableRow>
              ) : null}
            </TableBody>
          </Table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-3">
          <p className="text-[10px] text-ink-muted">
            Menampilkan{" "}
            <b className="font-medium text-ink">
              {filtered.length ? (currentPage - 1) * PAGE_SIZE + 1 : 0}–
              {Math.min(currentPage * PAGE_SIZE, filtered.length)}
            </b>{" "}
            dari {filtered.length} order
          </p>
          <div className="flex items-center gap-1.5">
            <IconButton
              aria-label="Halaman sebelumnya"
              className="size-7 bg-white ring-1 ring-line disabled:opacity-40"
              disabled={currentPage <= 1}
              onClick={() => setPage((value) => Math.max(1, value - 1))}
            >
              <ChevronLeft className="size-3.5" />
            </IconButton>
            <span className="px-1 text-[10px] text-ink-muted">
              {currentPage} / {totalPages}
            </span>
            <IconButton
              aria-label="Halaman berikutnya"
              className="size-7 bg-white ring-1 ring-line disabled:opacity-40"
              disabled={currentPage >= totalPages}
              onClick={() => setPage((value) => Math.min(totalPages, value + 1))}
            >
              <ChevronRight className="size-3.5" />
            </IconButton>
          </div>
        </div>
      </Panel>

      <Sheet
        open={Boolean(selected)}
        onOpenChange={(open) => {
          if (!open) setSelectedId(null);
        }}
      >
        <SheetContent
          side="right"
          className="w-full gap-0 overflow-y-auto border-0 bg-white p-0 data-[side=right]:sm:max-w-[520px]"
        >
          <SheetTitle className="sr-only">Detail order {selected?.id}</SheetTitle>
          <SheetDescription className="sr-only">
            Rincian order, driver, pembayaran, dan riwayat status.
          </SheetDescription>
          {selected ? <OrderDetail key={selected.id} order={selected} /> : null}
        </SheetContent>
      </Sheet>
    </>
  );
}

function RowMenu({ order, onOpen }: { order: Order; onOpen: () => void }) {
  const {
    setOrderStatus,
    assignOrder,
    drivers,
    vehicles,
    fitChecks,
    p2hChecks,
    today,
  } = useJams();
  const profile = useSessionProfile();
  const canManageOrders = can(profile.role, "order.manage");
  const [pending, startTransition] = useTransition();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <button
            type="button"
            aria-label={`Aksi untuk ${order.id}`}
            className="grid size-7 place-items-center rounded-full text-ink-muted transition-colors hover:bg-[#eef3f1] hover:text-ink"
            disabled={pending}
          />
        }
      >
        <EllipsisVertical className="size-4" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuItem onClick={onOpen}>Lihat detail</DropdownMenuItem>
        <DropdownMenuItem
          render={<Link href={`/order/${order.id}`} />}
        >
          Buka halaman order
        </DropdownMenuItem>
        {canManageOrders ? (
          <>
            <DropdownMenuSeparator />
            {order.status === "Menunggu" ? (
              <DropdownMenuItem
                disabled={pending}
                onClick={() =>
                  startTransition(async () => {
                    await setOrderStatus(order.id, "Divalidasi");
                  })
                }
              >
                Validasi order
              </DropdownMenuItem>
            ) : null}
            {order.status === "Divalidasi" ? (
              <DropdownMenuItem
                disabled={pending}
                onClick={() =>
                  startTransition(async () => {
                    const candidate = drivers.find(
                      (item) =>
                        evaluateDriverReadiness({
                          driver: item,
                          vehicles,
                          fitChecks,
                          p2hChecks,
                          today,
                        }).ready,
                    );
                    if (!candidate) {
                      toast.error(
                        "Belum ada driver yang siap bertugas hari ini",
                        {
                          description:
                            "Driver harus lulus Fit to Work dan P2H kendaraan hari ini.",
                        },
                      );
                      return;
                    }
                    await assignOrder(order.id, candidate.id);
                  })
                }
              >
                Tugaskan driver tersedia
              </DropdownMenuItem>
            ) : null}
            {order.status === "Menunggu" || order.status === "Divalidasi" ? (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  disabled={pending}
                  onClick={() =>
                    startTransition(async () => {
                      await setOrderStatus(
                        order.id,
                        "Dibatalkan",
                        "Dibatalkan dari daftar order",
                      );
                    })
                  }
                  className="text-[#c2553f]"
                >
                  Batalkan order
                </DropdownMenuItem>
              </>
            ) : null}
          </>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
