"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { toast } from "sonner";
import {
  archiveDriverAccount as archiveDriverAccountAction,
  assignDriver as assignDriverAction,
  createCustomer as createCustomerAction,
  createDriver as createDriverAction,
  createDriverAccount as createDriverAccountAction,
  createOrder as createOrderAction,
  createVehicle as createVehicleAction,
  deleteDriverAccount as deleteDriverAccountAction,
  resetDriverPassword as resetDriverPasswordAction,
  restoreDriverAccount as restoreDriverAccountAction,
  setDriverAccountActive as setDriverAccountActiveAction,
  setDriverStatus as setDriverStatusAction,
  settleCash as settleCashAction,
  transitionOrder,
  updateDriverAccount as updateDriverAccountAction,
  verifyPayment as verifyPaymentAction,
} from "@/lib/jams/actions";
import type {
  Customer,
  Driver,
  DriverAccountUpdateInput,
  DriverStatus,
  JamsData,
  NewCustomerInput,
  NewDriverInput,
  NewOrderInput,
  NewVehicleInput,
  Order,
  OrderStatus,
  Payment,
  Vehicle,
} from "@/lib/jams/types";

interface JamsContextValue {
  customers: Customer[];
  drivers: Driver[];
  vehicles: Vehicle[];
  orders: Order[];
  payments: Payment[];
  today: string;
  accountManagementReady: boolean;
  addOrder: (input: NewOrderInput) => Promise<Order | null>;
  setOrderStatus: (
    id: string,
    status: OrderStatus,
    note?: string,
  ) => Promise<boolean>;
  assignOrder: (
    id: string,
    driverId: string,
    options?: { silent?: boolean },
  ) => Promise<boolean>;
  verifyPayment: (orderId: string) => Promise<boolean>;
  settleCash: (orderId: string) => Promise<boolean>;
  setDriverStatus: (id: string, status: DriverStatus) => Promise<boolean>;
  addCustomer: (input: NewCustomerInput) => Promise<Customer | null>;
  addDriver: (input: NewDriverInput) => Promise<Driver | null>;
  addVehicle: (input: NewVehicleInput) => Promise<Vehicle | null>;
  addDriverAccount: (
    driverId: string,
    email: string,
    password: string,
  ) => Promise<Driver | null>;
  updateDriverAccount: (
    input: DriverAccountUpdateInput,
  ) => Promise<Driver | null>;
  setDriverAccountActive: (
    driverId: string,
    active: boolean,
  ) => Promise<Driver | null>;
  archiveDriver: (driverId: string) => Promise<Driver | null>;
  restoreDriver: (driverId: string) => Promise<Driver | null>;
  resetDriverPassword: (
    driverId: string,
    password: string,
  ) => Promise<boolean>;
  deleteDriver: (driverId: string) => Promise<boolean>;
}

const JamsContext = createContext<JamsContextValue | null>(null);

