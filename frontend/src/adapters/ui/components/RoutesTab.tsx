import React, { useEffect, useMemo, useState, useCallback } from 'react';
import { Anchor, Compass, Fuel, Gauge, Route as RouteIcon, Waves } from 'lucide-react';
import type { Route } from '../../../core/domain/entities';
import { computeComplianceBalance, isCompliant, TARGET_GHG_INTENSITY } from '../../../core/domain/entities';
import type { IRoutePort } from '../../../core/ports';
import {
  Badge,
  Button,
  Card,
  DecisionBanner,
  EmptyState,
  ErrorAlert,
  formatCompactNumber,
  formatPercent,
  formatSigned,
  InfoAlert,
  InsightRow,
  LoadingSkeleton,
  MetricRail,
  SectionHeading,
  Select,
  SuccessAlert,
} from '../../../shared/components';

interface RoutesTabProps {
  port: IRoutePort;
}

const VESSEL_TYPES = ['All', 'Container', 'BulkCarrier', 'Tanker', 'RoRo'];
const FUEL_TYPES = ['All', 'HFO', 'LNG', 'MGO'];
const YEARS = ['All', '2024', '2025'];

function getRiskTone(route: Route): 'good' | 'bad' | 'neutral' {
  if (route.ghgIntensity <= TARGET_GHG_INTENSITY) return 'good';
  if (route.ghgIntensity - TARGET_GHG_INTENSITY > 2) return 'bad';
  return 'neutral';
}

function getRiskLabel(route: Route): string {
  const delta = route.ghgIntensity - TARGET_GHG_INTENSITY;
  if (delta <= 0) return 'Compliant';
  if (delta > 2) return 'Critical';
  return 'Watchlist';
}

