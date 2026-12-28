import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { usePeriodsManagement, type PeriodRow } from "./usePeriodsManagement";
import { useOfferingsManagement } from "./useOfferingsManagement";
import { useConfirm } from "./useConfirm";
import type { TabItem } from "../components/Tabs/Tabs";

export type PeriodsTab = "periods" | "offerings";

/** Composition for the "Inscripciones y mesas" screen (tabs + cross-navigation). */
export function usePeriodsPage() {
  const [searchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState<PeriodsTab>(() =>
    searchParams.get("tab") === "offerings" ? "offerings" : "periods",
  );
  const confirm = useConfirm();
  const reloadOfferingsRef = useRef<(() => void) | null>(null);
  const handlePeriodCreated = useCallback(() => {
    reloadOfferingsRef.current?.();
  }, []);
  const periods = usePeriodsManagement(handlePeriodCreated);
  const offerings = useOfferingsManagement(periods.periods, periods.reload, confirm.request, {
    initialPeriodFilter: searchParams.get("periodo") ?? "",
    initialUnassignedOnly: searchParams.get("sinDocente") === "1",
  });
  useEffect(() => {
    reloadOfferingsRef.current = offerings.reload;
  }, [offerings.reload]);

  const tabs: TabItem[] = [
    { id: "periods", label: "Períodos", count: periods.periods.length },
    { id: "offerings", label: "Materias y mesas", count: offerings.offerings.length },
  ];

  const onTabChange = (id: string) => setActiveTab(id === "offerings" ? "offerings" : "periods");

  const viewOfferings = (period: PeriodRow) => {
    offerings.setPeriodFilter(period.id);
    setActiveTab("offerings");
  };

  return {
    tabs,
    activeTab,
    onTabChange,
    periods,
    offerings,
    viewOfferings,
    confirmModal: confirm.modalProps,
  };
}