export function JamsProvider({
  initialData,
  children,
}: {
  initialData: JamsData;
  children: ReactNode;
}) {
  const [customers, setCustomers] = useState<Customer[]>(initialData.customers);
  const [drivers, setDrivers] = useState<Driver[]>(initialData.drivers);
  const [vehicles, setVehicles] = useState<Vehicle[]>(initialData.vehicles);
  const [orders, setOrders] = useState<Order[]>(initialData.orders);
  const [payments, setPayments] = useState<Payment[]>(initialData.payments);

  const applyOrderBundle = useCallback(
    (bundle: { order: Order; payment: Payment | null }) => {
      setOrders((current) => {
        const exists = current.some((order) => order.id === bundle.order.id);
        return exists
          ? current.map((order) =>
              order.id === bundle.order.id ? bundle.order : order,
            )
          : [bundle.order, ...current];
      });

      const payment = bundle.payment;
      if (payment) {
        setPayments((current) => {
          const exists = current.some((item) => item.id === payment.id);
          return exists
            ? current.map((item) => (item.id === payment.id ? payment : item))
            : [payment, ...current];
        });
      }
    },
    [],
  );

  const addOrder = useCallback(
    async (input: NewOrderInput) => {
      const result = await createOrderAction(input);
      if (!result.ok) {
        toast.error("Order gagal dibuat", { description: result.error });
        return null;
      }

      applyOrderBundle(result.data);
      toast.success(`Order ${result.data.order.id} berhasil dibuat`, {
        description: `${result.data.order.customerName} · ${result.data.order.recipient.zone}`,
      });
      return result.data.order;
    },
    [applyOrderBundle],
  );

  const setOrderStatus = useCallback(
    async (id: string, status: OrderStatus, note?: string) => {
      const result = await transitionOrder(id, status, note);
      if (!result.ok) {
        toast.error("Status gagal diperbarui", { description: result.error });
        return false;
      }

      applyOrderBundle(result.data);
      toast.success(`Status ${id} diperbarui menjadi ${status}`);
      return true;
    },
    [applyOrderBundle],
  );

  const assignOrder = useCallback(
    async (
      id: string,
      driverId: string,
      options?: { silent?: boolean },
    ) => {
      const result = await assignDriverAction(id, driverId);
      if (!result.ok) {
        toast.error("Driver gagal ditugaskan", { description: result.error });
        return false;
      }

      applyOrderBundle(result.data);
      if (!options?.silent) {
        const driver = drivers.find((item) => item.id === driverId);
        toast.success(`${driver?.name ?? "Driver"} ditugaskan ke ${id}`);
      }
      return true;
    },
    [applyOrderBundle, drivers],
  );

  const verifyPayment = useCallback(
    async (orderId: string) => {
      const result = await verifyPaymentAction(orderId);
      if (!result.ok) {
        toast.error("Pembayaran gagal diverifikasi", {
          description: result.error,
        });
        return false;
      }

      applyOrderBundle(result.data);
      toast.success(`Pembayaran ${orderId} terverifikasi`);
      return true;
    },
    [applyOrderBundle],
  );

  const settleCash = useCallback(
    async (orderId: string) => {
      const result = await settleCashAction(orderId);
      if (!result.ok) {
        toast.error("Setoran gagal dikonfirmasi", {
          description: result.error,
        });
        return false;
      }

      applyOrderBundle(result.data);
      toast.success(`Setoran COD ${orderId} diterima`);
      return true;
    },
    [applyOrderBundle],
  );

  const setDriverStatus = useCallback(
    async (id: string, status: DriverStatus) => {
      const result = await setDriverStatusAction(id, status);
      if (!result.ok) {
        toast.error("Status driver gagal diperbarui", {
          description: result.error,
        });
        return false;
      }

      setDrivers((current) =>
        current.map((driver) =>
          driver.id === result.data.id ? result.data : driver,
        ),
      );
      toast.success("Status driver diperbarui");
      return true;
    },
    [],
  );

  const addCustomer = useCallback(async (input: NewCustomerInput) => {
    const result = await createCustomerAction(input);
    if (!result.ok) {
      toast.error("Customer gagal disimpan", { description: result.error });
      return null;
    }

    setCustomers((current) =>
      [...current, result.data].sort((a, b) => a.name.localeCompare(b.name)),
    );
    toast.success(`Customer ${result.data.name} ditambahkan`);
    return result.data;
  }, []);

  const addDriver = useCallback(async (input: NewDriverInput) => {
    const result = await createDriverAction(input);
    if (!result.ok) {
      toast.error("Driver gagal disimpan", { description: result.error });
      return null;
    }

    setDrivers((current) =>
      [...current, result.data].sort((a, b) => a.name.localeCompare(b.name)),
    );
    toast.success(
      input.account
        ? `Driver ${result.data.name} dan akun aplikasinya dibuat`
        : `Driver ${result.data.name} ditambahkan`,
    );
    return result.data;
  }, []);

  const addDriverAccount = useCallback(
    async (driverId: string, email: string, password: string) => {
      const result = await createDriverAccountAction(driverId, email, password);
      if (!result.ok) {
        toast.error("Akun driver gagal dibuat", {
          description: result.error,
        });
        return null;
      }

      setDrivers((current) =>
        current.map((driver) =>
          driver.id === result.data.id ? result.data : driver,
        ),
      );
      toast.success(`Akun ${result.data.email} berhasil dibuat`);
      return result.data;
    },
    [],
  );

  const updateDriverAccount = useCallback(
    async (input: DriverAccountUpdateInput) => {
      const result = await updateDriverAccountAction(input);
      if (!result.ok) {
        toast.error("Akun driver gagal diperbarui", {
          description: result.error,
        });
        return null;
      }

      setDrivers((current) =>
        current.map((driver) =>
          driver.id === result.data.id ? result.data : driver,
        ),
      );
      toast.success("Data dan akun driver diperbarui");
      return result.data;
    },
    [],
  );

  const setDriverAccountActive = useCallback(
    async (driverId: string, active: boolean) => {
      const result = await setDriverAccountActiveAction(driverId, active);
      if (!result.ok) {
        toast.error("Status akun gagal diperbarui", {
          description: result.error,
        });
        return null;
      }

      setDrivers((current) =>
        current.map((driver) =>
          driver.id === result.data.id ? result.data : driver,
        ),
      );
      toast.success(
        active ? "Akun driver diaktifkan" : "Akun driver dinonaktifkan",
      );
      return result.data;
    },
    [],
  );

  const archiveDriver = useCallback(async (driverId: string) => {
    const result = await archiveDriverAccountAction(driverId);
    if (!result.ok) {
      toast.error("Driver gagal diarsipkan", { description: result.error });
      return null;
    }

    setDrivers((current) =>
      current.map((driver) =>
        driver.id === result.data.id ? result.data : driver,
      ),
    );
    toast.success("Driver dipindahkan ke arsip");
    return result.data;
  }, []);

  const restoreDriver = useCallback(async (driverId: string) => {
    const result = await restoreDriverAccountAction(driverId);
    if (!result.ok) {
      toast.error("Driver gagal dipulihkan", { description: result.error });
      return null;
    }

    setDrivers((current) =>
      current.map((driver) =>
        driver.id === result.data.id ? result.data : driver,
      ),
    );
    toast.success("Driver berhasil dipulihkan");
    return result.data;
  }, []);

  const resetDriverPassword = useCallback(
    async (driverId: string, password: string) => {
      const result = await resetDriverPasswordAction(driverId, password);
      if (!result.ok) {
        toast.error("Password gagal direset", { description: result.error });
        return false;
      }

      setDrivers((current) =>
        current.map((driver) =>
          driver.id === driverId
            ? { ...driver, mustChangePassword: true }
            : driver,
        ),
      );
      toast.success("Password sementara berhasil dibuat");
      return true;
    },
    [],
  );

  const deleteDriver = useCallback(async (driverId: string) => {
    const result = await deleteDriverAccountAction(driverId);
    if (!result.ok) {
      toast.error("Driver gagal dihapus", { description: result.error });
      return false;
    }

    setDrivers((current) => current.filter((driver) => driver.id !== driverId));
    toast.success("Driver dan akun login dihapus permanen");
    return true;
  }, []);

  const addVehicle = useCallback(async (input: NewVehicleInput) => {
    const result = await createVehicleAction(input);
    if (!result.ok) {
      toast.error("Kendaraan gagal disimpan", { description: result.error });
      return null;
    }

    setVehicles((current) =>
      [...current, result.data].sort((a, b) => a.plate.localeCompare(b.plate)),
    );
    toast.success(`Kendaraan ${result.data.plate} ditambahkan`);
    return result.data;
  }, []);

  const value = useMemo(
    () => ({
      customers,
      drivers,
      vehicles,
      orders,
      payments,
      today: initialData.today,
      accountManagementReady: initialData.accountManagementReady,
      addOrder,
      setOrderStatus,
      assignOrder,
      verifyPayment,
      settleCash,
      setDriverStatus,
      addCustomer,
      addDriver,
      addVehicle,
      addDriverAccount,
      updateDriverAccount,
      setDriverAccountActive,
      archiveDriver,
      restoreDriver,
      resetDriverPassword,
      deleteDriver,
    }),
    [
      customers,
      drivers,
      vehicles,
      orders,
      payments,
      initialData.today,
      initialData.accountManagementReady,
      addOrder,
      setOrderStatus,
      assignOrder,
      verifyPayment,
      settleCash,
      setDriverStatus,
      addCustomer,
      addDriver,
      addVehicle,
      addDriverAccount,
      updateDriverAccount,
      setDriverAccountActive,
      archiveDriver,
      restoreDriver,
      resetDriverPassword,
      deleteDriver,
    ],
  );

  return <JamsContext.Provider value={value}>{children}</JamsContext.Provider>;
}

export function useJams() {
  const context = useContext(JamsContext);
  if (!context) throw new Error("useJams must be used inside JamsProvider");
  return context;
}
