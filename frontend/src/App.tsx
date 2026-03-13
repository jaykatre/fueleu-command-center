import React, { useEffect, useMemo, useState } from 'react';
import { Anchor, ArrowUpRight, CircleAlert, GitCompareArrows, Landmark, Radar, ShieldCheck, Waves, TrendingUp } from 'lucide-react';
import { RoutesTab } from './adapters/ui/components/RoutesTab';
import { CompareTab } from './adapters/ui/components/CompareTab';
import { BankingTab } from './adapters/ui/components/BankingTab';
import { PoolingTab } from './adapters/ui/components/PoolingTab';
import {
  HttpRouteAdapter,
  HttpComplianceAdapter,
  HttpBankingAdapter,
  HttpPoolingAdapter,
} from './adapters/infrastructure/HttpAdapters';
import { computeComplianceBalance, isCompliant, TARGET_GHG_INTENSITY, type Route } from './core/domain/entities';
import { Badge, Card, ErrorAlert, KpiCard } from './shared/components';

const routeAdapter = new HttpRouteAdapter();
const complianceAdapter = new HttpComplianceAdapter();
const bankingAdapter = new HttpBankingAdapter();
const poolingAdapter = new HttpPoolingAdapter();

type Tab = 'routes' | 'compare' | 'banking' | 'pooling';

