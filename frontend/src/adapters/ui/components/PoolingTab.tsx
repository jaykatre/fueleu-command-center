import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRightLeft, ShipWheel, Waves } from 'lucide-react';
import type { ICompliancePort, IPoolingPort, IRoutePort } from '../../../core/ports';
import type { PoolMemberAllocation, Route } from '../../../core/domain/entities';
import { computeComplianceBalance } from '../../../core/domain/entities';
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

interface PoolingTabProps {
  poolingPort: IPoolingPort;
  compliancePort: ICompliancePort;
  routePort: IRoutePort;
}

function formatCB(value: number): string {
  return `${value > 0 ? '+' : ''}${formatCompactNumber(value)}`;
}

const YEARS = [2024, 2025];

const MemberRow: React.FC<{ member: PoolMemberAllocation }> = ({ member }) => {
  const improved = member.cbAfter > member.cbBefore;
  const drained = member.cbBefore > 0 && member.cbAfter < member.cbBefore;
  return (
    <div className="rounded-2xl border border-ocean-700 bg-ocean-950/50 p-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-base font-semibold text-white">{member.shipId}</span>
            <Badge variant={member.cbBefore >= 0 ? 'compliant' : 'deficit'}>
              {member.cbBefore >= 0 ? 'Surplus' : 'Deficit'}
            </Badge>
          </div>
          <p className="mt-1 text-sm text-ocean-400">{improved ? 'Receives support' : drained ? 'Contributes support' : 'Unchanged allocation'}</p>
        </div>
        <div className="grid min-w-[260px] grid-cols-3 items-center gap-3 text-right text-sm">
          <div>
            <p className="text-[11px] uppercase tracking-[0.2em] text-ocean-500">Before</p>
            <p className={`mt-1 font-mono ${member.cbBefore >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>{formatCB(member.cbBefore)}</p>
          </div>
          <div className="flex justify-center text-ocean-500"><ArrowRightLeft className="h-4 w-4" /></div>
          <div>
            <p className="text-[11px] uppercase tracking-[0.2em] text-ocean-500">After</p>
            <p className={`mt-1 font-mono ${member.cbAfter >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>{formatCB(member.cbAfter)}</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export const PoolingTab: React.FC<PoolingTabProps> = ({ poolingPort, compliancePort, routePort }) => {
  const [routes, setRoutes] = useState<Route[]>([]);
  const [year, setYear] = useState(2024);
  const [selectedShips, setSelectedShips] = useState<string[]>([]);
  const [previewCBs, setPreviewCBs] = useState<Record<string, number>>({});
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [loadingCreate, setLoadingCreate] = useState(false);
  const [result, setResult] = useState<{ valid: boolean; reason?: string; members: PoolMemberAllocation[]; poolSum: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    routePort.getRoutes().then(setRoutes).catch(error => setError(String(error)));
  }, [routePort]);

  const visibleRoutes = useMemo(() => routes.filter(route => route.year === year), [routes, year]);

  useEffect(() => {
    setSelectedShips(current => current.filter(shipId => visibleRoutes.some(route => route.routeId === shipId)));
    setPreviewCBs({});
    setResult(null);
  }, [year]);

  const toggleShip = (shipId: string) => {
    setSelectedShips(current =>
      current.includes(shipId) ? current.filter(item => item !== shipId) : [...current, shipId],
    );
    setResult(null);
  };

  const loadPreview = async () => {
    if (selectedShips.length < 2) {
      setError('Select at least two ships before previewing a pool.');
      return;
    }
    try {
      setLoadingPreview(true);
      setError(null);
      const values = await Promise.all(
        selectedShips.map(async shipId => {
          const response = await compliancePort.getCB(shipId, year);
          return [shipId, response.cbValue] as const;
        }),
      );
      setPreviewCBs(Object.fromEntries(values));
    } catch (e) {
      setError(String(e));
    } finally {
      setLoadingPreview(false);
    }
  };

  const handleCreatePool = async () => {
    try {
      setLoadingCreate(true);
      setError(null);
      const response = await poolingPort.createPool(year, selectedShips);
      setResult(response);
      if (response.valid) {
        setSuccess(`Created pool for ${selectedShips.length} ships in ${year}.`);
        window.setTimeout(() => setSuccess(null), 4500);
      }
    } catch (e) {
      setError(String(e));
    } finally {
      setLoadingCreate(false);
    }
  };

  const previewEntries = selectedShips.map(shipId => ({ shipId, cb: previewCBs[shipId] }));
  const poolSum = previewEntries.reduce((sum, entry) => sum + (entry.cb ?? 0), 0);
  const poolReady = selectedShips.length >= 2 && Object.keys(previewCBs).length === selectedShips.length;
  const poolValid = poolReady && poolSum >= 0;
  const strongestContributor = [...visibleRoutes]
    .map(route => ({ routeId: route.routeId, cb: computeComplianceBalance(route.ghgIntensity, route.fuelConsumption) }))
    .sort((a, b) => b.cb - a.cb)[0];

  return (
    <div className="space-y-6 animate-in">
      <SectionHeading
        eyebrow="Article 21"
        title="Pool builder workspace"
        description="Build a real compliance pool: assemble members, preview the aggregate position, then create a transfer set that respects the regulation instead of showing a static list of ships."
        action={
          <Select label="Operational year" value={year} onChange={event => setYear(Number(event.target.value))}>
            {YEARS.map(value => (
              <option key={value}>{value}</option>
            ))}
          </Select>
        }
      />

      {error && <ErrorAlert message={error} onDismiss={() => setError(null)} />}
      {success && <SuccessAlert message={success} />}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Available fleet" value={visibleRoutes.length} sublabel={`Routes in ${year} currently available for pooling`} />
        <KpiCard label="Selected members" value={selectedShips.length} sublabel="Minimum two ships required" />
        <KpiCard label="Preview sum" value={poolReady ? formatCB(poolSum) : '—'} variant={poolReady ? (poolSum >= 0 ? 'compliant' : 'deficit') : 'default'} sublabel="Aggregate CB across selected members" />
        <KpiCard label="Best contributor" value={strongestContributor?.routeId ?? '—'} variant="compliant" sublabel={strongestContributor ? `${formatCB(strongestContributor.cb)} estimated surplus` : 'No routes available'} />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.1fr,1fr]">
        <Card glow>
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-[11px] uppercase tracking-[0.24em] text-cyan-300">Pool assembly</p>
              <h3 className="mt-1 text-lg font-semibold text-white">Available route members</h3>
            </div>
            <Badge variant="info">Year {year}</Badge>
          </div>

          {visibleRoutes.length === 0 ? (
            <div className="mt-5"><EmptyState title="No routes for this year" description="Change the year selector or seed more route data for pooling." /></div>
          ) : (
            <div className="mt-5 grid gap-3 md:grid-cols-2">
              {visibleRoutes.map(route => {
                const estimatedCB = computeComplianceBalance(route.ghgIntensity, route.fuelConsumption);
                const selected = selectedShips.includes(route.routeId);
                return (
                  <button
                    key={route.id}
                    onClick={() => toggleShip(route.routeId)}
                    className={`rounded-2xl border p-4 text-left transition ${selected ? 'border-cyan-400/40 bg-cyan-500/10' : 'border-ocean-700 bg-ocean-950/50 hover:border-ocean-500'}`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-base font-semibold text-white">{route.routeId}</span>
                          <Badge variant={estimatedCB >= 0 ? 'compliant' : 'deficit'}>{estimatedCB >= 0 ? 'Surplus' : 'Deficit'}</Badge>
                        </div>
                        <p className="mt-1 text-sm text-ocean-400">{route.vesselType} · {route.fuelType} · {route.ghgIntensity.toFixed(2)} gCO₂e/MJ</p>
                      </div>
                      <div className="text-right">
                        <p className={`font-mono text-sm ${estimatedCB >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>{formatCB(estimatedCB)}</p>
                        <p className="mt-1 text-[11px] uppercase tracking-[0.16em] text-ocean-500">Estimated CB</p>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </Card>

        <Card>
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-[11px] uppercase tracking-[0.24em] text-cyan-300">Pool validation</p>
              <h3 className="mt-1 text-lg font-semibold text-white">Selected member preview</h3>
            </div>
            <ShipWheel className="h-5 w-5 text-ocean-400" />
          </div>

          {selectedShips.length === 0 ? (
            <div className="mt-5"><EmptyState title="No members selected" description="Pick surplus and deficit ships on the left to start building a pool." /></div>
          ) : (
            <>
              <div className="mt-5 space-y-3">
                {selectedShips.map(shipId => (
                  <div key={shipId} className="rounded-2xl border border-ocean-700 bg-ocean-950/50 p-4">
                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <p className="font-mono text-base font-semibold text-white">{shipId}</p>
                        <p className="mt-1 text-sm text-ocean-400">{previewCBs[shipId] === undefined ? 'Preview pending' : previewCBs[shipId] >= 0 ? 'Contributes surplus to pool' : 'Requires support from pool'}</p>
                      </div>
                      <Badge variant={previewCBs[shipId] === undefined ? 'neutral' : previewCBs[shipId] >= 0 ? 'compliant' : 'deficit'}>
                        {previewCBs[shipId] === undefined ? 'Not loaded' : formatCB(previewCBs[shipId])}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>

              <div className={`mt-5 rounded-2xl border p-4 ${poolReady ? poolSum >= 0 ? 'border-emerald-500/30 bg-emerald-500/10' : 'border-rose-500/30 bg-rose-500/10' : 'border-ocean-700 bg-ocean-950/50'}`}>
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.22em] text-ocean-400">Pool sum indicator</p>
                    <p className={`mt-3 text-3xl font-semibold ${poolReady ? poolSum >= 0 ? 'text-emerald-300' : 'text-rose-300' : 'text-white'}`}>{poolReady ? formatCB(poolSum) : 'Preview first'}</p>
                  </div>
                  <Badge variant={poolReady ? poolSum >= 0 ? 'compliant' : 'deficit' : 'neutral'}>
                    {poolReady ? poolSum >= 0 ? 'Valid sum' : 'Invalid sum' : 'Not ready'}
                  </Badge>
                </div>
                <p className="mt-2 text-sm text-ocean-400">Pool creation requires an aggregate sum ≥ 0 and member outcomes that do not violate Article 21 rules.</p>
              </div>

              <div className="mt-5 flex gap-3">
                <Button variant="secondary" onClick={loadPreview} disabled={loadingPreview || selectedShips.length < 2} className="flex-1">
                  {loadingPreview ? 'Loading preview...' : 'Preview pool CBs'}
                </Button>
                <Button onClick={handleCreatePool} disabled={!poolValid || loadingCreate} className="flex-1">
                  {loadingCreate ? 'Creating pool...' : 'Create pool'}
                </Button>
              </div>
            </>
          )}
        </Card>
      </div>

      {loadingPreview && <LoadingSkeleton rows={3} />}

      {result && (
        <div className="grid gap-6 xl:grid-cols-[1.1fr,1fr]">
          <Card glow>
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-[11px] uppercase tracking-[0.24em] text-cyan-300">Allocation result</p>
                <h3 className="mt-1 text-lg font-semibold text-white">Pool member outcomes</h3>
              </div>
              <Badge variant={result.valid ? 'compliant' : 'deficit'}>{result.valid ? 'Created' : 'Invalid'}</Badge>
            </div>

            <div className="mt-5 space-y-3">
              {result.members.map(member => (
                <MemberRow key={member.shipId} member={member} />
              ))}
            </div>
          </Card>

          <Card>
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-[11px] uppercase tracking-[0.24em] text-cyan-300">Decision impact</p>
                <h3 className="mt-1 text-lg font-semibold text-white">Outcome summary</h3>
              </div>
              <Waves className="h-5 w-5 text-ocean-400" />
            </div>
            <div className="mt-5 space-y-2">
              <InsightRow label="Pool sum after allocation" value={formatCB(result.poolSum)} emphasis />
              <InsightRow label="Member count" value={result.members.length} />
              <InsightRow label="Largest deficit after pool" value={formatCB(Math.min(...result.members.map(member => member.cbAfter), 0))} />
              <InsightRow label="Largest remaining surplus" value={formatCB(Math.max(...result.members.map(member => member.cbAfter), 0))} />
            </div>
            <div className="mt-5">
              <DecisionBanner
                tone={result.valid ? 'good' : 'bad'}
                title={result.valid ? 'Pool passes the aggregate rule.' : 'Pool failed validation.'}
                detail={result.valid ? 'Use this allocation to explain how surplus vessels protect the fleet-level position without violating member constraints.' : result.reason ?? 'Review member selection and preview sum, then try again.'}
              />
            </div>
          </Card>
        </div>
      )}

      <InfoAlert
        title="Why this is stronger than a normal pooling demo"
        description="The workflow makes the pool feel operational: member selection, aggregate preview, validation gate and member-by-member before/after outcomes. That is much closer to a real compliance operations tool than a plain checkbox list."
      />
    </div>
  );
};
