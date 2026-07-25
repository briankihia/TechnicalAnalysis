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
  Square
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

interface Signal {
  symbol: string;
  clean_symbol: string;
  direction: "BUY" | "SELL";
  price: number;
  stop_loss: number;
  take_profit: number;
  risk_reward: string;
  reason: string;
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
  const [selectedTimeframe, setSelectedTimeframe] = useState<string>("1h");
  const [diagramViewMode, setDiagramViewMode] = useState<"single" | "grid">("single");
  const [isChartModalOpen, setIsChartModalOpen] = useState<boolean>(false);
  const [modalImageUrl, setModalImageUrl] = useState<string>("");
  const [modalTitle, setModalTitle] = useState<string>("");
  const [lastUpdatedTime, setLastUpdatedTime] = useState<string>("");

  const fetchData = async () => {
    try {
      const [statusRes, watchRes, sigRes, diagRes] = await Promise.all([
        fetch("/api/status", { cache: "no-store" }),
        fetch("/api/watchlist", { cache: "no-store" }),
        fetch("/api/signals", { cache: "no-store" }),
        fetch("/api/chart-diagrams", { cache: "no-store" })
      ]);

      if (statusRes.ok) setStatus(await statusRes.json());
      if (watchRes.ok) {
        const wData: Watchitem[] = await watchRes.json();
        setWatchlist(wData);
      }
      if (sigRes.ok) {
        const sgData: Signal[] = await sigRes.json();
        setSignals(sgData);
        if (sgData.length > 0 && !selectedSignal) {
          setSelectedSignal(sgData[0]);
        }
      }
      if (diagRes.ok) {
        const dData = await diagRes.json();
        setPairDiagrams(dData);
      }
      setLastUpdatedTime(new Date().toLocaleTimeString());
    } catch (err) {
      console.error("Failed to fetch dashboard data:", err);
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
      if (res.ok) await fetchData();
    } catch (err) {
      console.error("Scan failed:", err);
    } finally {
      setIsScanning(false);
    }
  };

  const openModal = (url: string, title: string) => {
    setModalImageUrl(url);
    setModalTitle(title);
    setIsChartModalOpen(true);
  };

  const filteredSignals = signals.filter((s) => {
    if (activeSignalFilter === "BUY") return s.direction === "BUY";
    if (activeSignalFilter === "SELL") return s.direction === "SELL";
    return true;
  });

