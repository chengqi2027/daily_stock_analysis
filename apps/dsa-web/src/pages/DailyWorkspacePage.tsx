import type React from 'react';
import { useState, useEffect, useCallback } from 'react';
import { Card, Badge, ApiErrorAlert } from '../components/common';
import type { ParsedApiError } from '../api/error';
import { getParsedApiError } from '../api/error';
import {
  dailyWorkspaceApi,
  type DashboardData,
  type WorkLogItem,
  type WorkflowItem,
  type ReviewData,
} from '../api/dailyWorkspace';

// ============ Helpers ============

function todayStr(): string {
  return new Date().toISOString().slice(0, 10);
}

function sentimentColor(score?: number): string {
  if (score == null) return 'text-muted';
  if (score >= 70) return 'text-emerald-400';
  if (score <= 30) return 'text-red-400';
  return 'text-amber-400';
}

function categoryBadge(cat: string) {
  switch (cat) {
    case 'trade': return <Badge variant="success">Trade</Badge>;
    case 'observation': return <Badge variant="warning">Observation</Badge>;
    case 'plan': return <Badge variant="default">Plan</Badge>;
    default: return <Badge variant="default">Note</Badge>;
  }
}

// ============ Tab Button ============

const TabButton: React.FC<{
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
}> = ({ active, onClick, icon, label }) => (
  <button
    type="button"
    onClick={onClick}
    className={`
      flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all duration-200
      ${active
        ? 'bg-cyan/10 text-cyan border border-cyan/30 shadow-[0_0_12px_rgba(0,212,255,0.1)]'
        : 'text-secondary hover:text-white hover:bg-white/5 border border-transparent'
      }
    `}
  >
    {icon}
    {label}
  </button>
);

// ============ Dashboard Tab ============