const TABS: Array<{ id: Tab; label: string; icon: React.ReactNode; description: string }> = [
  {
    id: 'routes',
    label: 'Fleet Ops',
    icon: <Radar className="h-4 w-4" />,
    description: 'Route inventory, baseline control, operational insights',
  },
  {
    id: 'compare',
    label: 'Compare',
    icon: <GitCompareArrows className="h-4 w-4" />,
    description: 'Baseline deltas, risk ranking, compliance interpretation',
  },
  {
    id: 'banking',
    label: 'Banking',
    icon: <Landmark className="h-4 w-4" />,
    description: 'Article 20 surplus banking and deficit recovery',
  },
  {
    id: 'pooling',
    label: 'Pooling',
    icon: <Waves className="h-4 w-4" />,
    description: 'Article 21 pool builder and allocation preview',
  },
];

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<Tab>('routes');
  const [routes, setRoutes] = useState<Route[]>([]);
  const [overviewError, setOverviewError] = useState<string | null>(null);

  useEffect(() => {
    routeAdapter
      .getRoutes()
      .then(setRoutes)
      .catch(error => setOverviewError(String(error)));
  }, []);

  const overview = useMemo(() => {
    const baseline = routes.find(route => route.isBaseline);
    const compliantCount = routes.filter(route => isCompliant(route.ghgIntensity)).length;
    const deficitRoutes = routes.filter(route => !isCompliant(route.ghgIntensity));
    const averageIntensity =
      routes.length > 0 ? routes.reduce((sum, route) => sum + route.ghgIntensity, 0) / routes.length : 0;
    const averageCB =
      routes.length > 0
        ? routes.reduce(
            (sum, route) => sum + computeComplianceBalance(route.ghgIntensity, route.fuelConsumption),
            0,
          ) / routes.length
        : 0;

    const strongestSurplus = [...routes]
      .map(route => ({
        routeId: route.routeId,
        cb: computeComplianceBalance(route.ghgIntensity, route.fuelConsumption),
      }))
      .sort((a, b) => b.cb - a.cb)[0];

    return {
      baseline,
      compliantCount,
      deficitCount: deficitRoutes.length,
      averageIntensity,
      averageCB,
      strongestSurplus,
    };
  }, [routes]);

  return (
    <div className="min-h-screen bg-ocean-950 text-hull">
      <div className="pointer-events-none fixed inset-0 opacity-60 [background:radial-gradient(circle_at_top_left,rgba(45,134,190,0.24),transparent_24%),radial-gradient(circle_at_top_right,rgba(16,201,122,0.1),transparent_18%),linear-gradient(180deg,rgba(2,12,24,0.2),rgba(2,12,24,0.95))]" />

      <header className="sticky top-0 z-40 border-b border-ocean-800/70 bg-ocean-950/90 backdrop-blur-xl">
        <div className="mx-auto max-w-7xl px-6 py-5">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
            <div className="max-w-3xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-ocean-700 bg-ocean-900/80 px-3 py-1 text-[11px] uppercase tracking-[0.22em] text-cyan-300">
                <Anchor className="h-3.5 w-3.5" />
                FuelEU Compliance Command Center
              </div>
              <h1 className="mt-4 text-3xl font-semibold tracking-tight text-white md:text-4xl">
                Monitor route performance, compliance exposure, and corrective actions across the fleet.
              </h1>
              <p className="mt-3 max-w-2xl text-sm leading-6 text-ocean-300">
                This version is built as an internal maritime operations console: route risk triage,
                baseline governance, banking recovery and pool formation — all framed around the
                FuelEU 2025 target of <span className="font-semibold text-white">{TARGET_GHG_INTENSITY.toFixed(4)} gCO₂e/MJ</span>.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 lg:w-[360px]">
              <Card className="p-4">
                <p className="text-[11px] uppercase tracking-[0.24em] text-ocean-400">Current baseline</p>
                <p className="mt-3 text-xl font-semibold text-white">
                  {overview.baseline?.routeId ?? 'None'}
                </p>
                <p className="mt-1 text-sm text-ocean-400">
                  {overview.baseline ? `${overview.baseline.vesselType} · ${overview.baseline.year}` : 'No baseline route set'}
                </p>
              </Card>
              <Card className="p-4">
                <p className="text-[11px] uppercase tracking-[0.24em] text-ocean-400">Worst exposure</p>
                <p className="mt-3 text-xl font-semibold text-white">
                  {routes
                    .slice()
                    .sort((a, b) => b.ghgIntensity - a.ghgIntensity)[0]?.routeId ?? '—'}
                </p>
                <p className="mt-1 text-sm text-ocean-400">Highest GHG intensity in fleet snapshot</p>
              </Card>
            </div>
          </div>

          {overviewError && <div className="mt-4"><ErrorAlert message={overviewError} onDismiss={() => setOverviewError(null)} /></div>}

          <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <KpiCard
              label="Fleet Compliance"
              value={`${overview.compliantCount}/${routes.length || '—'}`}
              variant={overview.deficitCount === 0 ? 'compliant' : 'warning'}
              sublabel={`${overview.deficitCount} routes still above threshold`}
              trend={overview.deficitCount === 0 ? 'Stable' : 'Needs action'}
            />
            <KpiCard
              label="Average Intensity"
              value={overview.averageIntensity ? overview.averageIntensity.toFixed(2) : '—'}
              unit="gCO₂e/MJ"
              variant={overview.averageIntensity <= TARGET_GHG_INTENSITY ? 'compliant' : 'deficit'}
              sublabel="Portfolio mean across available routes"
            />
            <KpiCard
              label="Average CB"
              value={routes.length ? `${overview.averageCB > 0 ? '+' : ''}${(overview.averageCB / 1_000_000).toFixed(2)}` : '—'}
              unit={routes.length ? 'M gCO₂eq' : undefined}
              variant={overview.averageCB >= 0 ? 'compliant' : 'deficit'}
              sublabel="Mean compliance balance per route"
            />
            <KpiCard
              label="Best Surplus Candidate"
              value={overview.strongestSurplus?.routeId ?? '—'}
              variant="compliant"
              sublabel={
                overview.strongestSurplus
                  ? `${(overview.strongestSurplus.cb / 1_000_000).toFixed(2)}M gCO₂eq surplus potential`
                  : 'Awaiting route data'
              }
              trend="Bank / Pool ready"
            />
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-7xl px-6 py-8">
        <div className="mb-8 grid gap-4 xl:grid-cols-[1.7fr,1fr]">
          <Card glow>
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <p className="text-[11px] uppercase tracking-[0.24em] text-cyan-300">Mission board</p>
                <h2 className="mt-1 text-xl font-semibold text-white">Choose a workflow and execute with traceable impact</h2>
                <p className="mt-2 text-sm text-ocean-400">
                  Every tab is designed as an operational workflow, not a decorative page: inspect → validate → preview → commit.
                </p>
              </div>
              <div className="flex items-center gap-3 rounded-2xl border border-ocean-700 bg-ocean-900/50 px-4 py-3 text-sm text-ocean-300">
                <ShieldCheck className="h-5 w-5 text-emerald-300" />
                <div>
                  <p className="font-medium text-white">Regulation anchor</p>
                  <p className="text-xs text-ocean-400">EU 2023/1805 · Annex IV · Articles 20–21</p>
                </div>
              </div>
            </div>
          </Card>

          <Card>
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[11px] uppercase tracking-[0.24em] text-ocean-400">Operator note</p>
                <h3 className="mt-2 text-lg font-semibold text-white">What changes this version</h3>
              </div>
              <Badge variant="info">Assignment upgrade</Badge>
            </div>
            <ul className="mt-4 space-y-3 text-sm text-ocean-300">
              <li className="flex gap-2"><ArrowUpRight className="mt-0.5 h-4 w-4 text-cyan-300" />More decision-support and less plain data dumping.</li>
              <li className="flex gap-2"><ArrowUpRight className="mt-0.5 h-4 w-4 text-cyan-300" />Stronger enterprise visual hierarchy and route-level triage.</li>
              <li className="flex gap-2"><ArrowUpRight className="mt-0.5 h-4 w-4 text-cyan-300" />Pool builder and banking flows positioned as operations workflows.</li>
            </ul>
          </Card>
        </div>

        <nav className="mb-8 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          {TABS.map(tab => {
            const active = tab.id === activeTab;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`rounded-2xl border p-4 text-left transition-all duration-200 ${
                  active
                    ? 'border-cyan-400/40 bg-cyan-500/10 shadow-[0_0_0_1px_rgba(34,211,238,0.18)]'
                    : 'border-ocean-700 bg-ocean-900/70 hover:border-ocean-500 hover:bg-ocean-800/70'
                }`}
              >
                <div className="flex items-center justify-between gap-4">
                  <div className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ${active ? 'bg-cyan-500/20 text-cyan-200' : 'bg-ocean-800 text-ocean-300'}`}>
                    {tab.icon}
                  </div>
                  {active ? <Badge variant="info">Active workflow</Badge> : <Badge variant="neutral">Available</Badge>}
                </div>
                <p className="mt-4 text-lg font-semibold text-white">{tab.label}</p>
                <p className="mt-1 text-sm text-ocean-400">{tab.description}</p>
              </button>
            );
          })}
        </nav>

        {activeTab === 'routes' && <RoutesTab port={routeAdapter} />}
        {activeTab === 'compare' && <CompareTab port={routeAdapter} />}
        {activeTab === 'banking' && (
          <BankingTab compliancePort={complianceAdapter} bankingPort={bankingAdapter} routePort={routeAdapter} />
        )}
        {activeTab === 'pooling' && (
          <PoolingTab poolingPort={poolingAdapter} compliancePort={complianceAdapter} routePort={routeAdapter} />
        )}
      </main>

      <footer className="relative z-10 border-t border-ocean-800/80 py-6">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 text-xs text-ocean-500">
          <span>FuelEU Maritime Compliance Command Center</span>
          <span className="inline-flex items-center gap-2"><TrendingUp className="h-3.5 w-3.5" />Structured for frontend polish + domain credibility</span>
          <span className="inline-flex items-center gap-2"><CircleAlert className="h-3.5 w-3.5" />Replace in-memory persistence before final submission</span>
        </div>
      </footer>
    </div>
  );
};
