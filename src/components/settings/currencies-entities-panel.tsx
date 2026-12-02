"use client";

import * as React from "react";
import {
  Banknote,
  Building2,
  Plus,
  Pencil,
  Trash2,
  X,
  Globe,
  Check,
  RefreshCw,
} from "lucide-react";
import { ModernSelect, SelectOption } from "@/components/ui/modern-select";
import { StatusPill } from "@/components/ui/compact-primitives";
import { ToggleSwitch, useAppFeedback } from "@/components/ui/app-feedback";

interface CurrencyItem {
  code: string;
  name: string;
  symbol: string;
  decimalPlaces: number;
  isBaseCurrency: boolean;
  isActive: boolean;
  exchangeRate: string;
  rateSource: string;
}

interface EntityItem {
  id: string;
  name: string;
  legalName: string;
  registrationNumber: string;
  taxPin: string;
  entityType: string;
  currencyCode: string;
  countryId: string;
  countryName: string;
  countryCode: string;
  industry: string;
  email: string;
  phone: string;
  status: string;
}

interface CountryItem {
  id: string;
  code: string;
  name: string;
  currencyCode: string | null;
}

const ENTITY_TYPE_OPTIONS: SelectOption[] = [
  { value: "private_limited", label: "Private Limited Company (Ltd)" },
  { value: "public_limited", label: "Public Limited Company (PLC)" },
  { value: "llc", label: "Limited Liability Company (LLC)" },
  { value: "corporation", label: "Corporation (Inc / Corp)" },
  { value: "partnership", label: "Partnership / LLP" },
  { value: "ngo", label: "Non-Profit / NGO" },
];

const ENTITY_STATUS_OPTIONS: SelectOption[] = [
  { value: "active", label: "Active Operating Entity" },
  { value: "inactive", label: "Inactive / Dormant" },
];

