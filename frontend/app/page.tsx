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
  Award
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
  risk_reward: string;
  confluence_score?: string;
  verdict?: string;
  reason: string;
  timeframe_reasons?: Record<string, string>;
  early_exit_scenarios?: Scenario[];
  pattern?: string;
  timeframe: string;
  chart_url?: string;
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
  const [activeNavTab, setActiveNavTab] = useState<"overview" | "signals" | "charts" | "watchlist" | "settings">("overview");
  const [status, setStatus] = useState<SystemStatus | null>(null);
  const [watchlist, setWatchlist] = useState<Watchitem[]>([]);
  const [signals, setSignals] = useState<Signal[]>([]);
  const [pairDiagrams, setPairDiagrams] = useState<Record<string, string>>({});
  const [selectedPair, setSelectedPair] = useState<string>("EURUSD");
  const [selectedSignal, setSelectedSignal] = useState<Signal | null>(null);
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [activeSignalFilter, setActiveSignalFilter] = useState<"ALL" | "BUY" | "SELL">("ALL");
  const [selectedTimeframe, setSelectedTimeframe] = useState<string>("15m");
  const [diagramViewMode, setDiagramViewMode] = useState<"single" | "grid">("single");
  const [isChartModalOpen, setIsChartModalOpen] = useState<boolean>(false);
  const [modalImageUrl, setModalImageUrl] = useState<string>("");
  const [modalTitle, setModalTitle] = useState<string>("");
  const [lastUpdatedTime, setLastUpdatedTime] = useState<string>("");

  const fetchData = async () => {
    try {
      const results = await Promise.allSettled([
        fetch("/api/status", { cache: "no-store" }),
        fetch("/api/watchlist", { cache: "no-store" }),
        fetch("/api/signals", { cache: "no-store" }),
        fetch("/api/chart-diagrams", { cache: "no-store" })
      ]);

      const [statusRes, watchRes, sigRes, diagRes] = results;

      if (statusRes.status === "fulfilled" && statusRes.value.ok) {
        setStatus(await statusRes.value.json());
      }
      if (watchRes.status === "fulfilled" && watchRes.value.ok) {
        const wData: Watchitem[] = await watchRes.value.json();
        setWatchlist(wData);
      }
      if (sigRes.status === "fulfilled" && sigRes.value.ok) {
        const sgData: Signal[] = await sigRes.value.json();
        setSignals(sgData);
        if (sgData.length > 0 && !selectedSignal) {
          setSelectedSignal(sgData[0]);
        }
      }
      if (diagRes.status === "fulfilled" && diagRes.value.ok) {
        const dData = await diagRes.value.json();
        setPairDiagrams(dData);
      }
      setLastUpdatedTime(new Date().toLocaleTimeString());
    } catch (err) {
      console.warn("Transient fetch warning:", err);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 8000);
    return () => clearInterval(interval);
  }, []);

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

  const filteredSignals = signals.filter(sig => {
    if (activeSignalFilter === "ALL") return true;
    return sig.direction === activeSignalFilter;
  });

  const openModal = (url: string, title: string) => {
    setModalImageUrl(url);
    setModalTitle(title);
    setIsChartModalOpen(true);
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
              <span>Pattern Diagrams</span>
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
              {activeNavTab === "charts" && "15M Forex Pair Pattern Shape Diagrams"}
              {activeNavTab === "watchlist" && "Forex Watchlist Quotes & 4H Trend Bias"}
              {activeNavTab === "settings" && "Technical Strategy & Engine Settings"}
            </h2>
            <p className="text-xs text-slate-400">Day Trading Analysis Engine (15M Trigger + 1H/4H/1D Confluence)</p>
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
                <div className="p-5 rounded-2xl bg-[#131722] border border-slate-800/80 flex items-center justify-between shadow-lg">
                  <div>
                    <p className="text-xs text-slate-400 font-medium">Total Day Trade Setups</p>
                    <h3 className="text-3xl font-extrabold text-white mt-1">{signals.length}</h3>
                  </div>
                  <div className="p-3 bg-blue-500/10 rounded-xl text-blue-400 border border-blue-500/20">
                    <Activity className="w-6 h-6" />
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
                    <p className="text-xs text-slate-400 font-medium">Monitored Pairs (15M TF)</p>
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
                              <Eye className="w-3 h-3" /> Diagram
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
              <div className="flex items-center justify-between bg-[#131722] p-4 rounded-2xl border border-slate-800/80">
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

                          <div className="flex items-center gap-4 border-t md:border-t-0 pt-3 md:pt-0 border-slate-800">
                            <div className="text-right">
                              <span className="text-[10px] text-slate-500 block uppercase font-medium">Risk/Reward</span>
                              <span className="text-sm font-bold font-mono text-emerald-400">{sig.risk_reward}</span>
                            </div>
                            <button
                              onClick={() => { 
                                setSelectedPair(sig.clean_symbol); 
                                setSelectedSignal(sig); 
                                setActiveNavTab("charts"); 
                              }}
                              className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-blue-600/25 transition cursor-pointer flex items-center gap-1.5"
                            >
                              <Eye className="w-3.5 h-3.5" /> View Diagram
                            </button>
                          </div>
                        </div>

                        {/* Trade Parameters Grid */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-900/50 p-4 rounded-xl border border-slate-800/80 text-xs">
                          <div>
                            <span className="text-slate-400 block text-[10px] font-semibold">ENTRY PRICE</span>
                            <span className="font-mono font-bold text-white text-sm">{sig.price.toFixed(5)}</span>
                          </div>
                          <div>
                            <span className="text-slate-400 block text-[10px] font-semibold">STOP LOSS (SL)</span>
                            <span className="font-mono font-bold text-rose-400 text-sm">{sig.stop_loss.toFixed(5)}</span>
                          </div>
                          <div>
                            <span className="text-slate-400 block text-[10px] font-semibold">TAKE PROFIT (TP)</span>
                            <span className="font-mono font-bold text-emerald-400 text-sm">{sig.take_profit.toFixed(5)}</span>
                          </div>
                          <div>
                            <span className="text-slate-400 block text-[10px] font-semibold">PATTERN TRIGGER</span>
                            <span className="font-bold text-amber-400 text-xs">{sig.pattern || "Candlestick Breakout"}</span>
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

          {/* ================= TAB 3: CHARTS (PATTERN DIAGRAMS FOR ALL PAIRS) ================= */}
          {activeNavTab === "charts" && (
            <div className="space-y-6">
              {/* Pair Selector Bar */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-[#131722] p-4 rounded-2xl border border-slate-800/80">
                <div className="flex items-center gap-3">
                  <LineChart className="w-5 h-5 text-blue-400" />
                  <span className="font-bold text-white text-sm">Select Forex Pair Diagram:</span>
                </div>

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

                <div className="flex bg-slate-900 p-1 rounded-xl border border-slate-800">
                  <button
                    onClick={() => setDiagramViewMode("single")}
                    className={`p-1.5 rounded-lg transition cursor-pointer ${diagramViewMode === "single" ? "bg-blue-600 text-white" : "text-slate-400 hover:text-white"}`}
                    title="Single View"
                  >
                    <Square className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setDiagramViewMode("grid")}
                    className={`p-1.5 rounded-lg transition cursor-pointer ${diagramViewMode === "grid" ? "bg-blue-600 text-white" : "text-slate-400 hover:text-white"}`}
                    title="Grid View"
                  >
                    <Grid className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* View Mode: Single Pair Focus */}
              {diagramViewMode === "single" && (
                <div className="bg-[#131722] p-6 rounded-2xl border border-slate-800/80 space-y-4 shadow-2xl">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-800/80 pb-4">
                    <div>
                      <h3 className="text-xl font-extrabold text-white flex items-center gap-3">
                        <span>{selectedPair} Pattern Diagram</span>
                        <span className="text-xs bg-blue-500/10 text-blue-400 px-2.5 py-1 rounded-lg border border-blue-500/20 font-mono font-semibold">
                          15M Execution Chart
                        </span>
                      </h3>
                      <p className="text-xs text-slate-400 mt-1">TradingView Style Chart Overlay with Neckline and SL/TP Risk Zones</p>
                    </div>

                    {pairDiagrams[selectedPair] && (
                      <button
                        onClick={() => openModal(pairDiagrams[selectedPair], `${selectedPair} Pattern Chart`)}
                        className="flex items-center gap-2 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl border border-slate-700 transition cursor-pointer"
                      >
                        <Maximize2 className="w-3.5 h-3.5" /> Fullscreen View
                      </button>
                    )}
                  </div>

                  {/* Chart Render Container */}
                  <div className="relative w-full aspect-[16/9] min-h-[400px] bg-slate-950 rounded-xl overflow-hidden border border-slate-800/80 flex items-center justify-center">
                    {pairDiagrams[selectedPair] ? (
                      <img
                        src={pairDiagrams[selectedPair]}
                        alt={`${selectedPair} Pattern Chart`}
                        className="w-full h-full object-contain"
                        onError={(e) => {
                          const target = e.currentTarget;
                          if (!target.src.includes("http://localhost:8000")) {
                            target.src = `http://localhost:8000${pairDiagrams[selectedPair]}`;
                          }
                        }}
                      />
                    ) : (
                      <div className="text-center p-8">
                        <Activity className="w-10 h-10 text-slate-600 mx-auto mb-3 animate-pulse" />
                        <p className="text-sm font-bold text-slate-300">Generating 15M chart diagram for {selectedPair}...</p>
                        <p className="text-xs text-slate-500 mt-1">Click "Scan 4-TFs Now" to update chart diagrams.</p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* View Mode: All Pairs Grid */}
              {diagramViewMode === "grid" && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {watchlist.map((item) => {
                    const symbolKey = item.clean_symbol;
                    const diagramUrl = pairDiagrams[symbolKey];

                    return (
                      <div
                        key={item.symbol}
                        className="bg-[#131722] p-4 rounded-2xl border border-slate-800/80 space-y-3 hover:border-blue-500/60 transition shadow-xl"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-extrabold text-sm text-white">{symbolKey}</span>
                          <span className={`text-[10px] px-2 py-0.5 rounded font-bold ${
                            item.htf_bias === 'BULLISH' ? 'bg-emerald-500/20 text-emerald-400' :
                            item.htf_bias === 'BEARISH' ? 'bg-rose-500/20 text-rose-400' : 'bg-slate-800 text-slate-300'
                          }`}>
                            {item.htf_bias}
                          </span>
                        </div>

                        <div 
                          onClick={() => diagramUrl && openModal(diagramUrl, `${symbolKey} Pattern Diagram`)}
                          className="relative aspect-[16/10] bg-slate-950 rounded-xl overflow-hidden border border-slate-800 cursor-pointer group flex items-center justify-center"
                        >
                          {diagramUrl ? (
                            <>
                              <img 
                                src={diagramUrl} 
                                alt={symbolKey} 
                                className="w-full h-full object-cover group-hover:scale-105 transition duration-300" 
                                onError={(e) => {
                                  const target = e.currentTarget;
                                  if (!target.src.includes("http://localhost:8000")) {
                                    target.src = `http://localhost:8000${diagramUrl}`;
                                  }
                                }}
                              />
                              <div className="absolute inset-0 bg-slate-950/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center text-xs font-bold text-white gap-2">
                                <Maximize2 className="w-4 h-4" /> Expand Chart
                              </div>
                            </>
                          ) : (
                            <span className="text-xs text-slate-500 font-medium">Generating Diagram...</span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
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
                        <th className="py-3 px-4 text-right">Diagram Chart</th>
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
                              onClick={() => { setSelectedPair(item.clean_symbol); setActiveNavTab("charts"); }}
                              className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-blue-400 font-bold rounded-lg border border-slate-700 text-xs transition cursor-pointer inline-flex items-center gap-1.5"
                            >
                              <Eye className="w-3.5 h-3.5" /> View Diagram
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

          {/* ================= TAB 5: STRATEGY SETTINGS ================= */}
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
          <div className="bg-[#131722] border border-slate-800 rounded-3xl overflow-hidden max-w-5xl w-full flex flex-col shadow-2xl">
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
              <img src={modalImageUrl} alt="Full Diagram" className="max-h-[75vh] w-auto object-contain rounded-xl" />
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