export const RoutesTab: React.FC<RoutesTabProps> = ({ port }) => {
  const [routes, setRoutes] = useState<Route[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [settingBaseline, setSettingBaseline] = useState<string | null>(null);
  const [selectedRouteId, setSelectedRouteId] = useState<string | null>(null);
  const [candidateBaseline, setCandidateBaseline] = useState<Route | null>(null);
  const [vesselFilter, setVesselFilter] = useState('All');
  const [fuelFilter, setFuelFilter] = useState('All');
  const [yearFilter, setYearFilter] = useState('All');

  const loadRoutes = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await port.getRoutes();
      setRoutes(data);
      setSelectedRouteId(current => current ?? data[0]?.id ?? null);
    } catch (e) {
      setError(String(e));
    } finally {
      setLoading(false);
    }
  }, [port]);

  useEffect(() => {
    loadRoutes();
  }, [loadRoutes]);

  const filteredRoutes = useMemo(
    () =>
      routes.filter(route => {
        if (vesselFilter !== 'All' && route.vesselType !== vesselFilter) return false;
        if (fuelFilter !== 'All' && route.fuelType !== fuelFilter) return false;
        if (yearFilter !== 'All' && route.year !== Number(yearFilter)) return false;
        return true;
      }),
    [routes, vesselFilter, fuelFilter, yearFilter],
  );

  useEffect(() => {
    if (filteredRoutes.length === 0) {
      setSelectedRouteId(null);
      return;
    }
    const stillExists = filteredRoutes.some(route => route.id === selectedRouteId);
    if (!stillExists) setSelectedRouteId(filteredRoutes[0].id);
  }, [filteredRoutes, selectedRouteId]);

  const selectedRoute = filteredRoutes.find(route => route.id === selectedRouteId) ?? filteredRoutes[0] ?? null;
  const baselineRoute = routes.find(route => route.isBaseline) ?? null;

  const summary = useMemo(() => {
    const riskRoutes = filteredRoutes.filter(route => !isCompliant(route.ghgIntensity));
    const compliantRoutes = filteredRoutes.length - riskRoutes.length;
    const averageIntensity =
      filteredRoutes.length > 0
        ? filteredRoutes.reduce((sum, route) => sum + route.ghgIntensity, 0) / filteredRoutes.length
        : 0;
    return {
      compliantRoutes,
      riskRoutes: riskRoutes.length,
      averageIntensity,
      averageDistance:
        filteredRoutes.length > 0
          ? filteredRoutes.reduce((sum, route) => sum + route.distance, 0) / filteredRoutes.length
          : 0,
    };
  }, [filteredRoutes]);

  const handleSetBaseline = async (route: Route) => {
    try {
      setSettingBaseline(route.id);
      setError(null);
      await port.setBaseline(route.id);
      setCandidateBaseline(null);
      setSuccess(`${route.routeId} is now the fleet baseline anchor.`);
      await loadRoutes();
      window.setTimeout(() => setSuccess(null), 4000);
    } catch (e) {
      setError(String(e));
    } finally {
      setSettingBaseline(null);
    }
  };

  return (
    <div className="space-y-6 animate-in">
      <SectionHeading
        eyebrow="Route triage"
        title="Fleet operations board"
        description="Prioritise route risk, inspect the route-level compliance balance, and deliberately choose the comparison baseline instead of blindly clicking inside a data table."
        action={
          <div className="flex flex-wrap gap-3">
            <Select label="Vessel" value={vesselFilter} onChange={event => setVesselFilter(event.target.value)}>
              {VESSEL_TYPES.map(value => (
                <option key={value}>{value}</option>
              ))}
            </Select>
            <Select label="Fuel" value={fuelFilter} onChange={event => setFuelFilter(event.target.value)}>
              {FUEL_TYPES.map(value => (
                <option key={value}>{value}</option>
              ))}
            </Select>
            <Select label="Year" value={yearFilter} onChange={event => setYearFilter(event.target.value)}>
              {YEARS.map(value => (
                <option key={value}>{value}</option>
              ))}
            </Select>
            <div className="flex items-end">
              <Button variant="secondary" onClick={loadRoutes}>Refresh fleet</Button>
            </div>
          </div>
        }
      />

      {error && <ErrorAlert message={error} onDismiss={() => setError(null)} />}
      {success && <SuccessAlert message={success} />}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Card>
          <p className="text-[11px] uppercase tracking-[0.24em] text-ocean-400">Visible routes</p>
          <p className="mt-3 text-3xl font-semibold text-white">{filteredRoutes.length}</p>
          <p className="mt-2 text-sm text-ocean-400">After current filter stack</p>
        </Card>
        <Card>
          <p className="text-[11px] uppercase tracking-[0.24em] text-ocean-400">Compliant routes</p>
          <p className="mt-3 text-3xl font-semibold text-emerald-300">{summary.compliantRoutes}</p>
          <p className="mt-2 text-sm text-ocean-400">Below the FuelEU target threshold</p>
        </Card>
        <Card>
          <p className="text-[11px] uppercase tracking-[0.24em] text-ocean-400">Watch / critical</p>
          <p className="mt-3 text-3xl font-semibold text-rose-300">{summary.riskRoutes}</p>
          <p className="mt-2 text-sm text-ocean-400">Need action, banking or pooling support</p>
        </Card>
        <Card>
          <p className="text-[11px] uppercase tracking-[0.24em] text-ocean-400">Average intensity</p>
          <p className={`mt-3 text-3xl font-semibold ${summary.averageIntensity <= TARGET_GHG_INTENSITY ? 'text-emerald-300' : 'text-amber-300'}`}>
            {summary.averageIntensity ? summary.averageIntensity.toFixed(2) : '—'}
          </p>
          <p className="mt-2 text-sm text-ocean-400">gCO₂e/MJ across filtered routes</p>
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.3fr,1fr]">
        <Card glow>
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-[11px] uppercase tracking-[0.24em] text-cyan-300">Fleet roster</p>
              <h3 className="mt-1 text-lg font-semibold text-white">Route risk queue</h3>
            </div>
            {baselineRoute && <Badge variant="info">Current baseline: {baselineRoute.routeId}</Badge>}
          </div>

          <div className="mt-5">
            {loading ? (
              <LoadingSkeleton rows={6} />
            ) : filteredRoutes.length === 0 ? (
              <EmptyState title="No routes match current filters" description="Relax the route filters to continue your fleet review." />
            ) : (
              <div className="space-y-3">
                {filteredRoutes.map(route => {
                  const compliant = isCompliant(route.ghgIntensity);
                  const cb = computeComplianceBalance(route.ghgIntensity, route.fuelConsumption);
                  const isSelected = route.id === selectedRoute?.id;
                  return (
                    <button
                      key={route.id}
                      onClick={() => setSelectedRouteId(route.id)}
                      className={`w-full rounded-2xl border p-4 text-left transition-all ${
                        isSelected
                          ? 'border-cyan-400/40 bg-cyan-500/10 shadow-[0_0_0_1px_rgba(34,211,238,0.18)]'
                          : 'border-ocean-700 bg-ocean-900/40 hover:border-ocean-500 hover:bg-ocean-800/50'
                      }`}
                    >
                      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-base font-semibold text-white">{route.routeId}</span>
                            <Badge variant={route.isBaseline ? 'info' : compliant ? 'compliant' : getRiskTone(route) === 'bad' ? 'deficit' : 'warning'}>
                              {route.isBaseline ? 'Baseline' : getRiskLabel(route)}
                            </Badge>
                            <Badge variant="neutral">{route.vesselType}</Badge>
                            <Badge variant="neutral">{route.fuelType}</Badge>
                          </div>
                          <p className="mt-2 text-sm text-ocean-400">
                            Year {route.year} · {route.distance.toLocaleString()} km · {route.totalEmissions.toLocaleString()} t emissions
                          </p>
                        </div>
                        <div className="grid grid-cols-2 gap-4 text-right text-sm lg:min-w-[260px]">
                          <div>
                            <p className="text-[11px] uppercase tracking-[0.2em] text-ocean-500">GHG intensity</p>
                            <p className={`mt-1 font-mono text-lg ${compliant ? 'text-emerald-300' : 'text-rose-300'}`}>
                              {route.ghgIntensity.toFixed(2)}
                            </p>
                          </div>
                          <div>
                            <p className="text-[11px] uppercase tracking-[0.2em] text-ocean-500">CB estimate</p>
                            <p className={`mt-1 font-mono text-lg ${cb >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
                              {formatCompactNumber(cb, ' g')}
                            </p>
                          </div>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </Card>

        <div className="space-y-6">
          {selectedRoute ? (
            <>
              <Card glow>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.24em] text-cyan-300">Selected route</p>
                    <h3 className="mt-1 text-2xl font-semibold text-white">{selectedRoute.routeId}</h3>
                    <p className="mt-2 text-sm text-ocean-400">{selectedRoute.vesselType} · {selectedRoute.fuelType} · Year {selectedRoute.year}</p>
                  </div>
                  <Badge variant={selectedRoute.isBaseline ? 'info' : isCompliant(selectedRoute.ghgIntensity) ? 'compliant' : getRiskTone(selectedRoute) === 'bad' ? 'deficit' : 'warning'}>
                    {selectedRoute.isBaseline ? 'Baseline anchor' : getRiskLabel(selectedRoute)}
                  </Badge>
                </div>

                <div className="mt-6 grid gap-4 md:grid-cols-2">
                  <div className="rounded-2xl border border-ocean-700 bg-ocean-950/50 p-4">
                    <p className="text-[11px] uppercase tracking-[0.22em] text-ocean-400">Intensity delta vs target</p>
                    <p className={`mt-3 text-3xl font-semibold ${selectedRoute.ghgIntensity <= TARGET_GHG_INTENSITY ? 'text-emerald-300' : 'text-rose-300'}`}>
                      {formatSigned(selectedRoute.ghgIntensity - TARGET_GHG_INTENSITY)}
                    </p>
                    <p className="mt-2 text-sm text-ocean-400">gCO₂e/MJ from the 2025 threshold</p>
                  </div>
                  <div className="rounded-2xl border border-ocean-700 bg-ocean-950/50 p-4">
                    <p className="text-[11px] uppercase tracking-[0.22em] text-ocean-400">Compliance balance</p>
                    <p className={`mt-3 text-3xl font-semibold ${computeComplianceBalance(selectedRoute.ghgIntensity, selectedRoute.fuelConsumption) >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
                      {formatCompactNumber(computeComplianceBalance(selectedRoute.ghgIntensity, selectedRoute.fuelConsumption))}
                    </p>
                    <p className="mt-2 text-sm text-ocean-400">gCO₂eq based on energy in scope</p>
                  </div>
                </div>

                <div className="mt-6 space-y-4">
                  <MetricRail
                    label="Compliance margin utilisation"
                    value={Math.min(100, Math.abs(((selectedRoute.ghgIntensity - TARGET_GHG_INTENSITY) / TARGET_GHG_INTENSITY) * 100) * 12)}
                    max={100}
                    variant={selectedRoute.ghgIntensity <= TARGET_GHG_INTENSITY ? 'compliant' : getRiskTone(selectedRoute) === 'bad' ? 'deficit' : 'warning'}
                  />
                  <MetricRail
                    label="Fuel exposure contribution"
                    value={(selectedRoute.fuelConsumption / Math.max(...routes.map(route => route.fuelConsumption), 1)) * 100}
                    max={100}
                    variant="neutral"
                  />
                </div>

                <div className="mt-6 space-y-2">
                  <InsightRow label="Fuel consumption" value={`${selectedRoute.fuelConsumption.toLocaleString()} t`} />
                  <InsightRow label="Distance covered" value={`${selectedRoute.distance.toLocaleString()} km`} />
                  <InsightRow label="Total emissions" value={`${selectedRoute.totalEmissions.toLocaleString()} t`} />
                  <InsightRow label="Delta vs baseline" value={baselineRoute ? formatPercent(((selectedRoute.ghgIntensity / baselineRoute.ghgIntensity) - 1) * 100, 2) : 'No baseline'} emphasis />
                </div>

                <div className="mt-6">
                  <DecisionBanner
                    tone={selectedRoute.ghgIntensity <= TARGET_GHG_INTENSITY ? 'good' : getRiskTone(selectedRoute)}
                    title={selectedRoute.ghgIntensity <= TARGET_GHG_INTENSITY ? 'This route can support fleet flexibility.' : 'This route needs a mitigation decision.'}
                    detail={selectedRoute.ghgIntensity <= TARGET_GHG_INTENSITY ? 'Use this vessel for banking or as a surplus contributor inside a pool.' : 'Candidate actions: benchmark in Compare, recover via Banking, or offset through Pooling.'}
                  />
                </div>

                <div className="mt-6 flex flex-wrap gap-3">
                  <Button
                    onClick={() => setCandidateBaseline(selectedRoute)}
                    disabled={selectedRoute.isBaseline || settingBaseline === selectedRoute.id}
                  >
                    <Anchor className="h-4 w-4" />
                    {selectedRoute.isBaseline ? 'Already baseline' : 'Set as baseline'}
                  </Button>
                  <Button variant="secondary" onClick={() => setSelectedRouteId(baselineRoute?.id ?? selectedRoute.id)}>
                    <Compass className="h-4 w-4" />
                    Jump to current baseline
                  </Button>
                </div>
              </Card>

              <InfoAlert
                title="Formula trace"
                description={`Energy in scope ≈ ${selectedRoute.fuelConsumption.toLocaleString()} × 41,000 = ${formatCompactNumber(selectedRoute.fuelConsumption * 41000)} MJ. Compliance Balance = (89.3368 − ${selectedRoute.ghgIntensity.toFixed(2)}) × Energy.`}
              />
            </>
          ) : (
            <EmptyState title="Pick a route to inspect" description="The right-side decision panel activates when a route is selected from the roster." />
          )}
        </div>
      </div>

      {candidateBaseline && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ocean-950/80 p-4 backdrop-blur-sm">
          <Card className="w-full max-w-lg border-cyan-400/20">
            <p className="text-[11px] uppercase tracking-[0.24em] text-cyan-300">Confirm baseline change</p>
            <h3 className="mt-2 text-2xl font-semibold text-white">Promote {candidateBaseline.routeId} as baseline?</h3>
            <p className="mt-3 text-sm text-ocean-300">
              This affects the Compare workflow for the rest of the fleet. Use baseline routes that are stable, representative and defensible for stakeholder review.
            </p>

            <div className="mt-5 rounded-2xl border border-ocean-700 bg-ocean-950/50 p-4">
              <div className="flex items-center gap-2 text-ocean-100"><RouteIcon className="h-4 w-4 text-cyan-300" />{candidateBaseline.routeId}</div>
              <div className="mt-3 grid gap-3 md:grid-cols-2 text-sm">
                <div>
                  <p className="text-ocean-500">Vessel / Fuel</p>
                  <p className="mt-1 text-white">{candidateBaseline.vesselType} · {candidateBaseline.fuelType}</p>
                </div>
                <div>
                  <p className="text-ocean-500">Intensity</p>
                  <p className="mt-1 text-white">{candidateBaseline.ghgIntensity.toFixed(2)} gCO₂e/MJ</p>
                </div>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <Button variant="ghost" onClick={() => setCandidateBaseline(null)}>Cancel</Button>
              <Button onClick={() => handleSetBaseline(candidateBaseline)} disabled={settingBaseline === candidateBaseline.id}>
                {settingBaseline === candidateBaseline.id ? 'Updating...' : 'Confirm baseline'}
              </Button>
            </div>
          </Card>
        </div>
      )}

      <div className="grid gap-4 xl:grid-cols-3">
        <Card>
          <div className="flex items-center gap-2 text-white"><Gauge className="h-4 w-4 text-cyan-300" />How to use this tab</div>
          <p className="mt-3 text-sm text-ocean-400">Scan the route queue, focus on critical routes first, and choose a baseline that gives the compare view a defensible benchmark instead of a random seed row.</p>
        </Card>
        <Card>
          <div className="flex items-center gap-2 text-white"><Fuel className="h-4 w-4 text-amber-300" />Fuel mix signal</div>
          <p className="mt-3 text-sm text-ocean-400">Low-intensity LNG routes can act as banking or pooling support. Higher-HFO rows tend to drive watchlist and deficit exposure.</p>
        </Card>
        <Card>
          <div className="flex items-center gap-2 text-white"><Waves className="h-4 w-4 text-rose-300" />Compliance workflow</div>
          <p className="mt-3 text-sm text-ocean-400">Route review is the first layer. Compare explains the delta, Banking handles surplus preservation, and Pooling resolves aggregate deficits.</p>
        </Card>
      </div>
    </div>
  );
};
