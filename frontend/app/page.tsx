"use client";

import { useState, useEffect } from "react";
import { 
  LayoutDashboard, 
  Target, 
  LineChart, 
  Globe, 
  Sliders, 
  Zap, 
  RefreshCw, 
  Activity, 
  BarChart3, 
  Clock, 
  CheckCircle2, 
  ArrowUpRight, 
  ArrowDownRight, 
  Eye, 
  Maximize2, 
  X, 
  ShieldAlert, 
  ChevronRight,
  TrendingUp,
  TrendingDown,
  Grid,
  Square,
  AlertTriangle,
  Layers,
  Award,
  BookOpen,
  Calculator,
  History,
  Play,
  Check,
  Plus,
  DollarSign,
  Calendar,
  Newspaper
} from "lucide-react";

interface Watchitem {
  symbol: string;
  clean_symbol: string;
  price: number;
  change_pct: number;
  rsi: number;
  htf_bias: string;
  diagram_url?: string;
  last_updated: string;
}

interface Scenario {
  name: string;
  trigger: string;
  action: string;
}

interface Signal {
  symbol: string;
  clean_symbol: string;
  direction: "BUY" | "SELL";
  price: number;
  stop_loss: number;
  take_profit: number;
  stop_loss_pips?: number;
  take_profit_pips?: number;
  confluences_list?: string[];
  has_htf_rsi_div?: boolean;
  risk_reward: string;
  confluence_score?: string;
  verdict?: string;
  reason: string;
  timeframe_reasons?: Record<string, string>;
  early_exit_scenarios?: Scenario[];
  pattern?: string;
  timeframe: string;
  chart_url?: string;
  smc_info?: {
    bullish_points?: number;
    bearish_points?: number;
    active_ob?: boolean;
    active_fvg?: boolean;
    has_ssl_sweep?: boolean;
    has_bsl_sweep?: boolean;
    zone?: string;
  };
  dxy_info?: {
    dxy_price?: number;
    dxy_bias?: string;
    aligned?: boolean;
    smt_divergence?: boolean;
    boost_score?: number;
    details?: string;
  };
  timestamp: string;
}

interface SystemStatus {
  status: string;
  is_scanning: boolean;
  last_scan: string;
  total_active_signals: number;
  watchlist: string[];
  timeframe: string;
}

