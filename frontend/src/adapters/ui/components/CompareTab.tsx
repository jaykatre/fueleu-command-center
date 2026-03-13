import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  ResponsiveContainer,
  Cell,
  LineChart,
  Line,
} from 'recharts';
import { ArrowDownRight, ArrowUpRight, GitCompareArrows, LineChart as LineChartIcon, ShieldCheck, ShieldX } from 'lucide-react';
import type { ComparisonResult } from '../../../core/domain/entities';
import { TARGET_GHG_INTENSITY } from '../../../core/domain/entities';
import type { IRoutePort } from '../../../core/ports';
import {
  Badge,
  Card,
  DecisionBanner,
  EmptyState,
  ErrorAlert,
  formatPercent,
  formatSigned,
  InsightRow,
  KpiCard,
  LoadingSkeleton,
  SectionHeading,
} from '../../../shared/components';

interface CompareTabProps {
  port: IRoutePort;
}

const ComparisonTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  const entry = payload[0].payload as ComparisonResult;
  return (
    <div className="rounded-2xl border border-ocean-600 bg-ocean-900/95 p-3 text-xs text-ocean-100 shadow-2xl">
      <p className="font-mono text-sm font-semibold text-white">{label}</p>
      <p className="mt-2">Candidate GHG: <span className="font-semibold">{entry.comparisonGhgIntensity.toFixed(2)} gCO₂e/MJ</span></p>
      <p>Baseline GHG: <span className="font-semibold">{entry.baselineGhgIntensity.toFixed(2)} gCO₂e/MJ</span></p>
      <p className={entry.percentDiff <= 0 ? 'text-emerald-300' : 'text-rose-300'}>Δ vs baseline: {formatPercent(entry.percentDiff, 2)}</p>
      <p className={entry.compliant ? 'text-emerald-300' : 'text-rose-300'}>{entry.compliant ? 'Compliant' : 'Non-compliant'}</p>
    </div>
  );
};