export function CurrenciesEntitiesPanel({
  onCurrenciesUpdated,
}: {
  onCurrenciesUpdated?: () => void;
}) {
  const { notify, confirm } = useAppFeedback();

  const [currencies, setCurrencies] = React.useState<CurrencyItem[]>([]);
  const [baseCurrency, setBaseCurrency] = React.useState("USD");
  const [entities, setEntities] = React.useState<EntityItem[]>([]);
  const [countries, setCountries] = React.useState<CountryItem[]>([]);
  const [loading, setLoading] = React.useState(true);

  // Currency Modal State
  const [currencyModalOpen, setCurrencyModalOpen] = React.useState(false);
  const [editingCurrencyCode, setEditingCurrencyCode] = React.useState<string | null>(null);
  const [cCode, setCCode] = React.useState("");
  const [cName, setCName] = React.useState("");
  const [cSymbol, setCSymbol] = React.useState("");
  const [cDecimals, setCDecimals] = React.useState("2");
  const [cRate, setCRate] = React.useState("1");
  const [cIsBase, setCIsBase] = React.useState(false);
  const [cIsActive, setCIsActive] = React.useState(true);
  const [savingCurrency, setSavingCurrency] = React.useState(false);

  // Entity Modal State
  const [entityModalOpen, setEntityModalOpen] = React.useState(false);
  const [editingEntityId, setEditingEntityId] = React.useState<string | null>(null);
  const [eName, setEName] = React.useState("");
  const [eLegalName, setELegalName] = React.useState("");
  const [eReg, setEReg] = React.useState("");
  const [eTaxPin, setETaxPin] = React.useState("");
  const [eType, setEType] = React.useState("private_limited");
  const [eCountryId, setECountryId] = React.useState("");
  const [eCurrency, setECurrency] = React.useState("KES");
  const [eIndustry, setEIndustry] = React.useState("");
  const [eEmail, setEEmail] = React.useState("");
  const [ePhone, setEPhone] = React.useState("");
  const [eStatus, setEStatus] = React.useState("active");
  const [savingEntity, setSavingEntity] = React.useState(false);

  const loadData = React.useCallback(async () => {
    setLoading(true);
    try {
      const [curRes, entRes] = await Promise.all([
        fetch("/api/v1/settings/currencies", { cache: "no-store" }),
        fetch("/api/v1/settings/entities", { cache: "no-store" }),
      ]);
      const [curJson, entJson] = await Promise.all([curRes.json(), entRes.json()]);
      if (curJson?.success) {
        setCurrencies(curJson.data || []);
        setBaseCurrency(curJson.baseCurrency || "USD");
      }
      if (entJson?.success) {
        setEntities(entJson.data || []);
        setCountries(entJson.countries || []);
      }
    } catch {
      notify("Unable to load currencies and operating entities.", "error");
    } finally {
      setLoading(false);
    }
  }, [notify]);

  React.useEffect(() => {
    loadData();
  }, [loadData]);

  // Currency Handlers
  const openAddCurrency = () => {
    setEditingCurrencyCode(null);
    setCCode("");
    setCName("");
    setCSymbol("");
    setCDecimals("2");
    setCRate("1");
    setCIsBase(false);
    setCIsActive(true);
    setCurrencyModalOpen(true);
  };

  const openEditCurrency = (item: CurrencyItem) => {
    setEditingCurrencyCode(item.code);
    setCCode(item.code);
    setCName(item.name);
    setCSymbol(item.symbol);
    setCDecimals(String(item.decimalPlaces));
    setCRate(item.exchangeRate || "1");
    setCIsBase(item.isBaseCurrency);
    setCIsActive(item.isActive);
    setCurrencyModalOpen(true);
  };

  const handleSaveCurrency = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingCurrency(true);
    try {
      const isEdit = Boolean(editingCurrencyCode);
      const url = isEdit
        ? `/api/v1/settings/currencies/${encodeURIComponent(editingCurrencyCode!)}`
        : "/api/v1/settings/currencies";
      const res = await fetch(url, {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: cCode.trim().toUpperCase(),
          name: cName.trim(),
          symbol: cSymbol.trim(),
          decimalPlaces: Number(cDecimals) || 0,
          exchangeRate: Number(cRate) || 1,
          isBaseCurrency: cIsBase,
          isActive: cIsActive,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        notify(json?.error?.message || "Failed to save currency.", "error");
        return;
      }
      notify(isEdit ? `Updated currency ${cCode.toUpperCase()}.` : `Added currency ${cCode.toUpperCase()}.`, "success");
      setCurrencyModalOpen(false);
      await loadData();
      onCurrenciesUpdated?.();
    } catch {
      notify("Network error saving currency.", "error");
    } finally {
      setSavingCurrency(false);
    }
  };

  const handleToggleCurrencyActive = async (item: CurrencyItem, nextActive: boolean) => {
    if (item.isBaseCurrency && !nextActive) {
      notify("Base reporting currency cannot be disabled.", "warning");
      return;
    }
    setCurrencies((prev) =>
      prev.map((c) => (c.code === item.code ? { ...c, isActive: nextActive } : c))
    );
    const res = await fetch(`/api/v1/settings/currencies/${encodeURIComponent(item.code)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: nextActive }),
    });
    if (res.ok) {
      notify(`${item.code} ${nextActive ? "enabled" : "disabled"}.`, "success");
      onCurrenciesUpdated?.();
    } else {
      await loadData();
      notify("Admin permission required to modify currencies.", "error");
    }
  };

  const handleDeleteCurrency = async (item: CurrencyItem) => {
    const ok = await confirm({
      title: `Remove currency ${item.code}?`,
      description: `${item.code} (${item.name}) will be removed from selectable platform currencies.`,
      confirmLabel: "Remove Currency",
      variant: "danger",
    });
    if (!ok) return;
    const res = await fetch(`/api/v1/settings/currencies/${encodeURIComponent(item.code)}`, {
      method: "DELETE",
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      notify(json?.error?.message || "Cannot delete currency.", "error");
      return;
    }
    notify(`Removed currency ${item.code}.`, "success");
    await loadData();
    onCurrenciesUpdated?.();
  };

  // Entity Handlers
  const openAddEntity = () => {
    setEditingEntityId(null);
    setEName("");
    setELegalName("");
    setEReg("");
    setETaxPin("");
    setEType("private_limited");
    setECountryId(countries[0]?.id || "");
    setECurrency(baseCurrency || "KES");
    setEIndustry("");
    setEEmail("");
    setEPhone("");
    setEStatus("active");
    setEntityModalOpen(true);
  };

  const openEditEntity = (ent: EntityItem) => {
    setEditingEntityId(ent.id);
    setEName(ent.name);
    setELegalName(ent.legalName);
    setEReg(ent.registrationNumber);
    setETaxPin(ent.taxPin);
    setEType(ent.entityType || "private_limited");
    setECountryId(ent.countryId || "");
    setECurrency(ent.currencyCode || "KES");
    setEIndustry(ent.industry || "");
    setEEmail(ent.email || "");
    setEPhone(ent.phone || "");
    setEStatus(ent.status || "active");
    setEntityModalOpen(true);
  };

  const handleSaveEntity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!eName.trim()) return;
    setSavingEntity(true);
    try {
      const isEdit = Boolean(editingEntityId);
      const url = isEdit
        ? `/api/v1/settings/entities/${encodeURIComponent(editingEntityId!)}`
        : "/api/v1/settings/entities";
      const res = await fetch(url, {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: eName.trim(),
          legalName: eLegalName.trim() || eName.trim(),
          registrationNumber: eReg.trim(),
          taxPin: eTaxPin.trim(),
          entityType: eType,
          countryId: eCountryId || null,
          currencyCode: eCurrency,
          industry: eIndustry.trim(),
          email: eEmail.trim(),
          phone: ePhone.trim(),
          status: eStatus,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        notify(json?.error?.message || "Failed to save operating entity.", "error");
        return;
      }
      notify(isEdit ? `Updated entity "${eName.trim()}".` : `Created operating entity "${eName.trim()}".`, "success");
      setEntityModalOpen(false);
      await loadData();
    } catch {
      notify("Network error saving entity.", "error");
    } finally {
      setSavingEntity(false);
    }
  };

  const currencySelectOptions: SelectOption[] = currencies
    .filter((c) => c.isActive)
    .map((c) => ({ value: c.code, label: `${c.code} — ${c.name} (${c.symbol})` }));

  const countrySelectOptions: SelectOption[] = countries.map((ct) => ({
    value: ct.id,
    label: `${ct.name} (${ct.code})`,
  }));

  return (
    <div className="space-y-5">
      {/* SECTION 1: OPERATING ENTITIES CONFIGURATION */}
      <div className="rounded-xl border border-border bg-card overflow-hidden shadow-2xs">
        <div className="px-5 py-3.5 border-b border-border flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-[13.5px] font-semibold text-foreground flex items-center gap-2">
              <Building2 className="size-4 text-primary" />
              <span>Platform Operating Entities ({entities.length})</span>
            </h2>
            <p className="text-[11.5px] text-muted-foreground mt-0.5">
              Configure group subsidiary companies, base currencies, tax identifiers, and isolation status.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadData}
              className="inline-flex items-center justify-center h-8 w-8 rounded-lg border border-border bg-background text-muted-foreground hover:text-foreground hover:bg-muted"
              title="Refresh"
            >
              <RefreshCw className={`size-3.5 ${loading ? "animate-spin" : ""}`} />
            </button>
            <button
              type="button"
              onClick={openAddEntity}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-primary text-primary-foreground text-[12px] font-medium hover:bg-primary/90 shadow-2xs"
            >
              <Plus className="size-3.5" />
              <span>Configure Entity</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-[12px] text-left">
            <thead className="bg-muted/35 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground border-b border-border">
              <tr>
                <th className="px-4 py-2.5">Operating Entity</th>
                <th className="px-4 py-2.5">Jurisdiction</th>
                <th className="px-4 py-2.5">Reg # / Tax PIN</th>
                <th className="px-4 py-2.5">Currency</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5 text-right">Configure</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {entities.map((ent) => (
                <tr key={ent.id} className="hover:bg-muted/20 transition-colors">
                  <td className="px-4 py-2.5">
                    <div className="font-medium text-foreground">{ent.name}</div>
                    <div className="text-[11px] text-muted-foreground">{ent.legalName}</div>
                  </td>
                  <td className="px-4 py-2.5 text-foreground">
                    {ent.countryName ? (
                      <span className="inline-flex items-center gap-1">
                        <Globe className="size-3 text-muted-foreground" />
                        <span>{ent.countryName}</span>
                      </span>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="px-4 py-2.5 font-mono text-[11px] text-muted-foreground">
                    <div>{ent.registrationNumber || "—"}</div>
                    <div className="text-[10.5px] opacity-80">{ent.taxPin || "No Tax PIN"}</div>
                  </td>
                  <td className="px-4 py-2.5">
                    <span className="inline-flex items-center rounded-md bg-primary/10 text-primary px-2 py-0.5 font-mono text-[11px] font-semibold">
                      {ent.currencyCode}
                    </span>
                  </td>
                  <td className="px-4 py-2.5">
                    <StatusPill
                      tone={ent.status === "active" ? "success" : "neutral"}
                      label={ent.status === "active" ? "Active" : "Inactive"}
                    />
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => openEditEntity(ent)}
                      className="inline-flex items-center gap-1 h-7 rounded-md border border-border bg-card px-2.5 text-[11px] font-medium text-foreground hover:bg-muted"
                    >
                      <Pencil className="size-3 text-primary" />
                      <span>Edit</span>
                    </button>
                  </td>
                </tr>
              ))}
              {!loading && entities.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">
                    No operating entities configured yet. Click &ldquo;Configure Entity&rdquo; to add one.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* SECTION 2: CURRENCIES & EXCHANGE RATES CRUD */}
      <div className="rounded-xl border border-border bg-card overflow-hidden shadow-2xs">
        <div className="px-5 py-3.5 border-b border-border flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-[13.5px] font-semibold text-foreground flex items-center gap-2">
              <Banknote className="size-4 text-primary" />
              <span>Currencies &amp; Exchange Rates ({currencies.length})</span>
            </h2>
            <p className="text-[11.5px] text-muted-foreground mt-0.5">
              Manage active ISO-4217 currencies and reporting exchange rates relative to base currency ({baseCurrency}).
            </p>
          </div>
          <button
            type="button"
            onClick={openAddCurrency}
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-primary text-primary-foreground text-[12px] font-medium hover:bg-primary/90 shadow-2xs"
          >
            <Plus className="size-3.5" />
            <span>Add Currency</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-[12px] text-left">
            <thead className="bg-muted/35 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground border-b border-border">
              <tr>
                <th className="px-4 py-2.5">ISO Code</th>
                <th className="px-4 py-2.5">Currency Name</th>
                <th className="px-4 py-2.5">Symbol</th>
                <th className="px-4 py-2.5">Decimals</th>
                <th className="px-4 py-2.5">Rate (1 {baseCurrency} =)</th>
                <th className="px-4 py-2.5">Active</th>
                <th className="px-4 py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {currencies.map((cur) => (
                <tr key={cur.code} className="hover:bg-muted/20 transition-colors">
                  <td className="px-4 py-2.5">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono font-semibold text-foreground">{cur.code}</span>
                      {cur.isBaseCurrency && <StatusPill tone="primary" label="Base" dot={false} />}
                    </div>
                  </td>
                  <td className="px-4 py-2.5 font-medium text-foreground">{cur.name}</td>
                  <td className="px-4 py-2.5 font-mono text-muted-foreground">{cur.symbol}</td>
                  <td className="px-4 py-2.5 tabular-nums text-muted-foreground">{cur.decimalPlaces}</td>
                  <td className="px-4 py-2.5 font-mono tabular-nums text-foreground">
                    {cur.isBaseCurrency ? "1.00 (Base)" : `${Number(cur.exchangeRate || 1).toLocaleString()} ${cur.code}`}
                  </td>
                  <td className="px-4 py-2.5">
                    <ToggleSwitch
                      checked={cur.isActive}
                      disabled={cur.isBaseCurrency}
                      onChange={(val) => handleToggleCurrencyActive(cur, val)}
                      label={`Toggle ${cur.code}`}
                    />
                  </td>
                  <td className="px-4 py-2.5 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditCurrency(cur)}
                        className="inline-flex items-center gap-1 h-7 rounded-md border border-border bg-card px-2 text-[11px] font-medium text-foreground hover:bg-muted"
                      >
                        <Pencil className="size-3 text-primary" />
                        <span>Edit</span>
                      </button>
                      {!cur.isBaseCurrency && (
                        <button
                          type="button"
                          onClick={() => handleDeleteCurrency(cur)}
                          className="inline-flex items-center justify-center h-7 w-7 rounded-md border border-border bg-card text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                          title={`Remove ${cur.code}`}
                        >
                          <Trash2 className="size-3" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ADD / EDIT CURRENCY MODAL */}
      {currencyModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-[2px] p-4">
          <div className="w-full max-w-md rounded-2xl border border-border bg-card p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-2.5 border-b border-border">
              <h3 className="text-[14px] font-semibold text-foreground">
                {editingCurrencyCode ? `Edit Currency (${editingCurrencyCode})` : "Add Platform Currency"}
              </h3>
              <button
                type="button"
                onClick={() => setCurrencyModalOpen(false)}
                className="p-1 rounded-md text-muted-foreground hover:bg-muted"
              >
                <X className="size-4" />
              </button>
            </div>

            <form onSubmit={handleSaveCurrency} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[11.5px] font-medium text-foreground block">ISO Code (3 letters) *</label>
                  <input
                    type="text"
                    required
                    maxLength={3}
                    disabled={Boolean(editingCurrencyCode)}
                    value={cCode}
                    onChange={(e) => setCCode(e.target.value.toUpperCase())}
                    placeholder="e.g. ZAR"
                    className="w-full h-8 rounded-lg border border-input bg-background px-2.5 font-mono text-[12px] uppercase disabled:opacity-60"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11.5px] font-medium text-foreground block">Symbol *</label>
                  <input
                    type="text"
                    required
                    maxLength={8}
                    value={cSymbol}
                    onChange={(e) => setCSymbol(e.target.value)}
                    placeholder="e.g. R"
                    className="w-full h-8 rounded-lg border border-input bg-background px-2.5 font-mono text-[12px]"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11.5px] font-medium text-foreground block">Currency Name *</label>
                <input
                  type="text"
                  required
                  value={cName}
                  onChange={(e) => setCName(e.target.value)}
                  placeholder="e.g. South African Rand"
                  className="w-full h-8 rounded-lg border border-input bg-background px-2.5 text-[12px]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[11.5px] font-medium text-foreground block">Decimal Places</label>
                  <input
                    type="number"
                    min={0}
                    max={4}
                    value={cDecimals}
                    onChange={(e) => setCDecimals(e.target.value)}
                    className="w-full h-8 rounded-lg border border-input bg-background px-2.5 text-[12px] tabular-nums"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11.5px] font-medium text-foreground block">
                    Rate (1 {baseCurrency} =)
                  </label>
                  <input
                    type="number"
                    step="0.0001"
                    min="0.0001"
                    disabled={cIsBase}
                    value={cIsBase ? "1" : cRate}
                    onChange={(e) => setCRate(e.target.value)}
                    className="w-full h-8 rounded-lg border border-input bg-background px-2.5 font-mono text-[12px] tabular-nums disabled:opacity-60"
                  />
                </div>
              </div>

              <div className="space-y-2 pt-1">
                <div className="flex items-center justify-between rounded-lg border border-border/80 bg-muted/15 px-3 py-2">
                  <span className="text-[12px] text-foreground">Set as Group Base Reporting Currency</span>
                  <ToggleSwitch checked={cIsBase} onChange={setCIsBase} label="Base Currency" />
                </div>
                <div className="flex items-center justify-between rounded-lg border border-border/80 bg-muted/15 px-3 py-2">
                  <span className="text-[12px] text-foreground">Active for Contracts &amp; Entities</span>
                  <ToggleSwitch checked={cIsActive} onChange={setCIsActive} label="Active Currency" />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
                <button
                  type="button"
                  onClick={() => setCurrencyModalOpen(false)}
                  className="h-8 rounded-lg border border-border px-3 text-[12px] font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCurrency}
                  className="inline-flex items-center gap-1.5 h-8 rounded-lg bg-primary px-3.5 text-[12px] font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
                >
                  <Check className="size-3.5" />
                  <span>{savingCurrency ? "Saving..." : "Save Currency"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADD / EDIT OPERATING ENTITY MODAL */}
      {entityModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-[2px] p-4">
          <div className="w-full max-w-lg rounded-2xl border border-border bg-card p-5 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-2.5 border-b border-border">
              <h3 className="text-[14px] font-semibold text-foreground">
                {editingEntityId ? `Configure Entity: ${eName}` : "Add Operating Entity"}
              </h3>
              <button
                type="button"
                onClick={() => setEntityModalOpen(false)}
                className="p-1 rounded-md text-muted-foreground hover:bg-muted"
              >
                <X className="size-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEntity} className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[11.5px] font-medium text-foreground block">Entity Display Name *</label>
                  <input
                    type="text"
                    required
                    value={eName}
                    onChange={(e) => setEName(e.target.value)}
                    placeholder="e.g. Mkataba Rwanda Ltd"
                    className="w-full h-8 rounded-lg border border-input bg-background px-2.5 text-[12px]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11.5px] font-medium text-foreground block">Registered Legal Name</label>
                  <input
                    type="text"
                    value={eLegalName}
                    onChange={(e) => setELegalName(e.target.value)}
                    placeholder="e.g. Mkataba Rwanda Limited"
                    className="w-full h-8 rounded-lg border border-input bg-background px-2.5 text-[12px]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11.5px] font-medium text-foreground block">Jurisdiction / Country</label>
                  <ModernSelect
                    value={eCountryId}
                    onChange={setECountryId}
                    options={countrySelectOptions}
                    placeholder="Select country..."
                    size="compact"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11.5px] font-medium text-foreground block">Base Currency</label>
                  <ModernSelect
                    value={eCurrency}
                    onChange={setECurrency}
                    options={currencySelectOptions}
                    placeholder="Select currency..."
                    size="compact"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11.5px] font-medium text-foreground block">Registration Number</label>
                  <input
                    type="text"
                    value={eReg}
                    onChange={(e) => setEReg(e.target.value)}
                    placeholder="e.g. CPR/2026/90124"
                    className="w-full h-8 rounded-lg border border-input bg-background px-2.5 font-mono text-[12px]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11.5px] font-medium text-foreground block">Tax PIN / VAT ID</label>
                  <input
                    type="text"
                    value={eTaxPin}
                    onChange={(e) => setETaxPin(e.target.value)}
                    placeholder="e.g. P051992200Z"
                    className="w-full h-8 rounded-lg border border-input bg-background px-2.5 font-mono text-[12px]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11.5px] font-medium text-foreground block">Entity Legal Structure</label>
                  <ModernSelect
                    value={eType}
                    onChange={setEType}
                    options={ENTITY_TYPE_OPTIONS}
                    size="compact"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11.5px] font-medium text-foreground block">Operational Status</label>
                  <ModernSelect
                    value={eStatus}
                    onChange={setEStatus}
                    options={ENTITY_STATUS_OPTIONS}
                    size="compact"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11.5px] font-medium text-foreground block">Official Contact Email</label>
                  <input
                    type="email"
                    value={eEmail}
                    onChange={(e) => setEEmail(e.target.value)}
                    placeholder="legal@entity.com"
                    className="w-full h-8 rounded-lg border border-input bg-background px-2.5 text-[12px]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11.5px] font-medium text-foreground block">Direct Phone</label>
                  <input
                    type="text"
                    value={ePhone}
                    onChange={(e) => setEPhone(e.target.value)}
                    placeholder="+254 700 000 000"
                    className="w-full h-8 rounded-lg border border-input bg-background px-2.5 text-[12px]"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
                <button
                  type="button"
                  onClick={() => setEntityModalOpen(false)}
                  className="h-8 rounded-lg border border-border px-3 text-[12px] font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEntity}
                  className="inline-flex items-center gap-1.5 h-8 rounded-lg bg-primary px-3.5 text-[12px] font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
                >
                  <Check className="size-3.5" />
                  <span>{savingEntity ? "Saving..." : "Save Entity"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