export default function Dashboard() {
  const [activeNavTab, setActiveNavTab] = useState<"overview" | "signals" | "charts" | "watchlist" | "news" | "journal" | "backtest" | "knowledge_graph" | "settings">("overview");
  const [status, setStatus] = useState<SystemStatus | null>(null);
  const [watchlist, setWatchlist] = useState<Watchitem[]>([]);
  const [signals, setSignals] = useState<Signal[]>([]);
  const [pairDiagrams, setPairDiagrams] = useState<Record<string, Record<string, string>>>({});
  const [selectedPair, setSelectedPair] = useState<string>("EURUSD");
  const [selectedDiagramTF, setSelectedDiagramTF] = useState<"grid" | "1d" | "4h" | "1h" | "15m">("grid");
  const [selectedSignal, setSelectedSignal] = useState<Signal | null>(null);
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [activeSignalFilter, setActiveSignalFilter] = useState<"ALL" | "BUY" | "SELL">("ALL");
  const [selectedConfluenceFilters, setSelectedConfluenceFilters] = useState<string[]>([]);
  const [selectedTimeframe, setSelectedTimeframe] = useState<string>("15m");
  const [diagramViewMode, setDiagramViewMode] = useState<"single" | "grid">("single");
  const [isChartModalOpen, setIsChartModalOpen] = useState<boolean>(false);
  const [modalImageUrl, setModalImageUrl] = useState<string>("");
  const [modalTitle, setModalTitle] = useState<string>("");
  const [lastUpdatedTime, setLastUpdatedTime] = useState<string>("");

  // Foolproof Strategy Additions State
  const [sessionInfo, setSessionInfo] = useState<any>(null);
  const [newsInfo, setNewsInfo] = useState<any>(null);
  const [journalData, setJournalData] = useState<any>(null);
  const [dxyInfo, setDxyInfo] = useState<any>(null);
  const [backtestResult, setBacktestResult] = useState<any>(null);
  const [isBacktesting, setIsBacktesting] = useState<boolean>(false);

  // Position Risk Calculator & Backtest State
  const [accountBalance, setAccountBalance] = useState<number>(10000);
  const [riskPercent, setRiskPercent] = useState<number>(1.0);
  const [riskCalcResult, setRiskCalcResult] = useState<any>(null);
  const [backtestPeriod, setBacktestPeriod] = useState<string>("1mo");
  const [dxyFilterEnabled, setDxyFilterEnabled] = useState<boolean>(false);
  const [asianFilterEnabled, setAsianFilterEnabled] = useState<boolean>(false);
  const [newsFilterEnabled, setNewsFilterEnabled] = useState<boolean>(false);
  const [trailingFilterEnabled, setTrailingFilterEnabled] = useState<boolean>(false);
  const [dailyBiasFilterEnabled, setDailyBiasFilterEnabled] = useState<boolean>(true);
  const [liquidityFilterEnabled, setLiquidityFilterEnabled] = useState<boolean>(false);
  const [backtestPage, setBacktestPage] = useState<number>(1);
  const [backtestPageSize, setBacktestPageSize] = useState<number>(15);

  // Knowledge Graph State & Strategy Evolution
  const [knowledgeGraphData, setKnowledgeGraphData] = useState<any>(null);
  const [isLoadingKg, setIsLoadingKg] = useState<boolean>(false);
  const [selectedKgNode, setSelectedKgNode] = useState<any>(null);
  const [kgMode, setKgMode] = useState<"latest" | "history">("latest");
  const [strategyVersions, setStrategyVersions] = useState<any[]>([]);
  const [newVersionName, setNewVersionName] = useState<string>("v1.1 Strategy Revision");

  const fetchStrategyVersions = async (sym: string = selectedPair) => {
    try {
      let res = await fetch(`/api/strategy-versions?symbol=${encodeURIComponent(sym)}`);
      if (res.ok) {
        setStrategyVersions(await res.json());
      }
    } catch (err) {
      console.error("Fetch strategy versions error:", err);
    }
  };

  const handleSaveStrategyVersion = async () => {
    try {
      const res = await fetch("/api/strategy-versions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          symbol: selectedPair,
          version_name: newVersionName,
          win_rate: knowledgeGraphData?.metrics?.win_rate_percent || 0.0,
          reward_risk: knowledgeGraphData?.metrics?.reward_risk_ratio || 2.0,
          expectancy_usd: knowledgeGraphData?.metrics?.expectancy_usd || 0.0,
          rules_summary: "Multi-TF EMA + SMC Order Block + Mandatory RSI Divergence"
        })
      });
      if (res.ok) {
        await fetchStrategyVersions(selectedPair);
        alert(`📸 Strategy Snapshot '${newVersionName}' saved to Database!`);
      }
    } catch (err) {
      console.error("Save snapshot error:", err);
    }
  };

  const handleFetchKnowledgeGraph = async (sym: string = selectedPair, forceRefresh: boolean = false, mode: string = kgMode) => {
    setIsLoadingKg(true);
    try {
      let res = await fetch(`/api/knowledge-graph?symbol=${encodeURIComponent(sym)}&period=${backtestPeriod}&mode=${mode}&force_refresh=${forceRefresh}`);
      if (!res.ok) {
        res = await fetch(`http://localhost:8000/api/knowledge-graph?symbol=${encodeURIComponent(sym)}&period=${backtestPeriod}&mode=${mode}&force_refresh=${forceRefresh}`);
      }
      if (res.ok) {
        const data = await res.json();
        setKnowledgeGraphData(data);
      }
    } catch (err) {
      console.error("Knowledge Graph error:", err);
    } finally {
      setIsLoadingKg(false);
    }
  };

  const handleRunBacktest = async (
    sym: string = selectedPair, 
    forceRefresh: boolean = false, 
    dxyFilter: boolean = dxyFilterEnabled,
    asianFilter: boolean = asianFilterEnabled,
    newsFilter: boolean = newsFilterEnabled,
    trailingFilter: boolean = trailingFilterEnabled,
    dailyBiasFilter: boolean = dailyBiasFilterEnabled,
    liquidityFilter: boolean = liquidityFilterEnabled
  ) => {
    setIsBacktesting(true);
    setBacktestResult(null);
    try {
      let res = await fetch(`/api/backtest?symbol=${encodeURIComponent(sym)}&capital=${accountBalance}&period=${backtestPeriod}&dxy_filter=${dxyFilter}&asian_filter=${asianFilter}&news_filter=${newsFilter}&trailing_filter=${trailingFilter}&daily_bias_filter=${dailyBiasFilter}&liquidity_filter=${liquidityFilter}&force_refresh=${forceRefresh}`, { method: "POST" });
      if (!res.ok) {
        res = await fetch(`http://localhost:8000/api/backtest?symbol=${encodeURIComponent(sym)}&capital=${accountBalance}&period=${backtestPeriod}&dxy_filter=${dxyFilter}&asian_filter=${asianFilter}&news_filter=${newsFilter}&trailing_filter=${trailingFilter}&daily_bias_filter=${dailyBiasFilter}&liquidity_filter=${liquidityFilter}&force_refresh=${forceRefresh}`, { method: "POST" });
      }
      if (res.ok) {
        const data = await res.json();
        setBacktestResult(data);
      } else {
        const errText = await res.text();
        setBacktestResult({ error: `Backtest server error (${res.status}): ${errText}` });
      }
    } catch (err: any) {
      console.error("Backtest error:", err);
      setBacktestResult({ error: `Backtest connection error: ${err?.message || err}` });
    } finally {
      setIsBacktesting(false);
    }
  };

  const fetchData = async () => {
    try {
      const results = await Promise.allSettled([
        fetch("/api/status", { cache: "no-store" }),
        fetch("/api/watchlist", { cache: "no-store" }),
        fetch("/api/signals", { cache: "no-store" }),
        fetch("/api/chart-diagrams", { cache: "no-store" }),
        fetch("/api/session", { cache: "no-store" }),
        fetch("/api/news?symbol=" + selectedPair, { cache: "no-store" }),
        fetch("/api/journal", { cache: "no-store" }),
        fetch("/api/dxy", { cache: "no-store" })
      ]);

      const [statusRes, watchRes, sigRes, diagRes, sessRes, newsRes, jourRes, dxyRes] = results;

      if (statusRes.status === "fulfilled" && statusRes.value.ok) setStatus(await statusRes.value.json());
      if (watchRes.status === "fulfilled" && watchRes.value.ok) setWatchlist(await watchRes.value.json());
      if (sigRes.status === "fulfilled" && sigRes.value.ok) {
        const sgData: Signal[] = await sigRes.value.json();
        setSignals(sgData);
        if (sgData.length > 0 && !selectedSignal) setSelectedSignal(sgData[0]);
      }
      if (diagRes.status === "fulfilled" && diagRes.value.ok) setPairDiagrams(await diagRes.value.json());
      if (sessRes.status === "fulfilled" && sessRes.value.ok) setSessionInfo(await sessRes.value.json());
      if (newsRes.status === "fulfilled" && newsRes.value.ok) setNewsInfo(await newsRes.value.json());
      if (jourRes.status === "fulfilled" && jourRes.value.ok) setJournalData(await jourRes.value.json());
      if (dxyRes.status === "fulfilled" && dxyRes.value.ok) setDxyInfo(await dxyRes.value.json());
      setLastUpdatedTime(new Date().toLocaleTimeString());
    } catch (err) {
      console.warn("Transient fetch warning:", err);
    }
  };

  useEffect(() => {
    fetchData();
    handleFetchKnowledgeGraph(selectedPair, false);
    handleRunBacktest(selectedPair, false);
    fetchStrategyVersions(selectedPair);
    const interval = setInterval(fetchData, 8000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    handleFetchKnowledgeGraph(selectedPair, false);
    fetchStrategyVersions(selectedPair);
  }, [selectedPair]);

  const handleScanNow = async () => {
    setIsScanning(true);
    try {
      const res = await fetch("/api/scan", { method: "POST" });
      if (res.ok) {
        await fetchData();
      }
    } catch (err) {
      console.error("Scan error:", err);
    } finally {
      setIsScanning(false);
    }
  };

  const handleLogTrade = async (sig: Signal) => {
    try {
      const res = await fetch("/api/journal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          symbol: sig.symbol,
          clean_symbol: sig.clean_symbol,
          direction: sig.direction,
          price: sig.price,
          stop_loss: sig.stop_loss,
          take_profit: sig.take_profit,
          risk_reward: sig.risk_reward,
          verdict: sig.verdict || sig.reason
        })
      });
      if (res.ok) {
        await fetchData();
        alert(`✅ Trade logged to Journal for ${sig.clean_symbol}!`);
      }
    } catch (err) {
      console.error("Journal log error:", err);
    }
  };

  const handleUpdateTradeOutcome = async (tradeId: string, status: string, pnl: number = 0) => {
    try {
      const res = await fetch("/api/journal", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ trade_id: tradeId, status: status, pnl_usd: pnl })
      });
      if (res.ok) {
        await fetchData();
      }
    } catch (err) {
      console.error("Journal update error:", err);
    }
  };

  const handleCalculateRisk = async (sig: Signal) => {
    try {
      const res = await fetch("/api/risk-calculator", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          account_balance: accountBalance,
          risk_percent: riskPercent,
          entry_price: sig.price,
          stop_loss: sig.stop_loss,
          take_profit: sig.take_profit,
          symbol: sig.clean_symbol
        })
      });
      if (res.ok) {
        setRiskCalcResult(await res.json());
      }
    } catch (err) {
      console.error("Risk calc error:", err);
    }
  };

  const filteredSignals = signals.filter(sig => {
    if (activeSignalFilter !== "ALL" && sig.direction !== activeSignalFilter) return false;

    if (selectedConfluenceFilters.length > 0) {
      const sigConfluences = sig.confluences_list || [];
      const matchesAll = selectedConfluenceFilters.every(cFilter => {
        if (cFilter === "Liquidity Sweep (SSL/BSL Swept)") return sig.smc_info?.has_ssl_sweep || sig.smc_info?.has_bsl_sweep || sigConfluences.some(c => c.includes("Liquidity Sweep"));
        if (cFilter === "Daily Bias Aligned") return sigConfluences.includes("Daily Bias Aligned");
        if (cFilter === "4H/1D RSI Divergence") return sig.has_htf_rsi_div || sigConfluences.includes("4H/1D RSI Divergence");
        if (cFilter === "SMC Order Block (OB)") return sig.smc_info?.active_ob || sigConfluences.includes("SMC Order Block (OB)");
        if (cFilter === "SMC FVG Imbalance") return sig.smc_info?.active_fvg || sigConfluences.includes("SMC FVG Imbalance");
        if (cFilter === "DXY Index Aligned") return sig.dxy_info?.aligned || sigConfluences.includes("DXY Index Aligned");
        if (cFilter === "Discount / Premium Zone") return (sig.smc_info?.zone === "DISCOUNT" || sig.smc_info?.zone === "PREMIUM") || sigConfluences.some(c => c.includes("Zone"));
        if (cFilter === "Multi-TF Aligned (3+/4)") return sigConfluences.includes("Multi-TF Aligned (3+/4)");
        return sigConfluences.includes(cFilter);
      });
      if (!matchesAll) return false;
    }
    return true;
  });

  const openModal = (url: string, title: string) => {
    setModalImageUrl(url);
    setModalTitle(title);
    setIsChartModalOpen(true);
  };

  // Helper to resolve diagram URL for pair + timeframe tab
  const getDiagramUrl = (symbolKey: string, tf: string = "grid") => {
    const pairMap = pairDiagrams[symbolKey];
    if (!pairMap) return null;
    if (typeof pairMap === "string") return pairMap; // Fallback legacy string
    return pairMap[tf] || pairMap["grid"] || pairMap["15m"] || null;
  };

  return (
    <div className="flex h-screen bg-[#0b0e14] text-slate-200 font-sans antialiased overflow-hidden selection:bg-blue-600 selection:text-white">
      
      {/* ================= LEFT SIDEBAR NAVIGATION ================= */}
      <aside className="w-64 bg-[#131722] border-r border-slate-800/80 flex flex-col justify-between p-4 z-20 shadow-2xl">
        <div className="space-y-6">
          
          {/* Brand Header */}
          <div className="flex items-center gap-3 px-2 py-1">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center shadow-lg shadow-blue-500/30 ring-1 ring-white/20">
              <Zap className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="font-black text-lg text-white tracking-wider flex items-center gap-1">
                QUANT<span className="text-blue-500">-FX</span>
              </h1>
              <p className="text-[10px] text-slate-400 font-medium tracking-wide">4-TF DAY TRADING ENGINE</p>
            </div>
          </div>

          {/* Navigation Items */}
          <nav className="space-y-1.5">
            <button
              onClick={() => setActiveNavTab("overview")}
              className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-xl font-semibold text-xs transition-all cursor-pointer ${
                activeNavTab === "overview"
                  ? "bg-blue-600/15 text-blue-400 border border-blue-500/30 shadow-md shadow-blue-600/10"
                  : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/50"
              }`}
            >
              <LayoutDashboard className="w-4 h-4" />
              <span>Overview & Analytics</span>
            </button>

            <button
              onClick={() => setActiveNavTab("signals")}
              className={`w-full flex items-center justify-between px-3.5 py-3 rounded-xl font-semibold text-xs transition-all cursor-pointer ${
                activeNavTab === "signals"
                  ? "bg-blue-600/15 text-blue-400 border border-blue-500/30 shadow-md shadow-blue-600/10"
                  : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/50"
              }`}
            >
              <div className="flex items-center gap-3">
                <Target className="w-4 h-4" />
                <span>Day Trade Verdicts</span>
              </div>
              {signals.length > 0 && (
                <span className="bg-emerald-500/20 text-emerald-400 font-bold px-2 py-0.5 rounded-full text-[10px] border border-emerald-500/30">
                  {signals.length}
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveNavTab("charts")}
              className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-xl font-semibold text-xs transition-all cursor-pointer ${
                activeNavTab === "charts"
                  ? "bg-blue-600/15 text-blue-400 border border-blue-500/30 shadow-md shadow-blue-600/10"
                  : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/50"
              }`}
            >
              <LineChart className="w-4 h-4" />
              <span>4-TF Diagrams & Grid</span>
            </button>

            <button
              onClick={() => setActiveNavTab("watchlist")}
              className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-xl font-semibold text-xs transition-all cursor-pointer ${
                activeNavTab === "watchlist"
                  ? "bg-blue-600/15 text-blue-400 border border-blue-500/30 shadow-md shadow-blue-600/10"
                  : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/50"
              }`}
            >
              <Globe className="w-4 h-4" />
              <span>Watchlist & 4H Bias</span>
            </button>

            <button
              onClick={() => setActiveNavTab("news")}
              className={`w-full flex items-center justify-between px-3.5 py-3 rounded-xl font-semibold text-xs transition-all cursor-pointer ${
                activeNavTab === "news"
                  ? "bg-blue-600/15 text-blue-400 border border-blue-500/30 shadow-md shadow-blue-600/10"
                  : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/50"
              }`}
            >
              <div className="flex items-center gap-3">
                <Newspaper className="w-4 h-4 text-amber-400" />
                <span>Forex News & Calendar</span>
              </div>
              {newsInfo && newsInfo.has_high_impact && (
                <span className="bg-rose-500/20 text-rose-400 font-bold px-2 py-0.5 rounded-full text-[10px] border border-rose-500/30">
                  HIGH IMPACT
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveNavTab("journal")}
              className={`w-full flex items-center justify-between px-3.5 py-3 rounded-xl font-semibold text-xs transition-all cursor-pointer ${
                activeNavTab === "journal"
                  ? "bg-blue-600/15 text-blue-400 border border-blue-500/30 shadow-md shadow-blue-600/10"
                  : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/50"
              }`}
            >
              <div className="flex items-center gap-3">
                <BookOpen className="w-4 h-4" />
                <span>Trade Journal</span>
              </div>
              {journalData && journalData.win_rate_percent > 0 && (
                <span className="bg-purple-500/20 text-purple-300 font-bold px-2 py-0.5 rounded-full text-[10px] border border-purple-500/30">
                  {journalData.win_rate_percent}% Win
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveNavTab("backtest")}
              className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-xl font-semibold text-xs transition-all cursor-pointer ${
                activeNavTab === "backtest"
                  ? "bg-blue-600/15 text-blue-400 border border-blue-500/30 shadow-md shadow-blue-600/10"
                  : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/50"
              }`}
            >
              <History className="w-4 h-4" />
              <span>Backtest Engine</span>
            </button>

            <button
              onClick={() => {
                setActiveNavTab("knowledge_graph");
                if (!knowledgeGraphData) handleFetchKnowledgeGraph();
              }}
              className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-xl font-semibold text-xs transition-all cursor-pointer ${
                activeNavTab === "knowledge_graph"
                  ? "bg-blue-600/15 text-blue-400 border border-blue-500/30 shadow-md shadow-blue-600/10"
                  : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/50"
              }`}
            >
              <Zap className="w-4 h-4 text-amber-400" />
              <span>AI Trade Knowledge Graph</span>
            </button>

            <button
              onClick={() => setActiveNavTab("settings")}
              className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-xl font-semibold text-xs transition-all cursor-pointer ${
                activeNavTab === "settings"
                  ? "bg-blue-600/15 text-blue-400 border border-blue-500/30 shadow-md shadow-blue-600/10"
                  : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/50"
              }`}
            >
              <Sliders className="w-4 h-4" />
              <span>Strategy Config</span>
            </button>
          </nav>
        </div>

        {/* Sidebar Footer */}
        <div className="pt-4 border-t border-slate-800/80 space-y-3">
          <div className="bg-slate-900/90 p-3 rounded-xl border border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              <span className="text-[11px] font-semibold text-slate-300">Scanner Engine</span>
            </div>
            <span className="text-[10px] bg-slate-800 px-2 py-0.5 rounded font-mono text-slate-400">15M DayTrade</span>
          </div>
          <div className="text-[10px] text-slate-500 text-center font-mono">
            Last Scan: {lastUpdatedTime || "Just now"}
          </div>
        </div>
      </aside>

      {/* ================= MAIN CONTENT AREA ================= */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden bg-[#0b0e14]">
        
        {/* Top Header Bar */}
        <header className="h-16 bg-[#131722]/80 backdrop-blur-md border-b border-slate-800/80 px-6 flex items-center justify-between shrink-0 z-10">
          <div>
            <h2 className="text-sm font-bold text-white uppercase tracking-wider">
              {activeNavTab === "overview" && "Dashboard Overview & Live Market Analytics"}
              {activeNavTab === "signals" && "4-Timeframe Day Trade Verdicts & Invalidation Rules"}
              {activeNavTab === "charts" && "4-Timeframe Diagram Comparison & 2x2 Composite Grid"}
              {activeNavTab === "watchlist" && "Forex Watchlist Quotes & 4H Trend Bias"}
              {activeNavTab === "settings" && "Technical Strategy & Engine Settings"}
            </h2>
            <p className="text-xs text-slate-400">Day Trading Analysis Engine (1D, 4H, 1H, 15M Top-Down Confluence)</p>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex bg-slate-900/90 p-1 rounded-xl border border-slate-800 text-xs font-semibold">
              {["15m", "1h", "4h", "1d"].map((tf) => (
                <button
                  key={tf}
                  onClick={() => setSelectedTimeframe(tf)}
                  className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
                    selectedTimeframe === tf
                      ? "bg-blue-600 text-white shadow-md shadow-blue-600/20"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  {tf.toUpperCase()}
                </button>
              ))}
            </div>

            <button
              onClick={handleScanNow}
              disabled={isScanning}
              className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 active:scale-95 text-white font-semibold text-xs rounded-xl shadow-lg shadow-blue-600/25 border border-blue-400/30 transition-all disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isScanning ? "animate-spin" : ""}`} />
              <span>{isScanning ? "Scanning 4-TFs..." : "Scan 4-TFs Now"}</span>
            </button>
          </div>
        </header>

        {/* Dynamic Tab Body View */}
        <main className="flex-1 p-6 space-y-6 overflow-y-auto">

          {/* ================= TAB 1: OVERVIEW ================= */}
          {activeNavTab === "overview" && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="p-5 rounded-2xl bg-[#131722] border border-blue-500/30 flex items-center justify-between shadow-lg">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <DollarSign className="w-4 h-4 text-blue-400" />
                      <p className="text-xs text-slate-300 font-bold uppercase tracking-wider">US Dollar Index (DXY)</p>
                    </div>
                    <div className="flex items-baseline gap-2 mt-1">
                      <h3 className="text-2xl font-extrabold text-white">{dxyInfo?.price || "104.50"}</h3>
                      <span className={`text-xs font-bold ${dxyInfo?.change_pct >= 0 ? "text-emerald-400" : "text-rose-400"}`}>
                        {dxyInfo?.change_pct >= 0 ? "+" : ""}{dxyInfo?.change_pct || "0.0"}%
                      </span>
                    </div>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full inline-block mt-1 ${dxyInfo?.bias === 'BULLISH' ? 'bg-emerald-500/20 text-emerald-400' : dxyInfo?.bias === 'BEARISH' ? 'bg-rose-500/20 text-rose-400' : 'bg-slate-800 text-slate-400'}`}>
                      1H Bias: {dxyInfo?.bias || "BULLISH"}
                    </span>
                  </div>
                  <div className="p-3 bg-blue-500/10 rounded-xl text-blue-400 border border-blue-500/20">
                    <Globe className="w-6 h-6" />
                  </div>
                </div>

                <div className="p-5 rounded-2xl bg-[#131722] border border-slate-800/80 flex items-center justify-between shadow-lg">
                  <div>
                    <p className="text-xs text-slate-400 font-medium">Buy / Sell Confluence</p>
                    <div className="flex items-center gap-3 mt-1.5 font-bold text-sm">
                      <span className="text-emerald-400">🟢 {signals.filter(s => s.direction === 'BUY').length} Buy</span>
                      <span className="text-rose-400">🔴 {signals.filter(s => s.direction === 'SELL').length} Sell</span>
                    </div>
                  </div>
                  <div className="p-3 bg-indigo-500/10 rounded-xl text-indigo-400 border border-indigo-500/20">
                    <BarChart3 className="w-6 h-6" />
                  </div>
                </div>

                <div className="p-5 rounded-2xl bg-[#131722] border border-slate-800/80 flex items-center justify-between shadow-lg">
                  <div>
                    <p className="text-xs text-slate-400 font-medium">Monitored Pairs (4 TFs)</p>
                    <h3 className="text-3xl font-extrabold text-white mt-1">{watchlist.length} Pairs</h3>
                  </div>
                  <div className="p-3 bg-amber-500/10 rounded-xl text-amber-400 border border-amber-500/20">
                    <LineChart className="w-6 h-6" />
                  </div>
                </div>

                <div className="p-5 rounded-2xl bg-[#131722] border border-slate-800/80 flex items-center justify-between shadow-lg">
                  <div>
                    <p className="text-xs text-slate-400 font-medium">Engine Status</p>
                    <h3 className="text-sm font-bold text-emerald-400 mt-2 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" /> 4-TF DayTrade Active
                    </h3>
                  </div>
                  <div className="p-3 bg-emerald-500/10 rounded-xl text-emerald-400 border border-emerald-500/20">
                    <Zap className="w-6 h-6" />
                  </div>
                </div>
              </div>

              {/* Main Split */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 space-y-4">
                  <div className="bg-[#131722] p-5 rounded-2xl border border-slate-800/80 shadow-xl">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
                        <Globe className="w-4 h-4 text-blue-400" /> Watchlist & 4H Trend Bias
                      </h3>
                      <button onClick={() => setActiveNavTab("watchlist")} className="text-xs text-blue-400 hover:underline font-semibold">
                        View All
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {watchlist.map((item) => (
                        <div 
                          key={item.symbol} 
                          onClick={() => { setSelectedPair(item.clean_symbol); setActiveNavTab("charts"); }}
                          className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 hover:border-blue-500/50 transition cursor-pointer group"
                        >
                          <div className="flex justify-between items-center">
                            <span className="font-bold text-base text-white group-hover:text-blue-400 transition">{item.clean_symbol}</span>
                            <span className={`text-xs px-2 py-0.5 rounded font-bold ${
                              item.htf_bias === 'BULLISH' ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' :
                              item.htf_bias === 'BEARISH' ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30' : 'bg-slate-700/50 text-slate-300'
                            }`}>
                              {item.htf_bias}
                            </span>
                          </div>
                          <div className="mt-3 flex items-baseline justify-between">
                            <span className="text-xl font-bold font-mono text-slate-100">{item.price.toFixed(5)}</span>
                            <span className={`text-xs font-bold flex items-center ${item.change_pct >= 0 ? "text-emerald-400" : "text-rose-400"}`}>
                              {item.change_pct >= 0 ? <ArrowUpRight className="w-3.5 h-3.5" /> : <ArrowDownRight className="w-3.5 h-3.5" />}
                              {item.change_pct}%
                            </span>
                          </div>
                          <div className="mt-2 text-xs text-slate-400 flex justify-between border-t border-slate-800/80 pt-2">
                            <span>15M RSI: <strong className="text-slate-200">{item.rsi}</strong></span>
                            <span className="text-blue-400 font-semibold flex items-center gap-1">
                              <Eye className="w-3 h-3" /> 4-TF Diagrams
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-5 space-y-4">
                  <div className="bg-[#131722] p-5 rounded-2xl border border-slate-800/80 shadow-xl">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
                        <Award className="w-4 h-4 text-amber-400" /> High-Confluence Day Trade Verdicts
                      </h3>
                      <button onClick={() => setActiveNavTab("signals")} className="text-xs text-blue-400 hover:underline font-semibold">
                        Explore All
                      </button>
                    </div>

                    {signals.length === 0 ? (
                      <div className="p-8 text-center bg-slate-900/50 rounded-xl text-slate-500">
                        <ShieldAlert className="w-8 h-8 mx-auto mb-2 text-slate-600" />
                        <p className="text-xs font-medium text-slate-300">No active signals found.</p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {signals.slice(0, 3).map((sig, idx) => (
                          <div
                            key={idx}
                            onClick={() => { 
                              setSelectedPair(sig.clean_symbol); 
                              setSelectedSignal(sig); 
                              setActiveNavTab("signals"); 
                            }}
                            className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800 hover:border-blue-500/60 transition cursor-pointer"
                          >
                            <div className="flex items-center justify-between">
                              <span className={`px-2 py-0.5 rounded font-bold text-xs ${sig.direction === 'BUY' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'}`}>
                                {sig.direction === 'BUY' ? '🟢 BUY' : '🔴 SELL'} {sig.clean_symbol}
                              </span>
                              <span className="text-[10px] px-2 py-0.5 rounded bg-blue-500/10 text-blue-400 font-bold border border-blue-500/20">
                                {sig.confluence_score || "Grade A+"}
                              </span>
                            </div>
                            <p className="text-xs text-slate-200 mt-2 font-semibold line-clamp-1">{sig.verdict || sig.reason}</p>
                            <div className="mt-2 text-[11px] text-slate-400 flex justify-between font-mono">
                              <span>Entry: <strong>{sig.price.toFixed(5)}</strong></span>
                              <span>R:R: <strong className="text-emerald-400">{sig.risk_reward}</strong></span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ================= TAB 2: DAY TRADE VERDICTS & 4-TF ANALYSIS ================= */}
          {activeNavTab === "signals" && (
            <div className="space-y-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-[#131722] p-4 rounded-2xl border border-slate-800/80">
                <div className="flex items-center gap-2">
                  <Target className="w-5 h-5 text-emerald-400" />
                  <h3 className="font-bold text-white text-base">4-Timeframe Day Trade Verdicts & Setups ({filteredSignals.length})</h3>
                </div>

                <div className="flex bg-slate-900 p-1 rounded-xl border border-slate-800 text-xs font-semibold">
                  <button
                    onClick={() => setActiveSignalFilter("ALL")}
                    className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${activeSignalFilter === "ALL" ? "bg-blue-600 text-white" : "text-slate-400 hover:text-white"}`}
                  >
                    All Signals
                  </button>
                  <button
                    onClick={() => setActiveSignalFilter("BUY")}
                    className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${activeSignalFilter === "BUY" ? "bg-emerald-600 text-white" : "text-slate-400 hover:text-white"}`}
                  >
                    Buy Setups
                  </button>
                  <button
                    onClick={() => setActiveSignalFilter("SELL")}
                    className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${activeSignalFilter === "SELL" ? "bg-rose-600 text-white" : "text-slate-400 hover:text-white"}`}
                  >
                    Sell Setups
                  </button>
                </div>
              </div>

              {/* Interactive Confluence Filter Selector Bar */}
              <div className="bg-[#131722] p-4 rounded-2xl border border-slate-800/80 space-y-3 shadow-lg">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Sliders className="w-4 h-4 text-blue-400" />
                    <span className="text-xs font-extrabold uppercase tracking-wider text-slate-200">Filter Suggested Trades By Confluences:</span>
                  </div>
                  {selectedConfluenceFilters.length > 0 && (
                    <button
                      onClick={() => setSelectedConfluenceFilters([])}
                      className="text-[11px] font-bold text-rose-400 hover:text-rose-300 cursor-pointer bg-rose-500/10 px-2 py-0.5 rounded border border-rose-500/20"
                    >
                      Clear Confluence Filters ({selectedConfluenceFilters.length})
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {[
                    "Liquidity Sweep (SSL/BSL Swept)",
                    "Daily Bias Aligned",
                    "4H/1D RSI Divergence",
                    "Multi-TF Aligned (3+/4)",
                    "SMC Order Block (OB)",
                    "SMC FVG Imbalance",
                    "DXY Index Aligned",
                    "Discount / Premium Zone"
                  ].map((tag) => {
                    const isSelected = selectedConfluenceFilters.includes(tag);
                    return (
                      <button
                        key={tag}
                        onClick={() => {
                          if (isSelected) {
                            setSelectedConfluenceFilters(selectedConfluenceFilters.filter(t => t !== tag));
                          } else {
                            setSelectedConfluenceFilters([...selectedConfluenceFilters, tag]);
                          }
                        }}
                        className={`px-3 py-1.5 rounded-xl font-bold text-xs transition cursor-pointer border flex items-center gap-1.5 ${
                          isSelected
                            ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white border-blue-400 shadow-md shadow-blue-600/20"
                            : "bg-slate-900/90 text-slate-400 border-slate-800 hover:border-slate-700 hover:text-slate-200"
                        }`}
                      >
                        <span className={`w-2 h-2 rounded-full ${isSelected ? "bg-emerald-400 animate-pulse" : "bg-slate-600"}`}></span>
                        <span>{tag}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {filteredSignals.length === 0 ? (
                <div className="p-16 text-center bg-[#131722] rounded-2xl border border-slate-800/80">
                  <ShieldAlert className="w-12 h-12 text-slate-600 mx-auto mb-3" />
                  <h4 className="text-base font-bold text-slate-200">No active day trade setups found for this filter.</h4>
                  <p className="text-xs text-slate-500 mt-1">Click "Scan 4-TFs Now" to execute multi-timeframe analysis.</p>
                </div>
              ) : (
                <div className="space-y-6">
                  {filteredSignals.map((sig, idx) => {
                    const isBuy = sig.direction === "BUY";

                    return (
                      <div
                        key={idx}
                        className="p-6 rounded-2xl bg-[#131722] border border-slate-800/80 hover:border-blue-500/60 transition-all space-y-5 shadow-2xl"
                      >
                        {/* Verdict Header Banner */}
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-4 rounded-xl bg-slate-900/90 border border-slate-800">
                          <div className="flex items-center gap-3">
                            <span className={`px-3.5 py-1.5 rounded-xl font-extrabold text-sm ${isBuy ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/40" : "bg-rose-500/20 text-rose-400 border border-rose-500/40"}`}>
                              {isBuy ? "🟢 BUY" : "🔴 SELL"} {sig.clean_symbol}
                            </span>
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-bold text-amber-400 bg-amber-500/10 px-2.5 py-0.5 rounded-full border border-amber-500/20">
                                  {sig.confluence_score || "Grade A+"}
                                </span>
                                <span className="text-xs text-slate-400 font-mono">15M Execution TF</span>
                              </div>
                              <h4 className="text-sm font-extrabold text-white mt-1">{sig.verdict || sig.reason}</h4>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 border-t md:border-t-0 pt-3 md:pt-0 border-slate-800">
                            <div className="text-right mr-2">
                              <span className="text-[10px] text-slate-500 block uppercase font-medium">Risk/Reward</span>
                              <span className="text-sm font-bold font-mono text-emerald-400">{sig.risk_reward}</span>
                            </div>
                            
                            <button
                              onClick={() => handleLogTrade(sig)}
                              className="px-3.5 py-2 bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-purple-600/25 transition cursor-pointer flex items-center gap-1.5"
                            >
                              <BookOpen className="w-3.5 h-3.5" /> Log to Journal
                            </button>

                            <button
                              onClick={() => handleCalculateRisk(sig)}
                              className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-emerald-400 font-bold text-xs rounded-xl border border-emerald-500/30 transition cursor-pointer flex items-center gap-1.5"
                            >
                              <Calculator className="w-3.5 h-3.5" /> Lot Size Calc
                            </button>

                            <button
                              onClick={() => { 
                                setSelectedPair(sig.clean_symbol); 
                                setSelectedSignal(sig); 
                                setActiveNavTab("charts"); 
                              }}
                              className="px-3.5 py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-blue-600/25 transition cursor-pointer flex items-center gap-1.5"
                            >
                              <Eye className="w-3.5 h-3.5" /> View Diagrams
                            </button>
                          </div>
                        </div>

                        {/* DXY Confluence & SMT Banner */}
                        {sig.dxy_info && (
                          <div className={`p-3 rounded-xl border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs font-semibold ${
                            sig.dxy_info.aligned 
                              ? "bg-blue-500/10 border-blue-500/30 text-blue-300"
                              : sig.dxy_info.smt_divergence 
                              ? "bg-amber-500/10 border-amber-500/30 text-amber-300"
                              : "bg-slate-900/60 border-slate-800 text-slate-400"
                          }`}>
                            <div className="flex items-center gap-2">
                              <DollarSign className="w-4 h-4 text-blue-400 shrink-0" />
                              <span>DXY Index ({sig.dxy_info.dxy_price || "104.50"}): {sig.dxy_info.details}</span>
                            </div>
                            <span className={`px-2.5 py-0.5 rounded text-[10px] font-bold shrink-0 ${
                              sig.dxy_info.aligned ? "bg-emerald-500/20 text-emerald-400" : sig.dxy_info.smt_divergence ? "bg-amber-500/20 text-amber-400" : "bg-slate-800 text-slate-400"
                            }`}>
                              {sig.dxy_info.aligned ? "⚡ DXY ALIGNED (+1 BOOST)" : sig.dxy_info.smt_divergence ? "⚠️ SMT DIVERGENCE" : "DXY NEUTRAL"}
                            </span>
                          </div>
                        )}

                        {/* Trade Parameters Grid */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-900/50 p-4 rounded-xl border border-slate-800/80 text-xs">
                          <div>
                            <span className="text-slate-400 block text-[10px] font-semibold">ENTRY PRICE</span>
                            <span className="font-mono font-bold text-white text-sm">{sig.price.toFixed(5)}</span>
                          </div>
                          <div>
                            <span className="text-slate-400 block text-[10px] font-semibold">STOP LOSS (SL)</span>
                            <div className="flex items-center gap-1.5 mt-0.5">
                              <span className="font-mono font-bold text-rose-400 text-sm">{sig.stop_loss.toFixed(5)}</span>
                              <span className="text-[10px] bg-rose-500/20 text-rose-300 px-1.5 py-0.5 rounded font-mono font-semibold border border-rose-500/30">
                                {sig.stop_loss_pips ? `${sig.stop_loss_pips} pips` : `${(Math.abs(sig.price - sig.stop_loss) / (sig.clean_symbol.includes("JPY") ? 0.01 : sig.clean_symbol.includes("GC") ? 0.1 : 0.0001)).toFixed(1)} pips`}
                              </span>
                            </div>
                          </div>
                          <div>
                            <span className="text-slate-400 block text-[10px] font-semibold">TAKE PROFIT (TP)</span>
                            <div className="flex items-center gap-1.5 mt-0.5">
                              <span className="font-mono font-bold text-emerald-400 text-sm">{sig.take_profit.toFixed(5)}</span>
                              <span className="text-[10px] bg-emerald-500/20 text-emerald-300 px-1.5 py-0.5 rounded font-mono font-semibold border border-emerald-500/30">
                                {sig.take_profit_pips ? `${sig.take_profit_pips} pips` : `${(Math.abs(sig.take_profit - sig.price) / (sig.clean_symbol.includes("JPY") ? 0.01 : sig.clean_symbol.includes("GC") ? 0.1 : 0.0001)).toFixed(1)} pips`}
                              </span>
                            </div>
                          </div>
                          <div>
                            <span className="text-slate-400 block text-[10px] font-semibold">PATTERN TRIGGER & GUARD</span>
                            <div className="flex flex-col gap-0.5 mt-0.5">
                              <span className="font-bold text-amber-400 text-xs">{sig.pattern || "Candlestick Breakout"}</span>
                              <span className="text-[9px] text-emerald-400 font-semibold font-mono">🛡️ Max 50-Pip SL Cap Enforced</span>
                            </div>
                          </div>
                        </div>

                        {/* Calculated Lot Sizing Output */}
                        {riskCalcResult && (
                          <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs space-y-2 animate-in fade-in duration-150">
                            <div className="flex justify-between items-center">
                              <span className="font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
                                <Calculator className="w-4 h-4" /> Position Size Calculator ($10k Account @ 1% Risk)
                              </span>
                              <button onClick={() => setRiskCalcResult(null)} className="text-slate-400 hover:text-white text-xs">✕ Close</button>
                            </div>
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                              <div><span className="text-slate-400 text-[10px] block">STANDARD LOTS</span><strong className="text-emerald-400 text-sm font-mono">{riskCalcResult.recommended_lots} Lots</strong></div>
                              <div><span className="text-slate-400 text-[10px] block">RISK AMOUNT ($)</span><strong className="text-rose-400 font-mono">${riskCalcResult.risk_amount_usd} ({riskCalcResult.stop_loss_pips} pips)</strong></div>
                              <div><span className="text-slate-400 text-[10px] block">TARGET PROFIT ($)</span><strong className="text-emerald-400 font-mono">${riskCalcResult.reward_amount_usd} ({riskCalcResult.take_profit_pips} pips)</strong></div>
                              <div><span className="text-slate-400 text-[10px] block">MINI / MICRO</span><strong className="text-slate-200 font-mono">{riskCalcResult.mini_lots} Mini / {riskCalcResult.micro_lots} Micro</strong></div>
                            </div>
                          </div>
                        )}

                        {/* Active Setup Confluences Badges Bar */}
                        <div className="p-3.5 rounded-xl bg-slate-900/80 border border-blue-500/20 flex flex-wrap items-center justify-between gap-3 text-xs shadow-inner">
                          <div className="flex items-center gap-2">
                            <Sliders className="w-4 h-4 text-blue-400" />
                            <span className="font-extrabold text-blue-300 uppercase tracking-wider text-[11px]">Active Setup Confluences:</span>
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5 font-bold">
                            {(sig.confluences_list && sig.confluences_list.length > 0
                              ? sig.confluences_list
                              : [
                                  sig.has_htf_rsi_div ? "4H/1D RSI Divergence" : null,
                                  sig.smc_info?.active_ob ? "SMC Order Block (OB)" : null,
                                  sig.smc_info?.active_fvg ? "SMC FVG Imbalance" : null,
                                  sig.dxy_info?.aligned ? "DXY Index Aligned" : null
                                ].filter(Boolean)
                            ).map((cTag, cIdx) => (
                              <span key={cIdx} className="px-2.5 py-0.5 rounded-lg bg-blue-500/20 text-blue-300 border border-blue-500/40 text-[11px] font-extrabold flex items-center gap-1">
                                <span className="text-emerald-400">✓</span> {cTag}
                              </span>
                            ))}
                          </div>
                        </div>

                        {/* Smart Money Concepts (SMC) Confluence Factors */}
                        <div className="p-3.5 rounded-xl bg-purple-500/10 border border-purple-500/20 flex flex-wrap items-center justify-between gap-3 text-xs">
                          <div className="flex items-center gap-2">
                            <Zap className="w-4 h-4 text-purple-400" />
                            <span className="font-extrabold text-purple-300 uppercase tracking-wider text-[11px]">Smart Money Concepts (SMC) Confluences:</span>
                          </div>
                          <div className="flex flex-wrap items-center gap-2 font-bold">
                            <span className={`px-2 py-0.5 rounded-lg border text-[11px] ${
                              sig.smc_info?.active_ob ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' : 'bg-slate-800/80 text-slate-400 border-slate-700'
                            }`}>
                              {sig.smc_info?.active_ob ? '⚡ Active Order Block (OB)' : 'No Active OB'}
                            </span>
                            <span className={`px-2 py-0.5 rounded-lg border text-[11px] ${
                              sig.smc_info?.active_fvg ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40' : 'bg-slate-800/80 text-slate-400 border-slate-700'
                            }`}>
                              {sig.smc_info?.active_fvg ? '🎯 Fair Value Gap (FVG)' : 'No Active FVG'}
                            </span>
                            <span className={`px-2 py-0.5 rounded-lg border text-[11px] ${
                              sig.smc_info?.zone === 'DISCOUNT' ? 'bg-blue-500/20 text-blue-300 border-blue-500/40' :
                              sig.smc_info?.zone === 'PREMIUM' ? 'bg-rose-500/20 text-rose-300 border-rose-500/40' :
                              'bg-slate-800/80 text-slate-300 border-slate-700'
                            }`}>
                              🌐 Market Zone: {sig.smc_info?.zone || 'EQUILIBRIUM'}
                            </span>
                          </div>
                        </div>

                        {/* 4-Timeframe Breakdown Grid */}
                        {sig.timeframe_reasons && Object.keys(sig.timeframe_reasons).length > 0 && (
                          <div>
                            <h5 className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-3 flex items-center gap-2">
                              <Layers className="w-4 h-4 text-blue-400" /> 4-Timeframe Analysis Breakdown
                            </h5>
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                              {Object.entries(sig.timeframe_reasons).map(([tf, text]) => (
                                <div key={tf} className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-800/80">
                                  <div className="flex items-center justify-between mb-1.5">
                                    <span className="text-xs font-bold text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded border border-blue-500/20">{tf}</span>
                                    <span className="text-[10px] text-slate-500 font-mono">Timeframe</span>
                                  </div>
                                  <p className="text-xs text-slate-300 font-medium leading-snug">{text}</p>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Early Exit & Risk Invalidation Scenarios Panel */}
                        {sig.early_exit_scenarios && sig.early_exit_scenarios.length > 0 && (
                          <div className="p-4 rounded-xl bg-amber-500/5 border border-amber-500/20 space-y-3">
                            <h5 className="text-xs font-bold text-amber-400 uppercase tracking-wider flex items-center gap-2">
                              <AlertTriangle className="w-4 h-4 text-amber-400" /> ⚠️ Invalidation & Early Exit Scenarios (What-If Rules)
                            </h5>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                              {sig.early_exit_scenarios.map((sc, sIdx) => (
                                <div key={sIdx} className="p-3 rounded-lg bg-slate-900/90 border border-slate-800/80 text-xs">
                                  <span className="font-bold text-slate-200 block mb-1">{sc.name}</span>
                                  <p className="text-slate-400 text-[11px]"><strong>Trigger:</strong> {sc.trigger}</p>
                                  <p className="text-emerald-400 text-[11px] mt-1"><strong>Action:</strong> {sc.action}</p>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ================= TAB 3: CHARTS (4-TIMEFRAME DIAGRAMS & GRID FOR ALL PAIRS) ================= */}
          {activeNavTab === "charts" && (
            <div className="space-y-6">
              {/* Pair & Timeframe Selector Bar */}
              <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 bg-[#131722] p-4 rounded-2xl border border-slate-800/80">
                
                {/* Forex Pair Selector */}
                <div className="flex items-center gap-3">
                  <LineChart className="w-5 h-5 text-blue-400 shrink-0" />
                  <div className="flex flex-wrap items-center gap-2">
                    {watchlist.map((item) => {
                      const isSelected = selectedPair === item.clean_symbol;
                      return (
                        <button
                          key={item.symbol}
                          onClick={() => setSelectedPair(item.clean_symbol)}
                          className={`px-3 py-1.5 rounded-xl font-bold text-xs transition cursor-pointer ${
                            isSelected
                              ? "bg-blue-600 text-white shadow-lg shadow-blue-600/30 ring-2 ring-blue-400/50"
                              : "bg-slate-900/90 text-slate-300 border border-slate-800 hover:border-slate-700 hover:text-white"
                          }`}
                        >
                          {item.clean_symbol}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 4-Timeframe View Mode Tabs */}
                <div className="flex bg-slate-900/90 p-1 rounded-xl border border-slate-800 text-xs font-semibold">
                  <button
                    onClick={() => setSelectedDiagramTF("grid")}
                    className={`px-3 py-1.5 rounded-lg transition cursor-pointer flex items-center gap-1.5 ${
                      selectedDiagramTF === "grid"
                        ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-600/30"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    <Grid className="w-3.5 h-3.5" />
                    <span>🔥 2x2 Composite Grid</span>
                  </button>

                  <button
                    onClick={() => setSelectedDiagramTF("1d")}
                    className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
                      selectedDiagramTF === "1d"
                        ? "bg-blue-600 text-white shadow-md shadow-blue-600/20"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    1D Macro
                  </button>

                  <button
                    onClick={() => setSelectedDiagramTF("4h")}
                    className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
                      selectedDiagramTF === "4h"
                        ? "bg-blue-600 text-white shadow-md shadow-blue-600/20"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    4H Structure
                  </button>

                  <button
                    onClick={() => setSelectedDiagramTF("1h")}
                    className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
                      selectedDiagramTF === "1h"
                        ? "bg-blue-600 text-white shadow-md shadow-blue-600/20"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    1H Trend
                  </button>

                  <button
                    onClick={() => setSelectedDiagramTF("15m")}
                    className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
                      selectedDiagramTF === "15m"
                        ? "bg-blue-600 text-white shadow-md shadow-blue-600/20"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    15M Trigger
                  </button>
                </div>
              </div>

              {/* Chart Diagram Render Container */}
              <div className="bg-[#131722] p-5 sm:p-6 rounded-2xl border border-slate-800/80 space-y-5 shadow-2xl">
                <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-slate-800/80 pb-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-lg sm:text-xl font-extrabold text-white">
                        {selectedPair} — {selectedDiagramTF === "grid" ? "2x2 Composite 4-Timeframe Comparison" : `${selectedDiagramTF.toUpperCase()} Technical Diagram`}
                      </h3>
                      <span className="text-xs bg-blue-500/10 text-blue-400 px-2.5 py-1 rounded-lg border border-blue-500/20 font-mono font-bold">
                        {selectedDiagramTF === "grid" ? "1D + 4H + 1H + 15M" : `${selectedDiagramTF.toUpperCase()} Timeframe`}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-1">TradingView Style High-Resolution Visual Diagram for Top-Down Technical Verification</p>
                  </div>

                  {getDiagramUrl(selectedPair, selectedDiagramTF) && (
                    <button
                      onClick={() => openModal(getDiagramUrl(selectedPair, selectedDiagramTF)!, `${selectedPair} ${selectedDiagramTF.toUpperCase()} Diagram`)}
                      className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-blue-600/25 transition cursor-pointer shrink-0"
                    >
                      <Maximize2 className="w-3.5 h-3.5" /> Fullscreen High-Res
                    </button>
                  )}
                </div>

                {/* Dedicated Responsive Diagram Image Container */}
                <div className="relative w-full bg-slate-950 rounded-2xl overflow-hidden border border-slate-800/80 flex items-center justify-center p-2 min-h-[480px] md:min-h-[620px] lg:min-h-[720px] transition-all">
                  {getDiagramUrl(selectedPair, selectedDiagramTF) ? (
                    <img
                      src={getDiagramUrl(selectedPair, selectedDiagramTF)!}
                      alt={`${selectedPair} ${selectedDiagramTF} Diagram`}
                      className="w-full h-auto max-h-[800px] object-contain rounded-xl shadow-2xl"
                      onError={(e) => {
                        const target = e.currentTarget;
                        const originalUrl = getDiagramUrl(selectedPair, selectedDiagramTF);
                        if (originalUrl && !target.src.includes("http://localhost:8000")) {
                          target.src = `http://localhost:8000${originalUrl}`;
                        }
                      }}
                    />
                  ) : (
                    <div className="text-center p-8">
                      <Activity className="w-10 h-10 text-slate-600 mx-auto mb-3 animate-pulse" />
                      <p className="text-sm font-bold text-slate-300">Generating 4-Timeframe diagrams for {selectedPair}...</p>
                      <p className="text-xs text-slate-500 mt-1">Click "Scan 4-TFs Now" to update chart diagrams.</p>
                    </div>
                  )}
                </div>

                {/* Technical Reasons Breakdown Below Diagram (Does not compress image) */}
                {selectedSignal && selectedSignal.clean_symbol === selectedPair && selectedSignal.timeframe_reasons && (
                  <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800/80 space-y-3">
                    <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
                      <Layers className="w-4 h-4 text-blue-400" /> Active Signal Confluence Details — {selectedPair}
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                      {Object.entries(selectedSignal.timeframe_reasons).map(([tf, text]) => (
                        <div key={tf} className="p-3 rounded-lg bg-slate-950 border border-slate-800 text-xs">
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-bold text-blue-400 text-[11px]">{tf} Timeframe</span>
                          </div>
                          <p className="text-slate-300 text-[11px] leading-snug">{text}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ================= TAB 4: WATCHLIST & 4H TREND BIAS ================= */}
          {activeNavTab === "watchlist" && (
            <div className="space-y-6">
              <div className="bg-[#131722] p-6 rounded-2xl border border-slate-800/80 shadow-2xl">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h3 className="text-lg font-extrabold text-white">Forex Market Watchlist & Multi-Timeframe Bias</h3>
                    <p className="text-xs text-slate-400">Live quotes, 24h performance, RSI momentum, and 4H trend structure</p>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-800 text-[11px] font-bold uppercase text-slate-400 tracking-wider">
                        <th className="py-3 px-4">Forex Pair</th>
                        <th className="py-3 px-4">Current Price</th>
                        <th className="py-3 px-4">24h Change</th>
                        <th className="py-3 px-4">15M RSI</th>
                        <th className="py-3 px-4">4H Trend Bias</th>
                        <th className="py-3 px-4 text-right">4-TF Diagram Chart</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60 text-xs font-medium">
                      {watchlist.map((item) => (
                        <tr key={item.symbol} className="hover:bg-slate-900/50 transition">
                          <td className="py-4 px-4 font-bold text-white text-sm">{item.clean_symbol}</td>
                          <td className="py-4 px-4 font-mono font-bold text-slate-100">{item.price.toFixed(5)}</td>
                          <td className="py-4 px-4">
                            <span className={`font-bold inline-flex items-center gap-1 ${item.change_pct >= 0 ? "text-emerald-400" : "text-rose-400"}`}>
                              {item.change_pct >= 0 ? <ArrowUpRight className="w-3.5 h-3.5" /> : <ArrowDownRight className="w-3.5 h-3.5" />}
                              {item.change_pct}%
                            </span>
                          </td>
                          <td className="py-4 px-4 font-mono">{item.rsi}</td>
                          <td className="py-4 px-4">
                            <span className={`px-2.5 py-1 rounded-lg font-bold text-[11px] ${
                              item.htf_bias === 'BULLISH' ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' :
                              item.htf_bias === 'BEARISH' ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30' : 'bg-slate-800 text-slate-300'
                            }`}>
                              {item.htf_bias}
                            </span>
                          </td>
                          <td className="py-4 px-4 text-right">
                            <button
                              onClick={() => { setSelectedPair(item.clean_symbol); setSelectedDiagramTF("grid"); setActiveNavTab("charts"); }}
                              className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-blue-400 font-bold rounded-lg border border-slate-700 text-xs transition cursor-pointer inline-flex items-center gap-1.5"
                            >
                              <Eye className="w-3.5 h-3.5" /> View 4-TF Diagrams
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ================= TAB 5: FOREX NEWS & MACROECONOMIC CALENDAR ================= */}
          {activeNavTab === "news" && (
            <div className="space-y-6">
              {/* Header Bar */}
              <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-[#131722] p-5 rounded-2xl border border-slate-800/80">
                <div>
                  <h3 className="text-lg font-extrabold text-white flex items-center gap-2">
                    <Newspaper className="w-5 h-5 text-amber-400" /> Forex Economic News & Macro Calendar
                  </h3>
                  <p className="text-xs text-slate-400 mt-1">Real-time macroeconomic news, central bank events, and volatility risk alerts for your Forex pairs</p>
                </div>

                <div className="flex items-center gap-3">
                  <select
                    value={selectedPair}
                    onChange={(e) => {
                      setSelectedPair(e.target.value);
                      fetch("/api/news?symbol=" + e.target.value).then(r => r.json()).then(setNewsInfo);
                    }}
                    className="bg-slate-900 border border-slate-700 text-white text-xs rounded-xl px-3 py-2 font-bold focus:outline-none focus:border-blue-500"
                  >
                    <option value="ALL">🌐 ALL CURRENCIES (Global Macro)</option>
                    {watchlist.map((w) => (
                      <option key={w.clean_symbol} value={w.clean_symbol}>
                        {w.clean_symbol}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* High Impact Alert Banner */}
              {newsInfo && (
                <div className={`p-4 rounded-xl border flex items-center gap-3 ${
                  newsInfo.has_high_impact 
                    ? "bg-rose-500/10 border-rose-500/30 text-rose-400" 
                    : "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
                }`}>
                  <ShieldAlert className="w-5 h-5 shrink-0" />
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider">
                      {newsInfo.has_high_impact ? `⚠️ HIGH VOLATILITY RISK DETECTED FOR ${selectedPair === 'ALL' ? 'GLOBAL MACRO' : selectedPair}` : `🟢 STABLE LIQUIDITY CONDITIONS FOR ${selectedPair === 'ALL' ? 'GLOBAL MACRO' : selectedPair}`}
                    </h4>
                    <p className="text-xs text-slate-300 mt-0.5">
                      {newsInfo.has_high_impact 
                        ? "High-impact CPI/NFP or Central Bank rate decision news is active. SMC Order Block entries should be paused 30 mins before/after release to prevent stop-hunts."
                        : "No high-impact news releases detected within the immediate trading window. Technical SMC Order Blocks & FVGs remain valid."}
                    </p>
                  </div>
                </div>
              )}

              {/* Macro Events & Headlines Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Upcoming Macro Events */}
                <div className="bg-[#131722] p-6 rounded-2xl border border-slate-800/80 shadow-2xl space-y-4">
                  <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-blue-400" /> Economic Calendar Events (All Currencies — USD, EUR, GBP, JPY)
                  </h4>

                  {newsInfo?.events && newsInfo.events.length > 0 ? (
                    <div className="space-y-3">
                      {newsInfo.events.map((ev: any, idx: number) => (
                        <div key={idx} className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-800 flex items-center justify-between">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                ev.impact === 'HIGH' ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30' :
                                ev.impact === 'MEDIUM' ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30' :
                                'bg-slate-800 text-slate-400'
                              }`}>
                                {ev.impact} IMPACT
                              </span>
                              <span className="text-xs font-bold text-white">{ev.event}</span>
                            </div>
                            <p className="text-[11px] text-slate-400">Affected Currency: <strong className="text-slate-200">{ev.currency}</strong></p>
                          </div>
                          <div className="text-right font-mono text-xs text-slate-300 font-bold">
                            {ev.time || "Today"}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="p-6 text-center bg-slate-900/40 rounded-xl border border-slate-800/80 text-slate-400 text-xs font-semibold">
                      No upcoming macroeconomic events scheduled for {selectedPair} in the current session.
                    </div>
                  )}
                </div>

                {/* Forex News Headlines */}
                <div className="bg-[#131722] p-6 rounded-2xl border border-slate-800/80 shadow-2xl space-y-4">
                  <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
                    <Globe className="w-4 h-4 text-emerald-400" /> Live Forex News Headlines ({selectedPair})
                  </h4>

                  {newsInfo?.headlines && newsInfo.headlines.length > 0 ? (
                    <div className="space-y-3">
                      {newsInfo.headlines.map((hl: any, idx: number) => (
                        <div key={idx} className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-800 space-y-1.5">
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] font-mono text-slate-400">{hl.published || "Recently"}</span>
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                              hl.bias === 'BULLISH' ? 'bg-emerald-500/20 text-emerald-400' :
                              hl.bias === 'BEARISH' ? 'bg-rose-500/20 text-rose-400' :
                              'bg-slate-800 text-slate-400'
                            }`}>
                              {hl.bias || "NEUTRAL"}
                            </span>
                          </div>
                          <h5 className="text-xs font-bold text-white leading-snug">{hl.title}</h5>
                          <p className="text-[11px] text-slate-400 line-clamp-2">{hl.summary}</p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="p-6 text-center bg-slate-900/40 rounded-xl border border-slate-800/80 text-slate-400 text-xs font-semibold">
                      No live news headlines published for {selectedPair} at this time.
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ================= TAB 5: TRADE JOURNAL & PERFORMANCE ANALYTICS ================= */}
          {activeNavTab === "journal" && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-[#131722] p-5 rounded-2xl border border-slate-800/80">
                <div>
                  <h3 className="text-lg font-extrabold text-white flex items-center gap-2">
                    <BookOpen className="w-5 h-5 text-purple-400" /> Trade Journal & Live Win-Rate Analytics
                  </h3>
                  <p className="text-xs text-slate-400 mt-1">Track logged setups, record execution outcomes, and monitor cumulative strategy profitability</p>
                </div>
              </div>

              {/* Journal Metrics Bar */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="p-5 rounded-2xl bg-[#131722] border border-slate-800/80 shadow-lg">
                  <span className="text-xs text-slate-400 font-medium block">WIN RATE %</span>
                  <h3 className="text-3xl font-extrabold text-purple-400 mt-1">{journalData?.win_rate_percent || 0}%</h3>
                  <span className="text-[10px] text-slate-500 font-mono mt-1 block">{journalData?.wins || 0} Wins / {journalData?.losses || 0} Losses</span>
                </div>

                <div className="p-5 rounded-2xl bg-[#131722] border border-slate-800/80 shadow-lg">
                  <span className="text-xs text-slate-400 font-medium block">NET PnL ($)</span>
                  <h3 className={`text-3xl font-extrabold mt-1 ${(journalData?.net_pnl_usd || 0) >= 0 ? "text-emerald-400" : "text-rose-400"}`}>
                    ${journalData?.net_pnl_usd || 0}
                  </h3>
                  <span className="text-[10px] text-slate-500 font-mono mt-1 block">Cumulative Net Realized</span>
                </div>

                <div className="p-5 rounded-2xl bg-[#131722] border border-slate-800/80 shadow-lg">
                  <span className="text-xs text-slate-400 font-medium block">TOTAL LOGGED TRADES</span>
                  <h3 className="text-3xl font-extrabold text-white mt-1">{journalData?.total_logged || 0}</h3>
                  <span className="text-[10px] text-slate-500 font-mono mt-1 block">{journalData?.open_trades || 0} Open Active Positions</span>
                </div>

                <div className="p-5 rounded-2xl bg-[#131722] border border-slate-800/80 shadow-lg">
                  <span className="text-xs text-slate-400 font-medium block">CLOSED TRADES</span>
                  <h3 className="text-3xl font-extrabold text-blue-400 mt-1">{journalData?.closed_trades || 0}</h3>
                  <span className="text-[10px] text-slate-500 font-mono mt-1 block">Completed Outcomes</span>
                </div>
              </div>

              {/* Journal Trade Log Table */}
              <div className="bg-[#131722] p-6 rounded-2xl border border-slate-800/80 shadow-2xl space-y-4">
                <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider">Logged Trade History & Actions</h4>
                
                {(!journalData?.trades || journalData.trades.length === 0) ? (
                  <div className="p-12 text-center bg-slate-900/50 rounded-xl text-slate-500">
                    <BookOpen className="w-8 h-8 mx-auto mb-2 text-slate-600" />
                    <p className="text-xs font-medium text-slate-300">No trades logged in Journal yet.</p>
                    <p className="text-[11px] text-slate-500 mt-1">Click "Log to Journal" on any active signal card to track trades here!</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-slate-800 text-[11px] font-bold uppercase text-slate-400 tracking-wider">
                          <th className="py-3 px-4">Trade ID</th>
                          <th className="py-3 px-4">Pair</th>
                          <th className="py-3 px-4">Direction</th>
                          <th className="py-3 px-4">Entry / SL / TP</th>
                          <th className="py-3 px-4">Status</th>
                          <th className="py-3 px-4">PnL ($)</th>
                          <th className="py-3 px-4 text-right">Update Outcome</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/60 font-medium">
                        {journalData.trades.map((trd: any) => (
                          <tr key={trd.id} className="hover:bg-slate-900/50 transition">
                            <td className="py-3.5 px-4 font-mono text-slate-400">{trd.id}</td>
                            <td className="py-3.5 px-4 font-bold text-white">{trd.clean_symbol}</td>
                            <td className="py-3.5 px-4">
                              <span className={`px-2 py-0.5 rounded font-bold text-[11px] ${trd.direction === 'BUY' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'}`}>
                                {trd.direction}
                              </span>
                            </td>
                            <td className="py-3.5 px-4 font-mono text-slate-300">
                              Entry: {trd.entry_price} | SL: {trd.stop_loss} | TP: {trd.take_profit}
                            </td>
                            <td className="py-3.5 px-4">
                              <span className={`px-2.5 py-1 rounded-lg font-bold text-[11px] ${
                                trd.status === 'WIN' ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' :
                                trd.status === 'LOSS' ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30' :
                                'bg-slate-800 text-slate-300'
                              }`}>
                                {trd.status}
                              </span>
                            </td>
                            <td className={`py-3.5 px-4 font-bold font-mono ${trd.pnl_usd > 0 ? "text-emerald-400" : trd.pnl_usd < 0 ? "text-rose-400" : "text-slate-400"}`}>
                              ${trd.pnl_usd}
                            </td>
                            <td className="py-3.5 px-4 text-right">
                              {trd.status === 'OPEN' ? (
                                <div className="inline-flex gap-1.5">
                                  <button
                                    onClick={() => handleUpdateTradeOutcome(trd.id, "WIN", 200)}
                                    className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[10px] rounded-lg transition cursor-pointer"
                                  >
                                    +WIN
                                  </button>
                                  <button
                                    onClick={() => handleUpdateTradeOutcome(trd.id, "LOSS", -100)}
                                    className="px-2.5 py-1 bg-rose-600 hover:bg-rose-500 text-white font-bold text-[10px] rounded-lg transition cursor-pointer"
                                  >
                                    -LOSS
                                  </button>
                                  <button
                                    onClick={() => handleUpdateTradeOutcome(trd.id, "BREAKEVEN", 0)}
                                    className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-[10px] rounded-lg border border-slate-700 transition cursor-pointer"
                                  >
                                    BE
                                  </button>
                                </div>
                              ) : (
                                <span className="text-[11px] text-slate-500 font-mono">Completed</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ================= TAB 6: HISTORICAL BACKTEST ENGINE ================= */}
          {activeNavTab === "backtest" && (
            <div className="space-y-6">
              <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-[#131722] p-5 rounded-2xl border border-slate-800/80">
                <div>
                  <h3 className="text-lg font-extrabold text-white flex items-center gap-2">
                    <History className="w-5 h-5 text-blue-400" /> Multi-Timeframe Historical Backtesting Engine
                  </h3>
                  <p className="text-xs text-slate-400 mt-1">Simulate top-down SMC + TA strategy performance over 15M/1H/4H/1D bar data</p>
                </div>

                <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
                  <div className="flex items-center gap-2">
                    <label className="text-xs text-slate-400 font-semibold">Pair:</label>
                    <select
                      value={selectedPair}
                      onChange={(e) => setSelectedPair(e.target.value)}
                      className="bg-slate-900 border border-slate-700 text-white text-xs rounded-xl px-3 py-2 font-bold focus:outline-none focus:border-blue-500"
                    >
                      {watchlist.map((w) => (
                        <option key={w.clean_symbol} value={w.clean_symbol}>
                          {w.clean_symbol}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex items-center gap-2">
                    <label className="text-xs text-slate-400 font-semibold">Capital ($):</label>
                    <input
                      type="number"
                      value={accountBalance}
                      onChange={(e) => setAccountBalance(Number(e.target.value))}
                      className="w-24 bg-slate-900 border border-slate-700 text-white text-xs rounded-xl px-3 py-2 font-mono font-bold focus:outline-none focus:border-blue-500"
                    />
                  </div>

                  <div className="flex items-center gap-2">
                    <label className="text-xs text-slate-400 font-semibold">Period:</label>
                    <select
                      value={backtestPeriod}
                      onChange={(e) => setBacktestPeriod(e.target.value)}
                      className="bg-slate-900 border border-slate-700 text-white text-xs rounded-xl px-3 py-2 font-bold focus:outline-none focus:border-blue-500"
                    >
                      <option value="1wk">1 Week</option>
                      <option value="1mo">1 Month (30 Days)</option>
                      <option value="60d">60 Days (2 Months)</option>
                    </select>
                  </div>

                  <button
                    onClick={() => {
                      const nextVal = !liquidityFilterEnabled;
                      setLiquidityFilterEnabled(nextVal);
                      handleRunBacktest(selectedPair, false, dxyFilterEnabled, asianFilterEnabled, newsFilterEnabled, trailingFilterEnabled, dailyBiasFilterEnabled, nextVal);
                    }}
                    className={`px-3 py-2 rounded-xl border text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                      liquidityFilterEnabled 
                        ? "bg-cyan-600/20 text-cyan-300 border-cyan-500/40 shadow-md shadow-cyan-600/10" 
                        : "bg-slate-900 text-slate-400 border-slate-700 hover:text-white"
                    }`}
                  >
                    <Target className="w-3.5 h-3.5" />
                    <span>Liquidity Filter: {liquidityFilterEnabled ? "ON (Sweep Only)" : "OFF (All SMC Setups)"}</span>
                  </button>

                  <button
                    onClick={() => {
                      const nextVal = !dailyBiasFilterEnabled;
                      setDailyBiasFilterEnabled(nextVal);
                      handleRunBacktest(selectedPair, false, dxyFilterEnabled, asianFilterEnabled, newsFilterEnabled, trailingFilterEnabled, nextVal, liquidityFilterEnabled);
                    }}
                    className={`px-3 py-2 rounded-xl border text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                      dailyBiasFilterEnabled 
                        ? "bg-purple-600/20 text-purple-300 border-purple-500/40 shadow-md shadow-purple-600/10" 
                        : "bg-slate-900 text-slate-400 border-slate-700 hover:text-white"
                    }`}
                  >
                    <TrendingUp className="w-3.5 h-3.5" />
                    <span>Daily Bias Filter: {dailyBiasFilterEnabled ? "ON (Day's Bias Only)" : "OFF (All Directions)"}</span>
                  </button>

                  <button
                    onClick={() => {
                      const nextVal = !dxyFilterEnabled;
                      setDxyFilterEnabled(nextVal);
                      handleRunBacktest(selectedPair, false, nextVal, asianFilterEnabled, newsFilterEnabled, trailingFilterEnabled, dailyBiasFilterEnabled, liquidityFilterEnabled);
                    }}
                    className={`px-3 py-2 rounded-xl border text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                      dxyFilterEnabled 
                        ? "bg-blue-600/20 text-blue-300 border-blue-500/40 shadow-md shadow-blue-600/10" 
                        : "bg-slate-900 text-slate-400 border-slate-700 hover:text-white"
                    }`}
                  >
                    <DollarSign className="w-3.5 h-3.5" />
                    <span>DXY Filter: {dxyFilterEnabled ? "ON (Aligned Only)" : "OFF (All Signals)"}</span>
                  </button>

                  <button
                    onClick={() => {
                      const nextVal = !asianFilterEnabled;
                      setAsianFilterEnabled(nextVal);
                      handleRunBacktest(selectedPair, false, dxyFilterEnabled, nextVal, newsFilterEnabled, trailingFilterEnabled, dailyBiasFilterEnabled, liquidityFilterEnabled);
                    }}
                    className={`px-3 py-2 rounded-xl border text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                      asianFilterEnabled 
                        ? "bg-amber-600/20 text-amber-300 border-amber-500/40 shadow-md shadow-amber-600/10" 
                        : "bg-slate-900 text-slate-400 border-slate-700 hover:text-white"
                    }`}
                  >
                    <Clock className="w-3.5 h-3.5" />
                    <span>Asian Filter: {asianFilterEnabled ? "ON (London/NY Only)" : "OFF (24 Hours)"}</span>
                  </button>

                  <button
                    onClick={() => {
                      const nextVal = !newsFilterEnabled;
                      setNewsFilterEnabled(nextVal);
                      handleRunBacktest(selectedPair, false, dxyFilterEnabled, asianFilterEnabled, nextVal, trailingFilterEnabled, dailyBiasFilterEnabled, liquidityFilterEnabled);
                    }}
                    className={`px-3 py-2 rounded-xl border text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                      newsFilterEnabled 
                        ? "bg-rose-600/20 text-rose-300 border-rose-500/40 shadow-md shadow-rose-600/10" 
                        : "bg-slate-900 text-slate-400 border-slate-700 hover:text-white"
                    }`}
                  >
                    <Newspaper className="w-3.5 h-3.5" />
                    <span>News Filter: {newsFilterEnabled ? "ON (±30m Blackout)" : "OFF (All Times)"}</span>
                  </button>

                  <button
                    onClick={() => {
                      const nextVal = !trailingFilterEnabled;
                      setTrailingFilterEnabled(nextVal);
                      handleRunBacktest(selectedPair, false, dxyFilterEnabled, asianFilterEnabled, newsFilterEnabled, nextVal, dailyBiasFilterEnabled, liquidityFilterEnabled);
                    }}
                    className={`px-3 py-2 rounded-xl border text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                      trailingFilterEnabled 
                        ? "bg-emerald-600/20 text-emerald-300 border-emerald-500/40 shadow-md shadow-emerald-600/10" 
                        : "bg-slate-900 text-slate-400 border-slate-700 hover:text-white"
                    }`}
                  >
                    <Zap className="w-3.5 h-3.5" />
                    <span>Trailing SL: {trailingFilterEnabled ? "ON (+2.0R Trail / 1:3.0R TP)" : "OFF (Static TP)"}</span>
                  </button>

                  <button
                    onClick={() => handleRunBacktest(selectedPair, true, dxyFilterEnabled, asianFilterEnabled, newsFilterEnabled, trailingFilterEnabled, dailyBiasFilterEnabled, liquidityFilterEnabled)}
                    disabled={isBacktesting}
                    className="px-5 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-blue-600/30 transition cursor-pointer flex items-center gap-2 disabled:opacity-50"
                  >
                    <Play className="w-4 h-4" />
                    {isBacktesting ? "Simulating..." : `Run Backtest`}
                  </button>
                </div>
              </div>

              {isBacktesting && (
                <div className="p-12 text-center bg-[#131722] rounded-2xl border border-blue-500/40 text-slate-300 space-y-3 shadow-2xl animate-in fade-in duration-200">
                  <RefreshCw className="w-10 h-10 text-blue-400 mx-auto animate-spin" />
                  <h4 className="text-sm font-extrabold text-white">Simulating Top-Down Strategy for {selectedPair}...</h4>
                  <p className="text-xs text-slate-400 max-w-md mx-auto">
                    Fetching historical candle data and analyzing SMC Order Blocks, FVGs & Multi-TF Confluence across historical bars...
                  </p>
                </div>
              )}

              {!backtestResult && !isBacktesting && (
                <div className="p-12 text-center bg-[#131722] rounded-2xl border border-slate-800/80 text-slate-400 space-y-3 shadow-xl">
                  <History className="w-12 h-12 text-blue-500/60 mx-auto animate-pulse" />
                  <h4 className="text-sm font-bold text-white">Ready to Backtest Multi-Timeframe Strategy</h4>
                  <p className="text-xs text-slate-400 max-w-md mx-auto">
                    Select a Forex pair and initial capital above, then click <strong>"Run Backtest"</strong> to simulate 15M/1H/4H/1D top-down SMC entries over historical price data.
                  </p>
                </div>
              )}

              {backtestResult?.error && (
                <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs font-semibold flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4" />
                  {backtestResult.error}
                </div>
              )}

              {backtestResult && !backtestResult.error && (
                <div className="space-y-6">
                  {/* Backtest Stats Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="p-5 rounded-2xl bg-[#131722] border border-slate-800/80 shadow-lg">
                      <span className="text-xs text-slate-400 font-medium block">BACKTEST WIN RATE</span>
                      <h3 className="text-3xl font-extrabold text-emerald-400 mt-1">{backtestResult.win_rate_percent}%</h3>
                      <span className="text-[10px] text-slate-500 font-mono mt-1 block">{backtestResult.wins} Wins / {backtestResult.losses} Losses</span>
                    </div>

                    <div className="p-5 rounded-2xl bg-[#131722] border border-slate-800/80 shadow-lg">
                      <span className="text-xs text-slate-400 font-medium block">PROFIT FACTOR</span>
                      <h3 className="text-3xl font-extrabold text-amber-400 mt-1">{backtestResult.profit_factor}</h3>
                      <span className="text-[10px] text-slate-500 font-mono mt-1 block">Gross Profit / Gross Loss Ratio</span>
                    </div>

                    <div className="p-5 rounded-2xl bg-[#131722] border border-slate-800/80 shadow-lg">
                      <span className="text-xs text-slate-400 font-medium block">NET EQUITY RETURN</span>
                      <h3 className={`text-3xl font-extrabold mt-1 ${backtestResult.net_pnl_usd >= 0 ? "text-emerald-400" : "text-rose-400"}`}>
                        +{backtestResult.pnl_percent}% (${backtestResult.net_pnl_usd})
                      </h3>
                      <span className="text-[10px] text-slate-500 font-mono mt-1 block">Final: ${backtestResult.final_capital}</span>
                    </div>

                    <div className="p-5 rounded-2xl bg-[#131722] border border-slate-800/80 shadow-lg">
                      <span className="text-xs text-slate-400 font-medium block">MAX DRAWDOWN</span>
                      <h3 className="text-3xl font-extrabold text-rose-400 mt-1">{backtestResult.max_drawdown_percent}%</h3>
                      <span className="text-[10px] text-slate-500 font-mono mt-1 block">Peak-to-Trough Peak Decline</span>
                    </div>
                  </div>

                  {/* Backtest Executed Trade Logs */}
                  {(() => {
                    const allTrades = backtestResult.trades || [];
                    const totalTrades = allTrades.length;
                    const pageSize = backtestPageSize === -1 ? totalTrades : backtestPageSize;
                    const totalPages = Math.ceil(totalTrades / (pageSize || 1)) || 1;
                    const currPage = Math.min(backtestPage, totalPages);
                    const startIdx = (currPage - 1) * pageSize;
                    const visibleTrades = allTrades.slice(startIdx, startIdx + pageSize);

                    return (
                      <div className="bg-[#131722] p-6 rounded-2xl border border-slate-800/80 shadow-2xl space-y-4">
                        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                          <div>
                            <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                              All Simulated Trade Executions ({backtestResult.symbol})
                            </h4>
                            <p className="text-[11px] text-slate-400 mt-0.5">
                              Showing {totalTrades === 0 ? 0 : startIdx + 1} - {Math.min(startIdx + pageSize, totalTrades)} of {totalTrades} total trades
                            </p>
                          </div>

                          <div className="flex items-center gap-3">
                            <div className="flex items-center gap-1.5 text-xs text-slate-400">
                              <span>Per Page:</span>
                              <select
                                value={backtestPageSize}
                                onChange={(e) => { setBacktestPageSize(Number(e.target.value)); setBacktestPage(1); }}
                                className="bg-slate-900 border border-slate-700 text-white rounded-lg px-2 py-1 font-bold text-xs"
                              >
                                <option value={15}>15</option>
                                <option value={30}>30</option>
                                <option value={50}>50</option>
                                <option value={-1}>All ({totalTrades})</option>
                              </select>
                            </div>

                            <div className="flex items-center gap-1">
                              <button
                                onClick={() => setBacktestPage(p => Math.max(1, p - 1))}
                                disabled={currPage <= 1}
                                className="px-2.5 py-1 bg-slate-900 hover:bg-slate-800 text-slate-300 disabled:opacity-40 rounded-lg border border-slate-700 text-xs font-bold transition cursor-pointer"
                              >
                                Prev
                              </button>
                              <span className="text-xs font-bold text-slate-300 px-2 font-mono">
                                {currPage} / {totalPages}
                              </span>
                              <button
                                onClick={() => setBacktestPage(p => Math.min(totalPages, p + 1))}
                                disabled={currPage >= totalPages}
                                className="px-2.5 py-1 bg-slate-900 hover:bg-slate-800 text-slate-300 disabled:opacity-40 rounded-lg border border-slate-700 text-xs font-bold transition cursor-pointer"
                              >
                                Next
                              </button>
                            </div>
                          </div>
                        </div>

                        <div className="overflow-x-auto">
                          <table className="w-full text-left border-collapse text-xs">
                            <thead>
                              <tr className="border-b border-slate-800 text-[11px] font-bold uppercase text-slate-400 tracking-wider">
                                <th className="py-3 px-4">#</th>
                                <th className="py-3 px-4">Date / Time</th>
                                <th className="py-3 px-4">Direction</th>
                                <th className="py-3 px-4">Entry</th>
                                <th className="py-3 px-4">Stop Loss</th>
                                <th className="py-3 px-4">Take Profit</th>
                                <th className="py-3 px-4">Outcome</th>
                                <th className="py-3 px-4 text-right">PnL ($)</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-800/60 font-medium">
                              {visibleTrades.map((tr: any, idx: number) => (
                                <tr key={startIdx + idx} className="hover:bg-slate-900/50 transition">
                                  <td className="py-3 px-4 font-mono text-slate-500">{startIdx + idx + 1}</td>
                                  <td className="py-3 px-4 font-mono text-slate-400">{tr.timestamp}</td>
                                  <td className="py-3 px-4">
                                    <span className={`px-2 py-0.5 rounded font-bold text-[11px] ${tr.direction === 'BUY' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'}`}>
                                      {tr.direction}
                                    </span>
                                  </td>
                                  <td className="py-3 px-4 font-mono text-slate-200">{tr.entry.toFixed(5)}</td>
                                  <td className="py-3 px-4 font-mono text-rose-400">{tr.sl.toFixed(5)}</td>
                                  <td className="py-3 px-4 font-mono text-emerald-400">{tr.tp.toFixed(5)}</td>
                                  <td className="py-3 px-4">
                                    <span className={`px-2 py-0.5 rounded font-bold text-[11px] ${tr.outcome === 'WIN' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'}`}>
                                      {tr.outcome}
                                    </span>
                                  </td>
                                  <td className={`py-3 px-4 text-right font-mono font-bold ${tr.pnl > 0 ? "text-emerald-400" : tr.pnl < 0 ? "text-rose-400" : "text-slate-400"}`}>
                                    ${tr.pnl}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              )}
            </div>
          )}

          {/* ================= TAB: AI TRADE KNOWLEDGE GRAPH & NETWORK DIAGRAM ================= */}
          {activeNavTab === "knowledge_graph" && (
            <div className="space-y-6">
              {/* Control Header */}
              <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-[#131722] p-5 rounded-2xl border border-slate-800/80">
                <div>
                  <h3 className="text-lg font-extrabold text-white flex items-center gap-2">
                    <Zap className="w-5 h-5 text-amber-400" /> Quantitative Trade Knowledge Graph & AI Diagnostics
                  </h3>
                  <p className="text-xs text-slate-400 mt-1">Graph neural network analyzing session patterns, failure nodes & win/loss correlations</p>
                </div>

                <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
                  <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800 text-xs font-bold">
                    <button
                      onClick={() => {
                        setKgMode("latest");
                        handleFetchKnowledgeGraph(selectedPair, false, "latest");
                      }}
                      className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
                        kgMode === "latest"
                          ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md"
                          : "text-slate-400 hover:text-white"
                      }`}
                    >
                      🔥 Newest Live Scan (Clean View)
                    </button>

                    <button
                      onClick={() => {
                        setKgMode("history");
                        handleFetchKnowledgeGraph(selectedPair, false, "history");
                      }}
                      className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
                        kgMode === "history"
                          ? "bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-md"
                          : "text-slate-400 hover:text-white"
                      }`}
                    >
                      📜 Historical Backtest Audit (History)
                    </button>
                  </div>

                  <select
                    value={selectedPair}
                    onChange={(e) => {
                      setSelectedPair(e.target.value);
                      handleFetchKnowledgeGraph(e.target.value, false, kgMode);
                    }}
                    className="bg-slate-900 border border-slate-700 text-white text-xs rounded-xl px-3 py-2 font-bold focus:outline-none focus:border-blue-500"
                  >
                    {watchlist.map((w) => (
                      <option key={w.clean_symbol} value={w.clean_symbol}>
                        {w.clean_symbol}
                      </option>
                    ))}
                  </select>

                  <button
                    onClick={() => handleFetchKnowledgeGraph(selectedPair, true, kgMode)}
                    disabled={isLoadingKg}
                    className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700 font-bold text-xs rounded-xl transition cursor-pointer flex items-center gap-2 disabled:opacity-50"
                  >
                    <RefreshCw className={`w-4 h-4 ${isLoadingKg ? "animate-spin" : ""}`} />
                    {isLoadingKg ? "Refreshing..." : "Refresh"}
                  </button>
                </div>
              </div>

              {isLoadingKg && (
                <div className="p-12 text-center bg-[#131722] rounded-2xl border border-blue-500/40 text-slate-300 space-y-3 shadow-2xl animate-in fade-in duration-200">
                  <RefreshCw className="w-10 h-10 text-amber-400 mx-auto animate-spin" />
                  <h4 className="text-sm font-extrabold text-white">Constructing Knowledge Graph Network for {selectedPair}...</h4>
                  <p className="text-xs text-slate-400 max-w-md mx-auto">
                    Categorizing trade nodes, mapping market session edges & computing failure root causes...
                  </p>
                </div>
              )}

              {knowledgeGraphData && !isLoadingKg && (
                <div className="space-y-6">
                  {/* Quantitative Strategy Audit & Risk Expectancy Bar */}
                  {knowledgeGraphData.metrics && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                      <div className="bg-[#131722] p-4 rounded-xl border border-slate-800/80 space-y-1 shadow-lg">
                        <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Average RRR & Win Rate</div>
                        <div className="text-lg font-black text-amber-400 font-mono">
                          1:{knowledgeGraphData.metrics.reward_risk_ratio} R <span className="text-xs font-semibold text-slate-400">({knowledgeGraphData.metrics.win_rate_percent}% WR)</span>
                        </div>
                        <div className="text-[10px] text-slate-400">Avg Win: +${knowledgeGraphData.metrics.avg_win_usd} | Loss: -${knowledgeGraphData.metrics.avg_loss_usd}</div>
                      </div>

                      <div className="bg-[#131722] p-4 rounded-xl border border-slate-800/80 space-y-1 shadow-lg">
                        <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Mathematical Expectancy</div>
                        <div className={`text-lg font-black font-mono ${knowledgeGraphData.metrics.expectancy_usd >= 0 ? "text-emerald-400" : "text-rose-400"}`}>
                          ${knowledgeGraphData.metrics.expectancy_usd} <span className="text-xs font-semibold text-slate-400">/ trade</span>
                        </div>
                        <div className="text-[10px] text-slate-400">Net Return PnL: ${knowledgeGraphData.metrics.total_pnl}</div>
                      </div>

                      <div className="bg-[#131722] p-4 rounded-xl border border-slate-800/80 space-y-1 shadow-lg">
                        <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Max Drawdown & Streak</div>
                        <div className="text-lg font-black text-rose-400 font-mono">
                          {knowledgeGraphData.metrics.max_drawdown_percent}% <span className="text-xs font-semibold text-slate-400">({knowledgeGraphData.metrics.max_consec_losses} Max Losses)</span>
                        </div>
                        <div className="text-[10px] text-slate-400">Peak-to-Trough Risk Limit</div>
                      </div>

                      <div className="bg-[#131722] p-4 rounded-xl border border-slate-800/80 space-y-1 shadow-lg">
                        <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Directional Bias (BUY / SELL)</div>
                        <div className="text-sm font-black font-mono text-white flex items-center justify-between pt-1">
                          <span className="text-emerald-400">BUY: {knowledgeGraphData.long_stats?.win_rate || 0}% WR</span>
                          <span className="text-rose-400">SELL: {knowledgeGraphData.short_stats?.win_rate || 0}% WR</span>
                        </div>
                        <div className="text-[10px] text-slate-400 pt-0.5">BUY PnL: ${knowledgeGraphData.long_stats?.pnl || 0} | SELL PnL: ${knowledgeGraphData.short_stats?.pnl || 0}</div>
                      </div>
                    </div>
                  )}

                  {/* Top Interactive Graph Canvas */}
                  <div className="bg-[#131722] p-6 rounded-2xl border border-slate-800/80 shadow-2xl space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                          Visual Knowledge Network Diagram ({knowledgeGraphData.symbol})
                        </h4>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          Hover or click nodes to inspect connected win rates and failure root causes
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        {knowledgeGraphData.is_cached && (
                          <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-full border border-emerald-500/20 font-mono">
                            ⚡ SQLite DB Cached (0ms)
                          </span>
                        )}
                        <span className="text-xs font-bold text-blue-400 bg-blue-500/10 px-3 py-1 rounded-full border border-blue-500/20 font-mono">
                          {knowledgeGraphData.total_analyzed_trades} Trades Mapped
                        </span>
                      </div>
                    </div>

                    {/* SVG Interactive Network Graph Canvas */}
                    <div className="relative w-full overflow-hidden bg-slate-950/90 rounded-xl border border-slate-800/80 p-5 min-h-[500px] flex items-center justify-center">
                      <svg viewBox="0 0 1100 540" className="w-full h-auto max-h-[540px] select-none">
                        {/* Define SVG Glow Filters & Markers */}
                        <defs>
                          <filter id="glow-green" x="-20%" y="-20%" width="140%" height="140%">
                            <feGaussianBlur stdDeviation="4" result="blur" />
                            <feComposite in="SourceGraphic" in2="blur" operator="over" />
                          </filter>
                          <filter id="glow-blue" x="-20%" y="-20%" width="140%" height="140%">
                            <feGaussianBlur stdDeviation="4" result="blur" />
                            <feComposite in="SourceGraphic" in2="blur" operator="over" />
                          </filter>
                        </defs>

                        {/* Render 5-Stage Column Network Nodes & Edges */}
                        {(() => {
                          const nodes = knowledgeGraphData.nodes || [];
                          const colXMap: Record<number, number> = { 1: 110, 2: 340, 3: 580, 4: 810, 5: 990 };

                          const getCardDim = (col: number) => {
                            if (col === 1) return { w: 155, h: 46 };
                            if (col === 2) return { w: 185, h: 36 };
                            if (col === 3) return { w: 180, h: 38 };
                            if (col === 4) return { w: 150, h: 44 };
                            return { w: 140, h: 34 };
                          };
                          
                          // Group nodes into 5 columns
                          const colGroups: Record<number, any[]> = { 1: [], 2: [], 3: [], 4: [], 5: [] };
                          nodes.forEach((n: any) => {
                            let col = n.column || 2;
                            if (n.type === 'hub') col = 1;
                            else if (['bias', 'rsi', 'smc', 'sweep', 'dxy', 'filter'].includes(n.type)) col = 2;
                            else if (['session'].includes(n.type)) col = 3;
                            else if (['verdict', 'outcome'].includes(n.type)) col = 4;
                            else if (['failure_cause'].includes(n.type)) col = 5;
                            colGroups[col] = colGroups[col] || [];
                            colGroups[col].push(n);
                          });

                          // Compute X, Y for each node card
                          const coords: Record<string, { x: number; y: number; col: number }> = {};
                          [1, 2, 3, 4, 5].forEach((col) => {
                            const group = colGroups[col] || [];
                            const total = group.length;
                            const startY = total === 1 ? 270 : Math.max(75, 270 - (total - 1) * 34);
                            const gapY = total > 1 ? Math.min(72, 390 / (total - 1)) : 0;
                            group.forEach((n: any, i: number) => {
                              coords[n.id] = {
                                x: colXMap[col] || 550,
                                y: startY + i * gapY,
                                col
                              };
                            });
                          });

                          return (
                            <g>
                              {/* 5 Stage Header Overlay Badges */}
                              <g fontSize="10" fontWeight="extrabold" fill="#64748b" textAnchor="middle" letterSpacing="0.05em">
                                <text x="110" y="28">STAGE 1: ANCHOR</text>
                                <text x="340" y="28">STAGE 2: CONFLUENCES</text>
                                <text x="580" y="28">STAGE 3: SESSION EXECUTION</text>
                                <text x="810" y="28">STAGE 4: OUTCOME</text>
                                <text x="990" y="28">STAGE 5: DIAGNOSTICS</text>
                              </g>

                              {/* Draw Precision-Aligned Connecting Edges & Anchor Dots */}
                              {knowledgeGraphData.edges?.map((edge: any, idx: number) => {
                                const p1 = coords[edge.source] || { x: 550, y: 270, col: 1 };
                                const p2 = coords[edge.target] || { x: 550, y: 270, col: 2 };
                                const dim1 = getCardDim(p1.col);
                                const dim2 = getCardDim(p2.col);

                                const startX = p1.x + (dim1.w / 2) + 2;
                                const startY = p1.y;
                                const endX = p2.x - (dim2.w / 2) - 2;
                                const endY = p2.y;

                                const dx = endX - startX;
                                const controlX1 = startX + dx * 0.45;
                                const controlX2 = endX - dx * 0.45;
                                const pathD = `M ${startX} ${startY} C ${controlX1} ${startY}, ${controlX2} ${endY}, ${endX} ${endY}`;
                                const midX = (startX + endX) / 2;
                                const midY = (startY + endY) / 2;
                                const edgeColor = edge.color || "#475569";

                                return (
                                  <g key={idx}>
                                    {/* Curved Connecting Line */}
                                    <path
                                      d={pathD}
                                      fill="none"
                                      stroke={edgeColor}
                                      strokeWidth={Math.max(1.5, Math.min(edge.weight || 2, 4.5))}
                                      strokeDasharray={edgeColor === "#ef4444" || edgeColor === "#f43f5e" ? "4,4" : "none"}
                                      opacity={0.75}
                                    />
                                    {/* Exit & Entry Anchor Dots */}
                                    <circle cx={startX} cy={startY} r="3" fill={edgeColor} />
                                    <circle cx={endX} cy={endY} r="3" fill={edgeColor} />

                                    {/* Edge Label Badge */}
                                    {edge.label && (
                                      <g>
                                        <rect
                                          x={midX - 28}
                                          y={midY - 8}
                                          width="56"
                                          height="16"
                                          rx="4"
                                          fill="#090d16"
                                          stroke="#1e293b"
                                          strokeWidth="1"
                                        />
                                        <text
                                          x={midX}
                                          y={midY + 3.5}
                                          fill="#94a3b8"
                                          fontSize="8"
                                          fontWeight="bold"
                                          textAnchor="middle"
                                          fontFamily="monospace"
                                        >
                                          {edge.label}
                                        </text>
                                      </g>
                                    )}
                                  </g>
                                );
                              })}

                              {/* Render Precision Visual Glassmorphism Cards */}
                              {nodes.map((node: any, idx: number) => {
                                const pos = coords[node.id] || { x: 550, y: 270, col: 2 };
                                const isSelected = selectedKgNode?.id === node.id;
                                const col = pos.col;
                                const dim = getCardDim(col);
                                const halfW = dim.w / 2;
                                const halfH = dim.h / 2;

                                return (
                                  <g
                                    key={idx}
                                    className="cursor-pointer transition-all hover:scale-105"
                                    onClick={() => setSelectedKgNode(node)}
                                  >
                                    {/* Main Card Rect */}
                                    <rect
                                      x={pos.x - halfW}
                                      y={pos.y - halfH}
                                      width={dim.w}
                                      height={dim.h}
                                      rx="8"
                                      fill="#131722"
                                      stroke={isSelected ? "#ffffff" : node.color || "#334155"}
                                      strokeWidth={isSelected ? 2.5 : 1.2}
                                      className="shadow-xl"
                                    />
                                    {/* Left Accent Status Bar */}
                                    <rect
                                      x={pos.x - halfW}
                                      y={pos.y - halfH}
                                      width="4.5"
                                      height={dim.h}
                                      rx="2"
                                      fill={node.color || "#3b82f6"}
                                    />
                                    {/* Inner Title Label */}
                                    <text
                                      x={pos.x - halfW + 11}
                                      y={pos.y + 4}
                                      fill="#f8fafc"
                                      fontSize={col === 5 ? "8.5" : "9.5"}
                                      fontWeight="bold"
                                      fontFamily="sans-serif"
                                    >
                                      {node.label}
                                    </text>
                                  </g>
                                );
                              })}
                            </g>
                          );
                        })()}
                      </svg>
                    </div>

                    {/* Interactive Node Diagnostic Card */}
                    {selectedKgNode && (
                      <div className="p-4 rounded-xl bg-slate-900 border border-blue-500/40 flex items-center justify-between text-xs text-slate-200 animate-in fade-in duration-200">
                        <div className="flex items-center gap-3">
                          <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: selectedKgNode.color }} />
                          <div>
                            <span className="font-bold text-white block">{selectedKgNode.label}</span>
                            <span className="text-[11px] text-slate-400">
                              Node ID: <code className="text-amber-300">{selectedKgNode.id}</code> | Category: <code className="text-blue-300">{selectedKgNode.type}</code>
                              {selectedKgNode.win_rate !== undefined && ` | Win Rate: ${selectedKgNode.win_rate}%`}
                              {selectedKgNode.total !== undefined && ` | Trades: ${selectedKgNode.total}`}
                              {selectedKgNode.pnl !== undefined && ` | PnL: $${selectedKgNode.pnl}`}
                            </span>
                          </div>
                        </div>
                        <button
                          onClick={() => setSelectedKgNode(null)}
                          className="px-2.5 py-1 text-[11px] font-bold text-slate-400 hover:text-white bg-slate-800 rounded-lg cursor-pointer"
                        >
                          Dismiss
                        </button>
                      </div>
                    )}
                  </div>

                  {/* 24-Hour Session Win Rate Heatmap Grid */}
                  <div className="bg-[#131722] p-6 rounded-2xl border border-slate-800/80 shadow-2xl space-y-4">
                    <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
                      <Clock className="w-4 h-4 text-blue-400" /> 24-Hour Time-of-Day Win Rate Heatmap
                    </h4>
                    <div className="grid grid-cols-6 sm:grid-cols-12 gap-2">
                      {knowledgeGraphData.session_heatmap?.map((hm: any, idx: number) => {
                        const hasTrades = hm.total_trades > 0;
                        const isHigh = hm.win_rate >= 50;

                        return (
                          <div
                            key={idx}
                            className={`p-2 rounded-xl border text-center transition ${
                              !hasTrades
                                ? "bg-slate-900/40 border-slate-800/60 text-slate-600"
                                : isHigh
                                ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
                                : "bg-rose-500/10 border-rose-500/30 text-rose-400"
                            }`}
                          >
                            <div className="text-[10px] font-mono font-semibold">{hm.hour}</div>
                            <div className="text-xs font-extrabold font-mono mt-0.5">
                              {hasTrades ? `${hm.win_rate}%` : "-"}
                            </div>
                            <div className="text-[9px] text-slate-400 mt-0.5">
                              {hasTrades ? `${hm.wins}W/${hm.losses}L` : "0 trades"}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Day-of-Week Performance Matrix */}
                  {knowledgeGraphData.day_matrix && (
                    <div className="bg-[#131722] p-6 rounded-2xl border border-slate-800/80 shadow-2xl space-y-4">
                      <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-emerald-400" /> Day-of-Week Performance Matrix ({selectedPair})
                      </h4>
                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                        {knowledgeGraphData.day_matrix.map((dm: any) => (
                          <div key={dm.day} className="p-3.5 bg-slate-900/80 rounded-xl border border-slate-800 space-y-1 text-center">
                            <div className="text-xs font-bold text-white">{dm.day}</div>
                            <div className={`text-base font-black font-mono ${dm.win_rate >= 50 ? "text-emerald-400" : "text-rose-400"}`}>
                              {dm.win_rate}% WR
                            </div>
                            <div className="text-[10px] text-slate-400 font-mono">
                              {dm.wins}W / {dm.losses}L ({dm.total} trades)
                            </div>
                            <div className={`text-[10px] font-bold font-mono ${dm.pnl >= 0 ? "text-emerald-400" : "text-rose-400"}`}>
                              ${dm.pnl}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* AI Strategy Optimization Playbook */}
                  <div className="bg-[#131722] p-6 rounded-2xl border border-slate-800/80 shadow-2xl space-y-4">
                    <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
                      <Award className="w-4 h-4 text-amber-400" /> Knowledge Graph AI Strategy Optimization Playbook
                    </h4>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {knowledgeGraphData.optimization_rules?.map((rule: any, idx: number) => (
                        <div key={idx} className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 space-y-2">
                          <div className="flex items-center gap-2">
                            <span className="w-5 h-5 rounded-full bg-amber-500/20 text-amber-400 font-bold text-xs flex items-center justify-center border border-amber-500/30">
                              #{rule.rule_id}
                            </span>
                            <h5 className="text-xs font-bold text-white">{rule.title}</h5>
                          </div>
                          <p className="text-xs text-rose-400 font-semibold">{rule.impact}</p>
                          <p className="text-xs text-slate-300 bg-slate-800/60 p-2.5 rounded-lg border border-slate-700/50">
                            💡 <strong>Recommendation:</strong> {rule.recommendation}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Strategy Version Evolution & Side-by-Side Comparison Panel */}
                  <div className="bg-[#131722] p-6 rounded-2xl border border-slate-800/80 shadow-2xl space-y-4">
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                      <div>
                        <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
                          <TrendingUp className="w-4 h-4 text-emerald-400" /> Strategy Version Evolution & Progress Tracker ({selectedPair})
                        </h4>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          Save strategy snapshots over time to benchmark win rate & profit factor improvements
                        </p>
                      </div>

                      <div className="flex items-center gap-2 w-full sm:w-auto">
                        <input
                          type="text"
                          value={newVersionName}
                          onChange={(e) => setNewVersionName(e.target.value)}
                          placeholder="e.g. v1.1 + DXY Filter"
                          className="bg-slate-900 border border-slate-700 text-white text-xs rounded-xl px-3 py-2 font-semibold focus:outline-none focus:border-blue-500 w-full sm:w-48"
                        />
                        <button
                          onClick={handleSaveStrategyVersion}
                          className="px-4 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-emerald-600/25 transition cursor-pointer shrink-0 flex items-center gap-1.5"
                        >
                          <Plus className="w-3.5 h-3.5" /> Save Snapshot
                        </button>
                      </div>
                    </div>

                    {/* Version History Table */}
                    {strategyVersions.length === 0 ? (
                      <div className="p-6 text-center bg-slate-900/50 rounded-xl border border-slate-800 text-slate-400 text-xs font-semibold">
                        No saved strategy snapshots yet. Click <strong>"Save Snapshot"</strong> above to record your current strategy version baseline!
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-xs">
                          <thead>
                            <tr className="border-b border-slate-800 text-[11px] font-bold uppercase text-slate-400 tracking-wider">
                              <th className="py-3 px-4">Version Name</th>
                              <th className="py-3 px-4">Date Saved</th>
                              <th className="py-3 px-4">Period</th>
                              <th className="py-3 px-4 font-mono">Win Rate %</th>
                              <th className="py-3 px-4 font-mono">Profit Factor</th>
                              <th className="py-3 px-4 font-mono">Max Drawdown</th>
                              <th className="py-3 px-4 text-right">Net Return ($)</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-800/60 font-medium">
                            {strategyVersions.map((ver: any, idx: number) => {
                              const prev = idx > 0 ? strategyVersions[idx - 1] : null;
                              const wrDiff = prev ? (ver.win_rate - prev.win_rate).toFixed(1) : null;

                              return (
                                <tr key={ver.id} className="hover:bg-slate-900/50 transition">
                                  <td className="py-3 px-4 font-bold text-white flex items-center gap-2">
                                    <span className="w-5 h-5 rounded-full bg-blue-500/20 text-blue-400 text-[10px] flex items-center justify-center border border-blue-500/30">
                                      v{idx + 1}
                                    </span>
                                    {ver.version_name}
                                  </td>
                                  <td className="py-3 px-4 font-mono text-slate-400 text-[11px]">
                                    {ver.created_at ? new Date(ver.created_at).toLocaleDateString() : "Just now"}
                                  </td>
                                  <td className="py-3 px-4 font-mono text-slate-400">{ver.period}</td>
                                  <td className="py-3 px-4 font-mono font-bold text-emerald-400">
                                    {ver.win_rate}%
                                    {wrDiff && (
                                      <span className={`ml-2 text-[10px] ${Number(wrDiff) >= 0 ? "text-emerald-400" : "text-rose-400"}`}>
                                        ({Number(wrDiff) >= 0 ? "+" : ""}{wrDiff}%)
                                      </span>
                                    )}
                                  </td>
                                  <td className="py-3 px-4 font-mono font-bold text-amber-400">{ver.profit_factor}</td>
                                  <td className="py-3 px-4 font-mono text-rose-400">{ver.max_drawdown}%</td>
                                  <td className={`py-3 px-4 text-right font-mono font-bold ${ver.net_pnl >= 0 ? "text-emerald-400" : "text-rose-400"}`}>
                                    ${ver.net_pnl}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
          {activeNavTab === "settings" && (
            <div className="space-y-6 max-w-4xl">
              <div className="bg-[#131722] p-6 rounded-2xl border border-slate-800/80 space-y-6 shadow-2xl">
                <div>
                  <h3 className="text-lg font-extrabold text-white">Strategy Engine Configuration</h3>
                  <p className="text-xs text-slate-400">Technical indicator parameters, execution timeframe, and alert webhooks</p>
                </div>

                <div className="space-y-4">
                  <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 flex items-center justify-between">
                    <div>
                      <h4 className="text-xs font-bold text-white">Execution Timeframe</h4>
                      <p className="text-[11px] text-slate-400">Primary timeframe used for day trading signal triggers and chart diagrams</p>
                    </div>
                    <span className="font-mono font-bold text-xs text-blue-400 bg-blue-500/10 px-3 py-1 rounded-lg border border-blue-500/20">
                      15M (15-Minute)
                    </span>
                  </div>

                  <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 flex items-center justify-between">
                    <div>
                      <h4 className="text-xs font-bold text-white">Multi-Timeframe Hierarchy</h4>
                      <p className="text-[11px] text-slate-400">Timeframes evaluated for top-down confluence</p>
                    </div>
                    <span className="font-mono font-bold text-xs text-emerald-400 bg-emerald-500/10 px-3 py-1 rounded-lg border border-emerald-500/20">
                      1D → 4H → 1H → 15M
                    </span>
                  </div>

                  <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 flex items-center justify-between">
                    <div>
                      <h4 className="text-xs font-bold text-white">Scan Loop Frequency</h4>
                      <p className="text-[11px] text-slate-400">Interval between automated background market scans</p>
                    </div>
                    <span className="font-mono font-bold text-xs text-amber-400 bg-amber-500/10 px-3 py-1 rounded-lg border border-amber-500/20">
                      Every 15 Minutes
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

        </main>
      </div>

      {/* ================= FULLSCREEN CHART MODAL ================= */}
      {isChartModalOpen && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
          <div className="bg-[#131722] border border-slate-800 rounded-3xl overflow-hidden max-w-6xl w-full flex flex-col shadow-2xl">
            <div className="p-4 border-b border-slate-800 flex justify-between items-center bg-slate-900">
              <h3 className="font-extrabold text-sm text-white flex items-center gap-2">
                <LineChart className="w-4 h-4 text-blue-400" /> {modalTitle}
              </h3>
              <button
                onClick={() => setIsChartModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg bg-slate-800 hover:bg-slate-700 transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 bg-slate-950 flex justify-center items-center">
              <img src={modalImageUrl} alt="Full Diagram" className="max-h-[80vh] w-auto object-contain rounded-xl" />
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