export const CompareTab: React.FC<CompareTabProps> = ({ port }) => {
  const [data, setData] = useState<ComparisonResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedRouteId, setSelectedRouteId] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        setError(null);
        const result = await port.getComparison();
        const sorted = [...result].sort((a, b) => b.percentDiff - a.percentDiff);
        setData(sorted);
        setSelectedRouteId(sorted[0]?.routeId ?? null);
      } catch (e) {
        setError(String(e));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [port]);

  const selected = data.find(item => item.routeId === selectedRouteId) ?? data[0] ?? null;

  const stats = useMemo(() => {
    const compliantCount = data.filter(item => item.compliant).length;
    const atRisk = data.length - compliantCount;
    const averageDiff = data.length ? data.reduce((sum, item) => sum + item.percentDiff, 0) / data.length : 0;
    const best = [...data].sort((a, b) => a.percentDiff - b.percentDiff)[0] ?? null;
    const worst = [...data].sort((a, b) => b.percentDiff - a.percentDiff)[0] ?? null;
    return { compliantCount, atRisk, averageDiff, best, worst };
  }, [data]);

  return (
    <div className="space-y-6 animate-in">
      <SectionHeading
        eyebrow="Baseline analysis"
        title="Comparison intelligence board"
        description="Read the benchmark like an operator: identify the best comparison candidate, isolate the worst deviation, and understand why a route belongs in banking, pooling or immediate attention."
      />

      {error && <ErrorAlert message={error} />}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Benchmark target"
          value={TARGET_GHG_INTENSITY.toFixed(4)}
          unit="gCO₂e/MJ"
          sublabel="FuelEU 2025 reference threshold"
        />
        <KpiCard
          label="Compliant candidates"
          value={`${stats.compliantCount}/${data.length || '—'}`}
          variant={stats.atRisk === 0 ? 'compliant' : 'warning'}
          sublabel={`${stats.atRisk} routes still above target`}
        />
        <KpiCard
          label="Average delta"
          value={data.length ? formatPercent(stats.averageDiff, 2) : '—'}
          variant={stats.averageDiff <= 0 ? 'compliant' : 'deficit'}
          sublabel="Mean difference against baseline"
        />
        <KpiCard
          label="Most efficient candidate"
          value={stats.best?.routeId ?? '—'}
          variant="compliant"
          sublabel={stats.best ? `${formatPercent(stats.best.percentDiff, 2)} vs baseline` : 'No comparison data'}
        />
      </div>

      {loading ? (
        <LoadingSkeleton rows={5} />
      ) : data.length === 0 ? (
        <EmptyState title="No comparison data" description="Set a baseline route first, then compare the rest of the fleet against it." />
      ) : (
        <>
          <div className="grid gap-6 xl:grid-cols-[1.45fr,1fr]">
            <Card glow>
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.24em] text-cyan-300">Intensity profile</p>
                  <h3 className="mt-1 text-lg font-semibold text-white">Candidate intensity vs baseline</h3>
                </div>
                <Badge variant="info">Baseline locked</Badge>
              </div>
              <div className="mt-6 h-[320px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#0a3358" />
                    <XAxis dataKey="routeId" tick={{ fill: '#7cc6ea', fontSize: 12 }} />
                    <YAxis tick={{ fill: '#7cc6ea', fontSize: 12 }} />
                    <Tooltip content={<ComparisonTooltip />} />
                    <ReferenceLine
                      y={TARGET_GHG_INTENSITY}
                      stroke="#f7a740"
                      strokeDasharray="6 3"
                      label={{ value: 'Target', fill: '#f7a740', fontSize: 11, position: 'right' }}
                    />
                    <ReferenceLine
                      y={data[0]?.baselineGhgIntensity}
                      stroke="#67e8f9"
                      strokeDasharray="4 4"
                      label={{ value: 'Baseline', fill: '#67e8f9', fontSize: 11, position: 'insideTopRight' }}
                    />
                    <Bar dataKey="comparisonGhgIntensity" radius={[8, 8, 0, 0]}>
                      {data.map(entry => (
                        <Cell key={entry.routeId} fill={entry.compliant ? '#10c97a' : '#f44e6a'} fillOpacity={0.8} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card>
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.24em] text-cyan-300">Selected comparison</p>
                  <h3 className="mt-1 text-lg font-semibold text-white">{selected?.routeId ?? '—'}</h3>
                </div>
                {selected && (
                  <Badge variant={selected.compliant ? 'compliant' : 'deficit'}>
                    {selected.compliant ? 'Below threshold' : 'Above threshold'}
                  </Badge>
                )}
              </div>

              {selected && (
                <>
                  <div className="mt-5 grid gap-3 md:grid-cols-2">
                    <div className="rounded-2xl border border-ocean-700 bg-ocean-950/60 p-4">
                      <p className="text-[11px] uppercase tracking-[0.22em] text-ocean-400">Candidate GHG</p>
                      <p className={`mt-3 text-3xl font-semibold ${selected.compliant ? 'text-emerald-300' : 'text-rose-300'}`}>
                        {selected.comparisonGhgIntensity.toFixed(2)}
                      </p>
                    </div>
                    <div className="rounded-2xl border border-ocean-700 bg-ocean-950/60 p-4">
                      <p className="text-[11px] uppercase tracking-[0.22em] text-ocean-400">Percent difference</p>
                      <p className={`mt-3 text-3xl font-semibold ${selected.percentDiff <= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
                        {formatPercent(selected.percentDiff, 2)}
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 space-y-2">
                    <InsightRow label="Baseline reference" value={`${selected.baselineGhgIntensity.toFixed(2)} gCO₂e/MJ`} />
                    <InsightRow label="Delta vs target" value={`${formatSigned(selected.comparisonGhgIntensity - TARGET_GHG_INTENSITY)} gCO₂e/MJ`} emphasis />
                    <InsightRow label="Interpretation" value={selected.percentDiff <= 0 ? 'Performs better than baseline' : 'Performs worse than baseline'} />
                    <InsightRow label="Action hint" value={selected.compliant ? 'Candidate for banking / pooling support' : 'Candidate for corrective action'} />
                  </div>

                  <div className="mt-5">
                    <DecisionBanner
                      tone={selected.compliant ? 'good' : 'bad'}
                      title={selected.compliant ? 'This route improves the benchmark narrative.' : 'This route weakens the benchmark narrative.'}
                      detail={selected.compliant ? 'Use it to demonstrate lower intensity performance against the chosen baseline and support future banking/pooling decisions.' : 'This route should not define your benchmark narrative. Review mitigation or keep it out of anchor comparisons.'}
                    />
                  </div>
                </>
              )}
            </Card>
          </div>

          <div className="grid gap-6 xl:grid-cols-[1.1fr,1fr]">
            <Card>
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.24em] text-cyan-300">Delta trendline</p>
                  <h3 className="mt-1 text-lg font-semibold text-white">Percent difference profile</h3>
                </div>
                <LineChartIcon className="h-5 w-5 text-ocean-400" />
              </div>
              <div className="mt-6 h-[270px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={data} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#0a3358" />
                    <XAxis dataKey="routeId" tick={{ fill: '#7cc6ea', fontSize: 12 }} />
                    <YAxis tick={{ fill: '#7cc6ea', fontSize: 12 }} tickFormatter={value => `${value}%`} />
                    <Tooltip content={<ComparisonTooltip />} />
                    <ReferenceLine y={0} stroke="#b8e1f5" strokeOpacity={0.45} />
                    <Line type="monotone" dataKey="percentDiff" stroke="#67e8f9" strokeWidth={2.5} dot={{ r: 4, fill: '#67e8f9' }} activeDot={{ r: 6 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card>
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.24em] text-cyan-300">Ranking board</p>
                  <h3 className="mt-1 text-lg font-semibold text-white">Best and worst comparison candidates</h3>
                </div>
                <Badge variant="neutral">Sorted by deviation</Badge>
              </div>
              <div className="mt-5 space-y-3">
                {data.map(entry => (
                  <button
                    key={entry.routeId}
                    onClick={() => setSelectedRouteId(entry.routeId)}
                    className={`w-full rounded-2xl border p-4 text-left transition ${selectedRouteId === entry.routeId ? 'border-cyan-400/40 bg-cyan-500/10' : 'border-ocean-700 bg-ocean-950/50 hover:border-ocean-500'}`}
                  >
                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-base font-semibold text-white">{entry.routeId}</span>
                          <Badge variant={entry.compliant ? 'compliant' : 'deficit'}>
                            {entry.compliant ? <ShieldCheck className="h-3.5 w-3.5" /> : <ShieldX className="h-3.5 w-3.5" />}
                            {entry.compliant ? 'Compliant' : 'Non-compliant'}
                          </Badge>
                        </div>
                        <p className="mt-1 text-sm text-ocean-400">
                          Candidate {entry.comparisonGhgIntensity.toFixed(2)} vs baseline {entry.baselineGhgIntensity.toFixed(2)}
                        </p>
                      </div>
                      <div className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-sm font-medium ${entry.percentDiff <= 0 ? 'bg-emerald-500/10 text-emerald-300' : 'bg-rose-500/10 text-rose-300'}`}>
                        {entry.percentDiff <= 0 ? <ArrowDownRight className="h-4 w-4" /> : <ArrowUpRight className="h-4 w-4" />}
                        {formatPercent(entry.percentDiff, 2)}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </Card>
          </div>

          <div className="grid gap-4 xl:grid-cols-3">
            <Card>
              <div className="flex items-center gap-2 text-white"><GitCompareArrows className="h-4 w-4 text-cyan-300" />Best candidate</div>
              <p className="mt-3 text-sm text-ocean-400">{stats.best ? `${stats.best.routeId} performs ${formatPercent(stats.best.percentDiff, 2)} relative to baseline and is the cleanest comparison story.` : 'No candidate yet.'}</p>
            </Card>
            <Card>
              <div className="flex items-center gap-2 text-white"><ArrowUpRight className="h-4 w-4 text-rose-300" />Worst deviation</div>
              <p className="mt-3 text-sm text-ocean-400">{stats.worst ? `${stats.worst.routeId} is the weakest performer with ${formatPercent(stats.worst.percentDiff, 2)} deterioration versus baseline.` : 'No candidate yet.'}</p>
            </Card>
            <Card>
              <div className="flex items-center gap-2 text-white"><ShieldCheck className="h-4 w-4 text-emerald-300" />What this tab should answer</div>
              <p className="mt-3 text-sm text-ocean-400">Not “do bars render?” — but “which route strengthens our compliance narrative, and which route demands downstream mitigation?”</p>
            </Card>
          </div>
        </>
      )}
    </div>
  );
};