const DashboardTab: React.FC<{
  data: DashboardData | null;
  loading: boolean;
  onNavigateToAnalysis: () => void;
}> = ({ data, loading, onNavigateToAnalysis }) => {
  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <div className="w-8 h-8 border-2 border-cyan/20 border-t-cyan rounded-full animate-spin" />
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 animate-fade-in">
      {/* Stats Cards */}
      <Card variant="gradient" padding="md">
        <div className="flex items-center justify-between mb-2">
          <span className="label-uppercase">Today's Analyses</span>
          <span className="text-2xl font-bold text-cyan font-mono">{data.analysisCount}</span>
        </div>
        <p className="text-xs text-muted">{data.date}</p>
      </Card>

      <Card variant="gradient" padding="md">
        <div className="flex items-center justify-between mb-2">
          <span className="label-uppercase">Work Logs</span>
          <span className="text-2xl font-bold text-emerald-400 font-mono">{data.logCount}</span>
        </div>
        <p className="text-xs text-muted">Entries today</p>
      </Card>

      <Card variant="gradient" padding="md">
        <div className="flex items-center justify-between mb-2">
          <span className="label-uppercase">Default Workflow</span>
          {data.hasDefaultWorkflow ? (
            <Badge variant="success">Active</Badge>
          ) : (
            <Badge variant="warning">Not Set</Badge>
          )}
        </div>
        <p className="text-xs text-secondary truncate">
          {data.defaultWorkflowName || 'No default workflow configured'}
        </p>
      </Card>

      {/* Quick Actions */}
      <Card padding="md" className="md:col-span-2 lg:col-span-3">
        <h3 className="text-sm font-semibold text-white mb-3">Quick Actions</h3>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onNavigateToAnalysis}
            className="btn-primary text-xs"
          >
            Analyze Stocks
          </button>
        </div>
      </Card>

      {/* Today's Analyses Summary */}
      {data.analysesSummary.length > 0 && (
        <Card padding="md" className="md:col-span-2 lg:col-span-3">
          <h3 className="text-sm font-semibold text-white mb-3">Today's Analyses</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left border-b border-white/5">
                  <th className="px-3 py-2 text-xs text-secondary uppercase">Code</th>
                  <th className="px-3 py-2 text-xs text-secondary uppercase">Name</th>
                  <th className="px-3 py-2 text-xs text-secondary uppercase">Sentiment</th>
                  <th className="px-3 py-2 text-xs text-secondary uppercase">Advice</th>
                  <th className="px-3 py-2 text-xs text-secondary uppercase">Time</th>
                </tr>
              </thead>
              <tbody>
                {data.analysesSummary.map((item) => (
                  <tr key={item.id} className="border-b border-white/5 hover:bg-hover transition-colors">
                    <td className="px-3 py-2 font-mono text-cyan text-xs">{item.stockCode}</td>
                    <td className="px-3 py-2 text-xs text-white">{item.stockName || '--'}</td>
                    <td className={`px-3 py-2 text-xs font-mono font-semibold ${sentimentColor(item.sentimentScore)}`}>
                      {item.sentimentScore ?? '--'}
                    </td>
                    <td className="px-3 py-2 text-xs text-secondary truncate max-w-[160px]">
                      {item.operationAdvice || '--'}
                    </td>
                    <td className="px-3 py-2 text-xs text-muted">
                      {item.createdAt ? new Date(item.createdAt).toLocaleTimeString() : '--'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
};

// ============ Work Log Tab ============

const WorkLogTab: React.FC<{
  targetDate: string;
}> = ({ targetDate }) => {
  const [logs, setLogs] = useState<WorkLogItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<ParsedApiError | null>(null);

  // New log form
  const [newContent, setNewContent] = useState('');
  const [newCategory, setNewCategory] = useState('note');
  const [newStockCode, setNewStockCode] = useState('');
  const [saving, setSaving] = useState(false);

  // Edit state
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editContent, setEditContent] = useState('');

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    try {
      const result = await dailyWorkspaceApi.getLogs({ targetDate });
      setLogs(result.items);
      setTotal(result.total);
      setError(null);
    } catch (err) {
      setError(getParsedApiError(err));
    } finally {
      setLoading(false);
    }
  }, [targetDate]);

  useEffect(() => { fetchLogs(); }, [fetchLogs]);

  const handleCreate = async () => {
    if (!newContent.trim()) return;
    setSaving(true);
    try {
      await dailyWorkspaceApi.createLog({
        logDate: targetDate,
        category: newCategory,
        content: newContent.trim(),
        stockCode: newStockCode.trim() || undefined,
      });
      setNewContent('');
      setNewStockCode('');
      fetchLogs();
    } catch (err) {
      setError(getParsedApiError(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await dailyWorkspaceApi.deleteLog(id);
      fetchLogs();
    } catch (err) {
      setError(getParsedApiError(err));
    }
  };

  const handleUpdate = async (id: number) => {
    if (!editContent.trim()) return;
    try {
      await dailyWorkspaceApi.updateLog(id, { content: editContent.trim() });
      setEditingId(null);
      fetchLogs();
    } catch (err) {
      setError(getParsedApiError(err));
    }
  };

  return (
    <div className="space-y-4 animate-fade-in">
      {/* New Log Form */}
      <Card padding="md">
        <h3 className="text-sm font-semibold text-white mb-3">Add Entry</h3>
        <div className="space-y-3">
          <div className="flex gap-2">
            <select
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              className="input-terminal text-xs py-2 w-32"
            >
              <option value="note">Note</option>
              <option value="trade">Trade</option>
              <option value="observation">Observation</option>
              <option value="plan">Plan</option>
            </select>
            <input
              type="text"
              value={newStockCode}
              onChange={(e) => setNewStockCode(e.target.value.toUpperCase())}
              placeholder="Stock code (optional)"
              className="input-terminal text-xs py-2 w-36"
            />
          </div>
          <textarea
            value={newContent}
            onChange={(e) => setNewContent(e.target.value)}
            placeholder="Write your note..."
            rows={3}
            className="input-terminal w-full text-sm resize-none"
          />
          <button
            type="button"
            onClick={handleCreate}
            disabled={saving || !newContent.trim()}
            className="btn-primary text-xs"
          >
            {saving ? 'Saving...' : 'Add Entry'}
          </button>
        </div>
      </Card>

      {error && <ApiErrorAlert error={error} />}

      {/* Logs List */}
      {loading ? (
        <div className="flex items-center justify-center py-8">
          <div className="w-8 h-8 border-2 border-cyan/20 border-t-cyan rounded-full animate-spin" />
        </div>
      ) : logs.length === 0 ? (
        <Card padding="md">
          <p className="text-sm text-muted text-center py-4">No entries for this date</p>
        </Card>
      ) : (
        <div className="space-y-2">
          <p className="text-xs text-muted">{total} entries</p>
          {logs.map((log) => (
            <Card key={log.id} padding="sm" hoverable>
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    {categoryBadge(log.category)}
                    {log.stockCode && (
                      <span className="text-xs font-mono text-cyan">{log.stockCode}</span>
                    )}
                    <span className="text-xs text-muted">
                      {log.createdAt ? new Date(log.createdAt).toLocaleTimeString() : ''}
                    </span>
                  </div>
                  {editingId === log.id ? (
                    <div className="flex gap-2 mt-1">
                      <input
                        type="text"
                        value={editContent}
                        onChange={(e) => setEditContent(e.target.value)}
                        className="input-terminal flex-1 text-xs py-1"
                        onKeyDown={(e) => e.key === 'Enter' && handleUpdate(log.id!)}
                      />
                      <button
                        type="button"
                        onClick={() => handleUpdate(log.id!)}
                        className="btn-primary text-xs py-1 px-2"
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="btn-secondary text-xs py-1 px-2"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <p className="text-sm text-white whitespace-pre-wrap">{log.content}</p>
                  )}
                </div>
                {editingId !== log.id && (
                  <div className="flex items-center gap-1 flex-shrink-0">
                    <button
                      type="button"
                      onClick={() => { setEditingId(log.id!); setEditContent(log.content); }}
                      className="text-muted hover:text-white text-xs p-1"
                      title="Edit"
                    >
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                      </svg>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(log.id!)}
                      className="text-muted hover:text-red-400 text-xs p-1"
                      title="Delete"
                    >
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  </div>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

// ============ Workflow Tab ============

const WorkflowTab: React.FC = () => {
  const [workflows, setWorkflows] = useState<WorkflowItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<ParsedApiError | null>(null);
  const [showForm, setShowForm] = useState(false);

  // Form state
  const [formName, setFormName] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [formCodes, setFormCodes] = useState('');
  const [formMarketReview, setFormMarketReview] = useState(true);
  const [formDefault, setFormDefault] = useState(false);
  const [saving, setSaving] = useState(false);

  const fetchWorkflows = useCallback(async () => {
    setLoading(true);
    try {
      const items = await dailyWorkspaceApi.getWorkflows();
      setWorkflows(items);
      setError(null);
    } catch (err) {
      setError(getParsedApiError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchWorkflows(); }, [fetchWorkflows]);

  const handleCreate = async () => {
    if (!formName.trim()) return;
    setSaving(true);
    try {
      const codes = formCodes.split(/[,\s]+/).map(s => s.trim()).filter(Boolean);
      await dailyWorkspaceApi.createWorkflow({
        name: formName.trim(),
        description: formDesc.trim() || undefined,
        stockCodes: codes,
        includeMarketReview: formMarketReview,
        isDefault: formDefault,
      });
      setFormName('');
      setFormDesc('');
      setFormCodes('');
      setFormMarketReview(true);
      setFormDefault(false);
      setShowForm(false);
      fetchWorkflows();
    } catch (err) {
      setError(getParsedApiError(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await dailyWorkspaceApi.deleteWorkflow(id);
      fetchWorkflows();
    } catch (err) {
      setError(getParsedApiError(err));
    }
  };

  const handleSetDefault = async (id: number) => {
    try {
      await dailyWorkspaceApi.updateWorkflow(id, { isDefault: true });
      fetchWorkflows();
    } catch (err) {
      setError(getParsedApiError(err));
    }
  };

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-white">Workflow Templates</h3>
        <button
          type="button"
          onClick={() => setShowForm(!showForm)}
          className="btn-primary text-xs"
        >
          {showForm ? 'Cancel' : '+ New Workflow'}
        </button>
      </div>

      {error && <ApiErrorAlert error={error} />}

      {/* Create Form */}
      {showForm && (
        <Card padding="md">
          <div className="space-y-3">
            <input
              type="text"
              value={formName}
              onChange={(e) => setFormName(e.target.value)}
              placeholder="Workflow name"
              className="input-terminal w-full text-sm"
            />
            <input
              type="text"
              value={formDesc}
              onChange={(e) => setFormDesc(e.target.value)}
              placeholder="Description (optional)"
              className="input-terminal w-full text-sm"
            />
            <div>
              <label className="text-xs text-secondary block mb-1">Stock Codes (comma separated)</label>
              <input
                type="text"
                value={formCodes}
                onChange={(e) => setFormCodes(e.target.value.toUpperCase())}
                placeholder="e.g. 600519, 000001, 300750"
                className="input-terminal w-full text-sm"
              />
            </div>
            <div className="flex items-center gap-4">
              <label className="flex items-center gap-2 text-xs text-secondary cursor-pointer">
                <input
                  type="checkbox"
                  checked={formMarketReview}
                  onChange={(e) => setFormMarketReview(e.target.checked)}
                  className="accent-cyan"
                />
                Include market review
              </label>
              <label className="flex items-center gap-2 text-xs text-secondary cursor-pointer">
                <input
                  type="checkbox"
                  checked={formDefault}
                  onChange={(e) => setFormDefault(e.target.checked)}
                  className="accent-cyan"
                />
                Set as default
              </label>
            </div>
            <button
              type="button"
              onClick={handleCreate}
              disabled={saving || !formName.trim()}
              className="btn-primary text-xs"
            >
              {saving ? 'Creating...' : 'Create Workflow'}
            </button>
          </div>
        </Card>
      )}

      {/* Workflows List */}
      {loading ? (
        <div className="flex items-center justify-center py-8">
          <div className="w-8 h-8 border-2 border-cyan/20 border-t-cyan rounded-full animate-spin" />
        </div>
      ) : workflows.length === 0 ? (
        <Card padding="md">
          <p className="text-sm text-muted text-center py-4">
            No workflows yet. Create one to automate your daily routine.
          </p>
        </Card>
      ) : (
        <div className="space-y-2">
          {workflows.map((wf) => (
            <Card key={wf.id} padding="md">
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-sm font-semibold text-white">{wf.name}</span>
                    {wf.isDefault && <Badge variant="success" glow>Default</Badge>}
                  </div>
                  {wf.description && (
                    <p className="text-xs text-secondary mb-2">{wf.description}</p>
                  )}
                  <div className="flex flex-wrap gap-1">
                    {wf.stockCodes.map((code) => (
                      <span key={code} className="text-xs font-mono text-cyan bg-cyan/10 px-2 py-0.5 rounded">
                        {code}
                      </span>
                    ))}
                    {wf.includeMarketReview && (
                      <span className="text-xs text-amber-400 bg-amber-400/10 px-2 py-0.5 rounded">
                        Market Review
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1 flex-shrink-0">
                  {!wf.isDefault && (
                    <button
                      type="button"
                      onClick={() => handleSetDefault(wf.id!)}
                      className="text-xs text-muted hover:text-cyan px-2 py-1"
                      title="Set as default"
                    >
                      Set Default
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDelete(wf.id!)}
                    className="text-muted hover:text-red-400 p-1"
                    title="Delete"
                  >
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

// ============ Review Tab ============

const ReviewTab: React.FC<{
  data: ReviewData | null;
  loading: boolean;
}> = ({ data, loading }) => {
  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <div className="w-8 h-8 border-2 border-cyan/20 border-t-cyan rounded-full animate-spin" />
      </div>
    );
  }

  if (!data) return null;

  const { sentimentDistribution, avgSentiment, analyses, logs } = data;
  const total = sentimentDistribution.bullish + sentimentDistribution.neutral + sentimentDistribution.bearish;

  return (
    <div className="space-y-4 animate-fade-in">
      {/* Sentiment Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
        <Card variant="gradient" padding="md">
          <span className="label-uppercase">Avg Sentiment</span>
          <div className={`text-3xl font-bold font-mono mt-1 ${sentimentColor(avgSentiment ?? undefined)}`}>
            {avgSentiment ?? '--'}
          </div>
        </Card>
        <Card variant="gradient" padding="md">
          <span className="label-uppercase">Bullish</span>
          <div className="text-2xl font-bold font-mono text-emerald-400 mt-1">
            {sentimentDistribution.bullish}
            {total > 0 && (
              <span className="text-xs text-muted ml-1">
                ({Math.round(sentimentDistribution.bullish / total * 100)}%)
              </span>
            )}
          </div>
        </Card>
        <Card variant="gradient" padding="md">
          <span className="label-uppercase">Neutral</span>
          <div className="text-2xl font-bold font-mono text-amber-400 mt-1">
            {sentimentDistribution.neutral}
          </div>
        </Card>
        <Card variant="gradient" padding="md">
          <span className="label-uppercase">Bearish</span>
          <div className="text-2xl font-bold font-mono text-red-400 mt-1">
            {sentimentDistribution.bearish}
          </div>
        </Card>
      </div>

      {/* Analyses Detail */}
      {analyses.length > 0 && (
        <Card padding="md">
          <h3 className="text-sm font-semibold text-white mb-3">Analysis Results ({data.totalAnalyses})</h3>
          <div className="space-y-3">
            {analyses.map((a) => (
              <div key={a.id} className="p-3 rounded-lg bg-elevated border border-white/5">
                <div className="flex items-center gap-3 mb-2">
                  <span className="font-mono text-cyan text-sm">{a.stockCode}</span>
                  <span className="text-sm text-white">{a.stockName || ''}</span>
                  <span className={`text-sm font-mono font-semibold ${sentimentColor(a.sentimentScore ?? undefined)}`}>
                    {a.sentimentScore ?? '--'}
                  </span>
                  <span className="text-xs text-secondary">{a.operationAdvice || ''}</span>
                </div>
                {a.analysisSummary && (
                  <p className="text-xs text-secondary leading-relaxed line-clamp-3">
                    {a.analysisSummary}
                  </p>
                )}
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Work Logs for the day */}
      {logs.length > 0 && (
        <Card padding="md">
          <h3 className="text-sm font-semibold text-white mb-3">Work Logs ({logs.length})</h3>
          <div className="space-y-2">
            {logs.map((log) => (
              <div key={log.id} className="flex items-start gap-2 p-2 rounded bg-elevated border border-white/5">
                {categoryBadge(log.category)}
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-white">{log.content}</p>
                  {log.stockCode && (
                    <span className="text-xs font-mono text-cyan">{log.stockCode}</span>
                  )}
                </div>
                <span className="text-xs text-muted flex-shrink-0">
                  {log.createdAt ? new Date(log.createdAt).toLocaleTimeString() : ''}
                </span>
              </div>
            ))}
          </div>
        </Card>
      )}

      {analyses.length === 0 && logs.length === 0 && (
        <Card padding="md">
          <p className="text-sm text-muted text-center py-8">
            No data for this date. Start analyzing stocks to see your daily review.
          </p>
        </Card>
      )}
    </div>
  );
};

// ============ Main Page ============

type TabKey = 'dashboard' | 'logs' | 'workflows' | 'review';

const DailyWorkspacePage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabKey>('dashboard');
  const [targetDate, setTargetDate] = useState(todayStr());
  const [pageError, setPageError] = useState<ParsedApiError | null>(null);

  // Dashboard state
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [dashboardLoading, setDashboardLoading] = useState(false);

  // Review state
  const [reviewData, setReviewData] = useState<ReviewData | null>(null);
  const [reviewLoading, setReviewLoading] = useState(false);

  const fetchDashboard = useCallback(async () => {
    setDashboardLoading(true);
    try {
      const data = await dailyWorkspaceApi.getDashboard(targetDate);
      setDashboardData(data);
      setPageError(null);
    } catch (err) {
      setPageError(getParsedApiError(err));
    } finally {
      setDashboardLoading(false);
    }
  }, [targetDate]);

  const fetchReview = useCallback(async () => {
    setReviewLoading(true);
    try {
      const data = await dailyWorkspaceApi.getReview(targetDate);
      setReviewData(data);
      setPageError(null);
    } catch (err) {
      setPageError(getParsedApiError(err));
    } finally {
      setReviewLoading(false);
    }
  }, [targetDate]);

  useEffect(() => {
    if (activeTab === 'dashboard') fetchDashboard();
    if (activeTab === 'review') fetchReview();
  }, [activeTab, targetDate, fetchDashboard, fetchReview]);

  const handleNavigateToAnalysis = () => {
    window.location.href = '/';
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="flex-shrink-0 px-4 py-3 border-b border-white/5">
        <div className="flex items-center justify-between max-w-6xl">
          <div className="flex items-center gap-3">
            <h1 className="text-lg font-semibold text-white">Daily Workspace</h1>
            <input
              type="date"
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value || todayStr())}
              className="input-terminal text-xs py-1.5 px-2"
            />
            {targetDate !== todayStr() && (
              <button
                type="button"
                onClick={() => setTargetDate(todayStr())}
                className="text-xs text-cyan hover:underline"
              >
                Today
              </button>
            )}
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center gap-1 mt-3 max-w-6xl">
          <TabButton
            active={activeTab === 'dashboard'}
            onClick={() => setActiveTab('dashboard')}
            icon={
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zm10 0a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zm10 0a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
              </svg>
            }
            label="Dashboard"
          />
          <TabButton
            active={activeTab === 'logs'}
            onClick={() => setActiveTab('logs')}
            icon={
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            }
            label="Work Log"
          />
          <TabButton
            active={activeTab === 'workflows'}
            onClick={() => setActiveTab('workflows')}
            icon={
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
            }
            label="Workflow"
          />
          <TabButton
            active={activeTab === 'review'}
            onClick={() => setActiveTab('review')}
            icon={
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
            }
            label="Review"
          />
        </div>
      </header>

      {/* Content */}
      <main className="flex-1 p-4 overflow-y-auto">
        <div className="max-w-6xl">
          {pageError && <ApiErrorAlert error={pageError} className="mb-4" />}

          {activeTab === 'dashboard' && (
            <DashboardTab
              data={dashboardData}
              loading={dashboardLoading}
              onNavigateToAnalysis={handleNavigateToAnalysis}
            />
          )}
          {activeTab === 'logs' && (
            <WorkLogTab targetDate={targetDate} />
          )}
          {activeTab === 'workflows' && (
            <WorkflowTab />
          )}
          {activeTab === 'review' && (
            <ReviewTab data={reviewData} loading={reviewLoading} />
          )}
        </div>
      </main>
    </div>
  );
};

export default DailyWorkspacePage;