  return (
    <div className="min-h-screen bg-[#0b0e14] text-slate-100 flex flex-col lg:flex-row font-sans selection:bg-blue-500 selection:text-white">
      {/* 1. Sleek Left Sidebar Navigation */}
      <aside className="w-full lg:w-72 bg-[#131722] border-r border-slate-800/80 flex flex-col justify-between shrink-0 z-30">
        <div>
          {/* Brand Logo Header */}
          <div className="p-6 border-b border-slate-800/80 flex items-center gap-3">
            <div className="p-2.5 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl text-white shadow-lg shadow-blue-500/25">
              <Zap className="w-6 h-6 fill-current" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-white flex items-center gap-2">
                QUANT-FX
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-400 border border-blue-500/30 font-semibold">
                  PRO
                </span>
              </h1>
              <p className="text-[11px] text-slate-400 font-medium">Forex Technical Intelligence</p>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="p-4 space-y-1.5">
            <div className="px-3 py-2 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
              Main Dashboard
            </div>

            <button
              onClick={() => setActiveNavTab("overview")}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                activeNavTab === "overview"
                  ? "bg-blue-600 text-white shadow-lg shadow-blue-600/20"
                  : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/60"
              }`}
            >
              <div className="flex items-center gap-3">
                <LayoutDashboard className="w-4 h-4" />
                <span>Overview & Analytics</span>
              </div>
              <ChevronRight className={`w-3.5 h-3.5 transition-transform ${activeNavTab === "overview" ? "rotate-90" : "opacity-40"}`} />
            </button>

            <button
              onClick={() => setActiveNavTab("signals")}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                activeNavTab === "signals"
                  ? "bg-blue-600 text-white shadow-lg shadow-blue-600/20"
                  : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/60"
              }`}
            >
              <div className="flex items-center gap-3">
                <Target className="w-4 h-4" />
                <span>Signal Opportunities</span>
              </div>
              {signals.length > 0 && (
                <span className="px-2 py-0.5 text-[10px] rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 font-bold">
                  {signals.length}
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveNavTab("charts")}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                activeNavTab === "charts"
                  ? "bg-blue-600 text-white shadow-lg shadow-blue-600/20"
                  : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/60"
              }`}
            >
              <div className="flex items-center gap-3">
                <LineChart className="w-4 h-4" />
                <span>Pattern Diagrams</span>
              </div>
              <span className="px-2 py-0.5 text-[10px] rounded-full bg-blue-500/20 text-blue-400 border border-blue-500/30 font-bold">
                All Pairs
              </span>
            </button>

            <button
              onClick={() => setActiveNavTab("watchlist")}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                activeNavTab === "watchlist"
                  ? "bg-blue-600 text-white shadow-lg shadow-blue-600/20"
                  : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/60"
              }`}
            >
              <div className="flex items-center gap-3">
                <Globe className="w-4 h-4" />
                <span>Watchlist & 4H Bias</span>
              </div>
              <span className="text-[10px] text-slate-500 font-mono">{watchlist.length} Pairs</span>
            </button>

            <div className="pt-4 px-3 py-2 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
              System Control
            </div>

            <button
              onClick={() => setActiveNavTab("settings")}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                activeNavTab === "settings"
                  ? "bg-blue-600 text-white shadow-lg shadow-blue-600/20"
                  : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/60"
              }`}
            >
              <div className="flex items-center gap-3">
                <Sliders className="w-4 h-4" />
                <span>Strategy Config</span>
              </div>
            </button>
          </nav>
        </div>

        {/* Sidebar Footer Status Card */}
        <div className="p-4 border-t border-slate-800/80 bg-slate-900/40">
          <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className={`w-2.5 h-2.5 rounded-full ${isScanning || status?.is_scanning ? "bg-amber-400 animate-ping" : "bg-emerald-400"}`} />
              <div>
                <p className="text-xs font-bold text-slate-200">Engine API</p>
                <p className="text-[10px] text-slate-400 font-mono">{lastUpdatedTime || "Connecting..."}</p>
              </div>
            </div>
            <Zap className="w-4 h-4 text-blue-400 opacity-80" />
          </div>
        </div>
      </aside>

      {/* 2. Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header */}
        <header className="border-b border-slate-800/80 bg-[#131722]/80 backdrop-blur sticky top-0 z-20 px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-white tracking-tight capitalize">
              {activeNavTab === "overview" && "Dashboard Overview & Live Market Analytics"}
              {activeNavTab === "signals" && "Live Signal Opportunities & Trade Setups"}
              {activeNavTab === "charts" && "Forex Pair Pattern Shape Diagrams"}
              {activeNavTab === "watchlist" && "Forex Watchlist Quotes & 4H Trend Bias"}
              {activeNavTab === "settings" && "Technical Strategy & Engine Settings"}
            </h2>
            <p className="text-xs text-slate-400">Real-Time Technical Scanner & Visual Diagram Engine</p>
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
              <span>{isScanning ? "Scanning Market..." : "Scan Market Now"}</span>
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
                    <p className="text-xs text-slate-400 font-medium">Total Active Signals</p>
                    <h3 className="text-3xl font-extrabold text-white mt-1">{signals.length}</h3>
                  </div>
                  <div className="p-3 bg-blue-500/10 rounded-xl text-blue-400 border border-blue-500/20">
                    <Activity className="w-6 h-6" />
                  </div>
                </div>

                <div className="p-5 rounded-2xl bg-[#131722] border border-slate-800/80 flex items-center justify-between shadow-lg">
                  <div>
                    <p className="text-xs text-slate-400 font-medium">Buy / Sell Breakdown</p>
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
                    <p className="text-xs text-slate-400 font-medium">Watchlist Diagrams</p>
                    <h3 className="text-3xl font-extrabold text-white mt-1">{Object.keys(pairDiagrams).length || watchlist.length} Pairs</h3>
                  </div>
                  <div className="p-3 bg-amber-500/10 rounded-xl text-amber-400 border border-amber-500/20">
                    <LineChart className="w-6 h-6" />
                  </div>
                </div>

                <div className="p-5 rounded-2xl bg-[#131722] border border-slate-800/80 flex items-center justify-between shadow-lg">
                  <div>
                    <p className="text-xs text-slate-400 font-medium">System Status</p>
                    <h3 className="text-sm font-bold text-emerald-400 mt-2 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" /> Live Engine Online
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
                        <Globe className="w-4 h-4 text-blue-400" /> Watchlist Overview & 4H Macro Bias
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
                            <span>RSI: <strong className="text-slate-200">{item.rsi}</strong></span>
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
                        <Target className="w-4 h-4 text-emerald-400" /> Recent Opportunity Signals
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
                              setActiveNavTab("charts"); 
                            }}
                            className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800 hover:border-blue-500/60 transition cursor-pointer"
                          >
                            <div className="flex items-center justify-between">
                              <span className={`px-2 py-0.5 rounded font-bold text-xs ${sig.direction === 'BUY' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'}`}>
                                {sig.direction === 'BUY' ? '🟢 BUY' : '🔴 SELL'} {sig.clean_symbol}
                              </span>
                              {sig.pattern && (
                                <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 font-semibold border border-amber-500/20">
                                  {sig.pattern}
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-slate-300 mt-2 font-medium line-clamp-1">{sig.reason}</p>
                            <div className="mt-2 text-[11px] text-slate-400 flex justify-between font-mono">
                              <span>Entry: <strong>{sig.price.toFixed(5)}</strong></span>
                              <span>R:R: <strong className="text-white">{sig.risk_reward}</strong></span>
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

          {/* ================= TAB 2: SIGNALS ================= */}
          {activeNavTab === "signals" && (
            <div className="space-y-6">
              <div className="flex items-center justify-between bg-[#131722] p-4 rounded-2xl border border-slate-800/80">
                <div className="flex items-center gap-2">
                  <Target className="w-5 h-5 text-emerald-400" />
                  <h3 className="font-bold text-white text-base">Active Opportunity Signals ({filteredSignals.length})</h3>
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
                  <h4 className="text-base font-bold text-slate-200">No active signals found for this filter.</h4>
                  <p className="text-xs text-slate-500 mt-1">Click "Scan Market Now" to analyze live market candles.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredSignals.map((sig, idx) => {
                    const isBuy = sig.direction === "BUY";

                    return (
                      <div
                        key={idx}
                        className="p-5 rounded-2xl bg-[#131722] border border-slate-800/80 hover:border-blue-500/60 transition-all flex flex-col justify-between shadow-xl"
                      >
                        <div>
                          <div className="flex items-center justify-between">
                            <span className={`px-3 py-1 rounded-xl font-bold text-xs ${isBuy ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30" : "bg-rose-500/20 text-rose-400 border border-rose-500/30"}`}>
                              {isBuy ? "🟢 BUY" : "🔴 SELL"} {sig.clean_symbol}
                            </span>
                            {sig.pattern && (
                              <span className="text-xs px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-400 border border-amber-500/30 font-semibold">
                                {sig.pattern}
                              </span>
                            )}
                          </div>

                          <p className="text-xs text-slate-300 mt-3 font-medium">{sig.reason}</p>

                          <div className="grid grid-cols-3 gap-2 mt-4 pt-3 border-t border-slate-800/80 text-xs">
                            <div>
                              <span className="text-slate-500 block text-[10px]">ENTRY</span>
                              <span className="font-mono font-bold text-slate-100">{sig.price.toFixed(5)}</span>
                            </div>
                            <div>
                              <span className="text-slate-500 block text-[10px]">STOP LOSS</span>
                              <span className="font-mono font-bold text-rose-400">{sig.stop_loss.toFixed(5)}</span>
                            </div>
                            <div>
                              <span className="text-slate-500 block text-[10px]">TAKE PROFIT</span>
                              <span className="font-mono font-bold text-emerald-400">{sig.take_profit.toFixed(5)}</span>
                            </div>
                          </div>
                        </div>

                        <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between">
                          <span className="text-xs text-slate-400">Risk/Reward: <strong className="text-white font-mono">{sig.risk_reward}</strong></span>
                          <button
                            onClick={() => { 
                              setSelectedPair(sig.clean_symbol); 
                              setSelectedSignal(sig); 
                              setActiveNavTab("charts"); 
                            }}
                            className="flex items-center gap-1.5 text-xs text-blue-400 font-bold hover:underline cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" /> View Diagram
                          </button>
                        </div>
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

                {/* Pair Selector Buttons */}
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

                {/* View Mode Toggle */}
                <div className="flex bg-slate-900 p-1 rounded-xl border border-slate-800">
                  <button
                    onClick={() => setDiagramViewMode("single")}
                    className={`p-1.5 rounded-lg text-xs transition cursor-pointer ${diagramViewMode === "single" ? "bg-blue-600 text-white" : "text-slate-400 hover:text-white"}`}
                    title="Single Pair Focus"
                  >
                    <Square className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setDiagramViewMode("grid")}
                    className={`p-1.5 rounded-lg text-xs transition cursor-pointer ${diagramViewMode === "grid" ? "bg-blue-600 text-white" : "text-slate-400 hover:text-white"}`}
                    title="View All Diagrams Grid"
                  >
                    <Grid className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* SINGLE DIAGRAM FOCUS VIEW */}
              {diagramViewMode === "single" && (
                <div className="bg-[#131722] p-5 rounded-2xl border border-slate-800/80 shadow-xl space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                    <div>
                      <h3 className="font-bold text-white text-base">
                        {selectedPair} Pattern Shape Diagram & Risk Projection
                      </h3>
                      <p className="text-xs text-slate-400">
                        {watchlist.find(w => w.clean_symbol === selectedPair)?.htf_bias} 4H Trend Bias • RSI: {watchlist.find(w => w.clean_symbol === selectedPair)?.rsi}
                      </p>
                    </div>

                    <button
                      onClick={() => {
                        const diagramUrl = pairDiagrams[selectedPair] || watchlist.find(w => w.clean_symbol === selectedPair)?.diagram_url;
                        if (diagramUrl) openModal(diagramUrl, `${selectedPair} Pattern Shape Diagram`);
                      }}
                      className="flex items-center gap-2 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-xl transition cursor-pointer"
                    >
                      <Maximize2 className="w-3.5 h-3.5" /> Fullscreen Diagram
                    </button>
                  </div>

                  {pairDiagrams[selectedPair] || watchlist.find(w => w.clean_symbol === selectedPair)?.diagram_url ? (
                    <div 
                      className="rounded-2xl overflow-hidden border border-slate-800 bg-[#0b0e14] shadow-2xl relative group cursor-pointer"
                      onClick={() => {
                        const diagramUrl = pairDiagrams[selectedPair] || watchlist.find(w => w.clean_symbol === selectedPair)?.diagram_url;
                        if (diagramUrl) openModal(diagramUrl, `${selectedPair} Pattern Shape Diagram`);
                      }}
                    >
                      <img
                        src={pairDiagrams[selectedPair] || watchlist.find(w => w.clean_symbol === selectedPair)?.diagram_url}
                        alt={`${selectedPair} Pattern Diagram`}
                        className="w-full h-auto object-contain max-h-[640px] mx-auto"
                      />
                      <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition bg-slate-900/90 text-white text-xs px-3 py-1.5 rounded-xl border border-slate-700 flex items-center gap-2">
                        <Maximize2 className="w-3.5 h-3.5" /> Click to Expand
                      </div>
                    </div>
                  ) : (
                    <div className="p-20 text-center text-slate-500 bg-slate-900/50 rounded-xl">
                      Generating pattern diagram for {selectedPair}...
                    </div>
                  )}
                </div>
              )}

              {/* ALL PAIRS GRID VIEW */}
              {diagramViewMode === "grid" && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {watchlist.map((item) => {
                    const diagramUrl = pairDiagrams[item.clean_symbol] || item.diagram_url;
                    return (
                      <div key={item.symbol} className="bg-[#131722] p-4 rounded-2xl border border-slate-800/80 shadow-xl space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-white text-sm">{item.clean_symbol}</span>
                          <span className={`text-xs px-2 py-0.5 rounded font-bold ${
                            item.htf_bias === 'BULLISH' ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' :
                            item.htf_bias === 'BEARISH' ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30' : 'bg-slate-700/50 text-slate-300'
                          }`}>
                            {item.htf_bias}
                          </span>
                        </div>

                        {diagramUrl ? (
                          <div 
                            className="rounded-xl overflow-hidden border border-slate-800 bg-[#0b0e14] cursor-pointer"
                            onClick={() => openModal(diagramUrl, `${item.clean_symbol} Pattern Diagram`)}
                          >
                            <img
                              src={diagramUrl}
                              alt={`${item.clean_symbol} Diagram`}
                              className="w-full h-auto object-contain max-h-[380px] mx-auto hover:scale-105 transition"
                            />
                          </div>
                        ) : (
                          <div className="p-12 text-center text-slate-500 bg-slate-900/50 rounded-xl text-xs">
                            Diagram loading for {item.clean_symbol}...
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ================= TAB 4: WATCHLIST ================= */}
          {activeNavTab === "watchlist" && (
            <div className="space-y-6">
              <div className="flex items-center justify-between bg-[#131722] p-4 rounded-2xl border border-slate-800/80">
                <div className="flex items-center gap-2">
                  <Globe className="w-5 h-5 text-blue-400" />
                  <h3 className="font-bold text-white text-base">Watchlist Quotes & Higher Timeframe Bias</h3>
                </div>
                <span className="text-xs text-slate-400 font-mono">Synced from Python Market Fetcher</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {watchlist.map((item) => (
                  <div key={item.symbol} className="p-5 rounded-2xl bg-[#131722] border border-slate-800/80 hover:border-blue-500/50 transition">
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-lg text-white">{item.clean_symbol}</span>
                      <span className={`text-xs px-2.5 py-1 rounded-lg font-bold ${
                        item.htf_bias === 'BULLISH' ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' :
                        item.htf_bias === 'BEARISH' ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30' : 'bg-slate-700/50 text-slate-300'
                      }`}>
                        {item.htf_bias}
                      </span>
                    </div>

                    <div className="mt-4 flex items-baseline justify-between">
                      <span className="text-2xl font-extrabold font-mono text-slate-100">{item.price.toFixed(5)}</span>
                      <span className={`text-sm font-bold flex items-center ${item.change_pct >= 0 ? "text-emerald-400" : "text-rose-400"}`}>
                        {item.change_pct >= 0 ? <ArrowUpRight className="w-4 h-4" /> : <ArrowDownRight className="w-4 h-4" />}
                        {item.change_pct}%
                      </span>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-800/80 text-xs text-slate-400 flex justify-between">
                      <span>RSI Gauge: <strong className="text-white">{item.rsi}</strong></span>
                      <button
                        onClick={() => { setSelectedPair(item.clean_symbol); setActiveNavTab("charts"); }}
                        className="text-blue-400 font-semibold hover:underline flex items-center gap-1"
                      >
                        <Eye className="w-3.5 h-3.5" /> View Diagram
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ================= TAB 5: SETTINGS ================= */}
          {activeNavTab === "settings" && (
            <div className="space-y-6">
              <div className="bg-[#131722] p-6 rounded-2xl border border-slate-800/80 shadow-xl max-w-3xl space-y-6">
                <div className="flex items-center gap-3 border-b border-slate-800 pb-4">
                  <Sliders className="w-6 h-6 text-blue-400" />
                  <div>
                    <h3 className="font-bold text-white text-base">Strategy & Engine Configuration</h3>
                    <p className="text-xs text-slate-400 font-medium">Engine parameters configured in config.py</p>
                  </div>
                </div>

                <div className="space-y-4 text-xs">
                  <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 flex justify-between items-center">
                    <div>
                      <span className="font-bold text-white block">Active Watchlist Pairs</span>
                      <span className="text-slate-400">Forex symbols scanned on every interval</span>
                    </div>
                    <span className="font-mono text-blue-400 font-semibold">EURUSD, GBPUSD, USDJPY, AUDUSD, USDCAD, Gold</span>
                  </div>

                  <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 flex justify-between items-center">
                    <div>
                      <span className="font-bold text-white block">Execution Timeframe</span>
                      <span className="text-slate-400">Primary timeframe for pattern detection</span>
                    </div>
                    <span className="font-mono text-emerald-400 font-semibold">{selectedTimeframe.toUpperCase()}</span>
                  </div>

                  <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 flex justify-between items-center">
                    <div>
                      <span className="font-bold text-white block">Scan Frequency</span>
                      <span className="text-slate-400">Background interval between market scans</span>
                    </div>
                    <span className="font-mono text-amber-400 font-semibold">Every 15 Minutes</span>
                  </div>

                  <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 flex justify-between items-center">
                    <div>
                      <span className="font-bold text-white block">Push Notification Channels</span>
                      <span className="text-slate-400">Free alert delivery services</span>
                    </div>
                    <span className="font-mono text-slate-200 font-semibold">Telegram Bot & Discord Webhook</span>
                  </div>
                </div>
              </div>
            </div>
          )}

        </main>
      </div>

      {/* Enlarged Chart Diagram Modal */}
      {isChartModalOpen && modalImageUrl && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="relative bg-[#131722] border border-slate-800 rounded-2xl max-w-6xl w-full p-5 max-h-[92vh] overflow-y-auto shadow-2xl">
            <div className="flex justify-between items-center pb-3 border-b border-slate-800 mb-4">
              <h3 className="font-bold text-white text-base">
                {modalTitle || "Forex Pattern Diagram"}
              </h3>
              <button
                onClick={() => setIsChartModalOpen(false)}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <img
              src={modalImageUrl}
              alt="Enlarged Pattern Diagram"
              className="w-full h-auto max-h-[75vh] object-contain rounded-xl shadow-lg mx-auto"
            />
          </div>
        </div>
      )}
    </div>
  );
}
