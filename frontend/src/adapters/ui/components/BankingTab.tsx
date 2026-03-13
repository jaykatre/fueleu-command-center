import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowRightLeft, Landmark, ReceiptText, ShieldCheck, Wallet } from 'lucide-react';
import type { ICompliancePort, IBankingPort, IRoutePort } from '../../../core/ports';
import type { BankEntry, Route } from '../../../core/domain/entities';
import { computeComplianceBalance, isCompliant } from '../../../core/domain/entities';
import {
  Badge,
  Button,
  Card,
  DecisionBanner,
  EmptyState,
  ErrorAlert,
  formatCompactNumber,
  InfoAlert,
  InsightRow,
  KpiCard,
  LoadingSkeleton,
  SectionHeading,
  Select,
  SuccessAlert,
} from '../../../shared/components';

interface BankingTabProps {
  compliancePort: ICompliancePort;
  bankingPort: IBankingPort;
  routePort: IRoutePort;
}

const YEARS = [2024, 2025];

function formatCB(value: number): string {
  return `${value > 0 ? '+' : ''}${formatCompactNumber(value)}`;
}

export const BankingTab: React.FC<BankingTabProps> = ({ compliancePort, bankingPort, routePort }) => {
  const [routes, setRoutes] = useState<Route[]>([]);
  const [shipId, setShipId] = useState('R001');
  const [year, setYear] = useState(2024);
  const [cb, setCb] = useState<number | null>(null);
  const [adjustedCB, setAdjustedCB] = useState<number | null>(null);
  const [records, setRecords] = useState<BankEntry[]>([]);
  const [applyAmount, setApplyAmount] = useState('');
  const [loading, setLoading] = useState(false);
  const [recordsLoading, setRecordsLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    routePort.getRoutes().then(setRoutes).catch(error => setError(String(error)));
  }, [routePort]);

  useEffect(() => {
    if (routes.length > 0 && !routes.some(route => route.routeId === shipId)) {
      setShipId(routes[0].routeId);
      setYear(routes[0].year);
    }
  }, [routes, shipId]);

  const currentRoute = routes.find(route => route.routeId === shipId) ?? null;
  const shipOptions = routes.map(route => ({ routeId: route.routeId, year: route.year, vesselType: route.vesselType, fuelType: route.fuelType }));

  const flash = (message: string) => {
    setSuccess(message);
    window.setTimeout(() => setSuccess(null), 4500);
  };

  const loadBankingState = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const [cbResult, adjustedResult] = await Promise.all([
        compliancePort.getCB(shipId, year),
        compliancePort.getAdjustedCB(shipId, year),
      ]);
      setCb(cbResult.cbValue);
      setAdjustedCB(adjustedResult.adjustedCB);
    } catch (e) {
      setError(String(e));
    } finally {
      setLoading(false);
    }
  }, [compliancePort, shipId, year]);

  const loadRecords = useCallback(async () => {
    try {
      setRecordsLoading(true);
      const bankEntries = await bankingPort.getRecords(shipId, year);
      setRecords(bankEntries);
    } catch (e) {
      setError(String(e));
    } finally {
      setRecordsLoading(false);
    }
  }, [bankingPort, shipId, year]);

  useEffect(() => {
    loadBankingState();
    loadRecords();
  }, [loadBankingState, loadRecords]);

  const totalBanked = useMemo(() => records.reduce((sum, record) => sum + record.amountGco2eq, 0), [records]);

  const handleBank = async () => {
    if (cb === null || cb <= 0) return;
    try {
      setActionLoading('bank');
      setError(null);
      const result = await bankingPort.bankSurplus(shipId, year);
      setCb(result.cbAfter);
      setAdjustedCB(result.cbAfter);
      await loadRecords();
      flash(`Banked ${formatCompactNumber(result.banked)} gCO₂eq for ${shipId}.`);
    } catch (e) {
      setError(String(e));
    } finally {
      setActionLoading(null);
    }
  };

  const handleApply = async () => {
    const amount = Number(applyAmount);
    if (!Number.isFinite(amount) || amount <= 0) {
      setError('Enter a valid positive amount to apply.');
      return;
    }
    try {
      setActionLoading('apply');
      setError(null);
      const result = await bankingPort.applyBanked(shipId, year, amount);
      setCb(result.cbAfter);
      setAdjustedCB(result.cbAfter);
      setApplyAmount('');
      await loadRecords();
      flash(`Applied ${formatCompactNumber(result.applied)} gCO₂eq against ${shipId}.`);
    } catch (e) {
      setError(String(e));
    } finally {
      setActionLoading(null);
    }
  };

  const computedSuggestion = currentRoute
    ? computeComplianceBalance(currentRoute.ghgIntensity, currentRoute.fuelConsumption)
    : null;

  return (
    <div className="space-y-6 animate-in">
      <SectionHeading
        eyebrow="Article 20"
        title="Banking control room"
        description="Treat banking like a ledger, not a button demo. Review a vessel's raw compliance balance, registered banked amount, and the post-application state before committing an action."
      />

      {error && <ErrorAlert message={error} onDismiss={() => setError(null)} />}
      {success && <SuccessAlert message={success} />}

      <div className="grid gap-6 xl:grid-cols-[1.1fr,1fr]">
        <Card glow>
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-[11px] uppercase tracking-[0.24em] text-cyan-300">Banking workspace</p>
              <h3 className="mt-1 text-lg font-semibold text-white">Select ship and operational year</h3>
            </div>
            <Badge variant="info">Route-backed context</Badge>
          </div>

          <div className="mt-5 grid gap-4 md:grid-cols-3">
            <Select label="Ship / Route" value={shipId} onChange={event => setShipId(event.target.value)}>
              {shipOptions.map(option => (
                <option key={option.routeId} value={option.routeId}>
                  {option.routeId}
                </option>
              ))}
            </Select>
            <Select label="Year" value={year} onChange={event => setYear(Number(event.target.value))}>
              {YEARS.map(value => (
                <option key={value}>{value}</option>
              ))}
            </Select>
            <div className="flex items-end">
              <Button variant="secondary" onClick={() => { loadBankingState(); loadRecords(); }} disabled={loading || recordsLoading} className="w-full">
                Refresh banking state
              </Button>
            </div>
          </div>

          {currentRoute && (
            <div className="mt-5 grid gap-4 md:grid-cols-3">
              <div className="rounded-2xl border border-ocean-700 bg-ocean-950/50 p-4">
                <p className="text-[11px] uppercase tracking-[0.22em] text-ocean-400">Vessel profile</p>
                <p className="mt-3 text-lg font-semibold text-white">{currentRoute.vesselType}</p>
                <p className="mt-1 text-sm text-ocean-400">Fuel {currentRoute.fuelType} · {currentRoute.distance.toLocaleString()} km</p>
              </div>
              <div className="rounded-2xl border border-ocean-700 bg-ocean-950/50 p-4">
                <p className="text-[11px] uppercase tracking-[0.22em] text-ocean-400">Intensity status</p>
                <p className={`mt-3 text-lg font-semibold ${isCompliant(currentRoute.ghgIntensity) ? 'text-emerald-300' : 'text-rose-300'}`}>
                  {currentRoute.ghgIntensity.toFixed(2)} gCO₂e/MJ
                </p>
                <p className="mt-1 text-sm text-ocean-400">{isCompliant(currentRoute.ghgIntensity) ? 'Eligible surplus candidate' : 'Deficit recovery candidate'}</p>
              </div>
              <div className="rounded-2xl border border-ocean-700 bg-ocean-950/50 p-4">
                <p className="text-[11px] uppercase tracking-[0.22em] text-ocean-400">Theoretical CB</p>
                <p className={`mt-3 text-lg font-semibold ${(computedSuggestion ?? 0) >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
                  {computedSuggestion === null ? '—' : formatCB(computedSuggestion)}
                </p>
                <p className="mt-1 text-sm text-ocean-400">Computed from route intensity and fuel use</p>
              </div>
            </div>
          )}
        </Card>

        <Card>
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-[11px] uppercase tracking-[0.24em] text-cyan-300">Operator guidance</p>
              <h3 className="mt-1 text-lg font-semibold text-white">When to bank vs apply</h3>
            </div>
            <Landmark className="h-5 w-5 text-ocean-400" />
          </div>
          <div className="mt-5 space-y-4 text-sm text-ocean-300">
            <p><span className="font-semibold text-white">Bank</span> when a route carries positive CB and you want to preserve surplus.</p>
            <p><span className="font-semibold text-white">Apply</span> when a deficit route already has banked balance and you want to reduce the exposure.</p>
            <p>The current backend stores bank entries but still uses in-memory persistence. For a final company-ready submission, this must move to a real database ledger.</p>
          </div>
          <div className="mt-5 rounded-2xl border border-ocean-700 bg-ocean-950/60 p-4">
            <div className="flex items-center gap-2 text-white"><Wallet className="h-4 w-4 text-cyan-300" />Ledger snapshot</div>
            <p className="mt-2 text-sm text-ocean-400">Total available banked amount for current selection:</p>
            <p className="mt-3 text-3xl font-semibold text-white">{formatCB(totalBanked)}</p>
          </div>
        </Card>
      </div>

      {loading ? (
        <LoadingSkeleton rows={3} />
      ) : cb !== null ? (
        <>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <KpiCard
              label="Raw CB"
              value={formatCB(cb)}
              variant={cb >= 0 ? 'compliant' : 'deficit'}
              sublabel="Current computed compliance balance"
            />
            <KpiCard
              label="Bank ledger"
              value={formatCB(totalBanked)}
              variant={totalBanked > 0 ? 'compliant' : 'default'}
              sublabel="Amount sitting in bank entries"
            />
            <KpiCard
              label="Adjusted CB"
              value={adjustedCB === null ? '—' : formatCB(adjustedCB)}
              variant={(adjustedCB ?? 0) >= 0 ? 'compliant' : 'deficit'}
              sublabel="CB after considering bank balance"
            />
            <KpiCard
              label="Entry count"
              value={records.length}
              sublabel="Number of ledger records for this route/year"
            />
          </div>

          <div className="grid gap-6 xl:grid-cols-[1.1fr,1fr]">
            <Card glow>
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.24em] text-cyan-300">Transaction actions</p>
                  <h3 className="mt-1 text-lg font-semibold text-white">Commit banking decisions</h3>
                </div>
                <Badge variant={cb > 0 ? 'compliant' : 'warning'}>{cb > 0 ? 'Bankable' : 'Needs application'}</Badge>
              </div>

              <div className="mt-5 grid gap-4 md:grid-cols-2">
                <div className="rounded-2xl border border-ocean-700 bg-ocean-950/50 p-5">
                  <div className="flex items-center gap-2 text-white"><ShieldCheck className="h-4 w-4 text-emerald-300" />Bank surplus</div>
                  <p className="mt-3 text-sm text-ocean-400">Move positive CB into the banking register for later use. This sets the compliance record toward zero in the current implementation.</p>
                  <Button onClick={handleBank} disabled={cb <= 0 || actionLoading === 'bank'} className="mt-5 w-full">
                    {actionLoading === 'bank' ? 'Banking...' : `Bank ${cb > 0 ? formatCompactNumber(cb) : '0'} gCO₂eq`}
                  </Button>
                  {cb <= 0 && <p className="mt-2 text-xs text-rose-300">Only positive CB can be banked.</p>}
                </div>

                <div className="rounded-2xl border border-ocean-700 bg-ocean-950/50 p-5">
                  <div className="flex items-center gap-2 text-white"><ArrowRightLeft className="h-4 w-4 text-amber-300" />Apply banked amount</div>
                  <p className="mt-3 text-sm text-ocean-400">Use existing banked surplus to improve the current route balance.</p>
                  <input
                    type="number"
                    value={applyAmount}
                    onChange={event => setApplyAmount(event.target.value)}
                    placeholder="Amount in gCO₂eq"
                    className="mt-4 w-full rounded-xl border border-ocean-600 bg-ocean-800/80 px-3 py-2.5 text-sm text-ocean-100 outline-none transition focus:border-ocean-400"
                  />
                  <Button variant="secondary" onClick={handleApply} disabled={actionLoading === 'apply' || !applyAmount} className="mt-4 w-full">
                    {actionLoading === 'apply' ? 'Applying...' : 'Apply banked amount'}
                  </Button>
                  <p className="mt-2 text-xs text-ocean-500">Available to apply: {formatCB(totalBanked)}</p>
                </div>
              </div>

              <div className="mt-5">
                <DecisionBanner
                  tone={(adjustedCB ?? cb) >= 0 ? 'good' : cb > 0 ? 'neutral' : 'bad'}
                  title={(adjustedCB ?? cb) >= 0 ? 'Current banking position is viable.' : 'Current banking position still carries deficit exposure.'}
                  detail={(adjustedCB ?? cb) >= 0 ? 'You can preserve surplus for future years or keep the ship available for pooling support.' : totalBanked > 0 ? 'Apply additional banked amount or consider pooling if deficit remains.' : 'This route needs incoming support — either future banked surplus or pool allocation.'}
                />
              </div>
            </Card>

            <Card>
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.24em] text-cyan-300">Ledger detail</p>
                  <h3 className="mt-1 text-lg font-semibold text-white">Bank entries</h3>
                </div>
                <ReceiptText className="h-5 w-5 text-ocean-400" />
              </div>
              {recordsLoading ? (
                <div className="mt-5"><LoadingSkeleton rows={4} /></div>
              ) : records.length === 0 ? (
                <div className="mt-5">
                  <EmptyState title="No bank records yet" description="Once surplus is banked, the ledger history will appear here for this route and year." />
                </div>
              ) : (
                <div className="mt-5 space-y-3">
                  {records.map((record, index) => (
                    <div key={record.id} className="rounded-2xl border border-ocean-700 bg-ocean-950/50 p-4">
                      <div className="flex items-center justify-between gap-4">
                        <div>
                          <p className="text-sm font-semibold text-white">Bank entry #{index + 1}</p>
                          <p className="mt-1 text-xs text-ocean-500">{record.shipId} · Year {record.year}</p>
                        </div>
                        <Badge variant="compliant">{formatCB(record.amountGco2eq)}</Badge>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="mt-5 space-y-2">
                <InsightRow label="Total records" value={records.length} />
                <InsightRow label="Total banked" value={formatCB(totalBanked)} emphasis />
                <InsightRow label="Recommended interpretation" value={cb > 0 ? 'Preserve surplus now, deploy later.' : 'Inspect ledger before attempting recovery.'} />
              </div>
            </Card>
          </div>
        </>
      ) : (
        <EmptyState title="Banking state unavailable" description="Select a valid route and year to compute compliance balance and load banking records." />
      )}

      <InfoAlert
        title="Honest architecture note"
        description="This UI now feels like an operational tool, but the current repository layer is still in-memory. For an actual placement submission, replace that adapter with PostgreSQL-backed persistence before you claim backend completeness."
      />
    </div>
  );
};
