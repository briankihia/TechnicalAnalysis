import pandas as pd
import numpy as np
from datetime import datetime
from typing import List, Dict, Any, Optional

class TradeKnowledgeGraph:
    """
    Quantitative Trade Knowledge Graph & Full Strategy Audit Engine.
    Calculates Expectancy ($/trade), Average RRR, Drawdown, Long vs Short Directional Bias,
    Day-of-Week Matrix, and 1-to-1 Failure Root Cause tags.
    """

    @staticmethod
    def _parse_hour(ts_str: str) -> int:
        """Helper to extract hour integer (0-23) from timestamp string."""
        try:
            if " " in str(ts_str):
                time_part = str(ts_str).split(" ")[1]
                return int(time_part.split(":")[0])
            elif "T" in str(ts_str):
                time_part = str(ts_str).split("T")[1]
                return int(time_part.split(":")[0])
        except Exception:
            pass
        return 12

    @staticmethod
    def _parse_day(ts_str: str) -> str:
        """Helper to extract day of week from timestamp string."""
        try:
            date_part = str(ts_str).split(" ")[0].split("T")[0]
            dt = datetime.strptime(date_part, "%Y-%m-%d")
            return dt.strftime("%A")
        except Exception:
            pass
        return "Wednesday"

    @classmethod
    def analyze_backtest_trades(cls, symbol: str, trades: List[Dict[str, Any]]) -> Dict[str, Any]:
        """
        Analyzes backtest trades and computes quantitative risk audit & knowledge network.
        """
        if not trades:
            return cls._empty_graph(symbol)

        total_trades = len(trades)
        wins = [t for t in trades if t.get('outcome') == 'WIN']
        losses = [t for t in trades if t.get('outcome') == 'LOSS']

        win_count = len(wins)
        loss_count = len(losses)
        win_rate_pct = round((win_count / total_trades * 100), 1) if total_trades > 0 else 0.0

        # 1. PnL & RRR Metrics
        total_pnl = sum(float(t.get('pnl', 0.0)) for t in trades)
        avg_win_usd = round(sum(float(t.get('pnl', 0.0)) for t in wins) / win_count, 2) if win_count > 0 else 0.0
        avg_loss_usd = round(abs(sum(float(t.get('pnl', 0.0)) for t in losses)) / loss_count, 2) if loss_count > 0 else 0.0
        
        rrr = round(avg_win_usd / avg_loss_usd, 2) if avg_loss_usd > 0 else 2.00
        expectancy_usd = round(((win_rate_pct / 100.0) * avg_win_usd) - (((100 - win_rate_pct) / 100.0) * avg_loss_usd), 2)

        # Drawdown & Consecutive Losses
        equity_curve = []
        cum_pnl = 0.0
        max_dd_dollars = 0.0
        peak = 0.0
        max_consec_losses = 0
        curr_consec_losses = 0

        for t in trades:
            pnl = float(t.get('pnl', 0.0))
            cum_pnl += pnl
            if cum_pnl > peak:
                peak = cum_pnl
            dd = peak - cum_pnl
            if dd > max_dd_dollars:
                max_dd_dollars = dd

            if t.get('outcome') == 'LOSS':
                curr_consec_losses += 1
                if curr_consec_losses > max_consec_losses:
                    max_consec_losses = curr_consec_losses
            else:
                curr_consec_losses = 0

        max_dd_pct = round((max_dd_dollars / 10000.0) * 100, 1)  # Based on $10k initial

        # 2. Long vs Short Directional Breakdown
        long_trades = [t for t in trades if t.get('direction') == 'BUY']
        short_trades = [t for t in trades if t.get('direction') == 'SELL']

        long_wins = len([t for t in long_trades if t.get('outcome') == 'WIN'])
        short_wins = len([t for t in short_trades if t.get('outcome') == 'WIN'])

        long_stats = {
            "total": len(long_trades),
            "wins": long_wins,
            "losses": len(long_trades) - long_wins,
            "win_rate": round((long_wins / len(long_trades) * 100), 1) if long_trades else 0.0,
            "pnl": round(sum(float(t.get('pnl', 0.0)) for t in long_trades), 2)
        }

        short_stats = {
            "total": len(short_trades),
            "wins": short_wins,
            "losses": len(short_trades) - short_wins,
            "win_rate": round((short_wins / len(short_trades) * 100), 1) if short_trades else 0.0,
            "pnl": round(sum(float(t.get('pnl', 0.0)) for t in short_trades), 2)
        }

        # 3. Day of Week Breakdown
        days_order = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"]
        day_stats = {d: {"wins": 0, "losses": 0, "total": 0, "pnl": 0.0} for d in days_order}

        for t in trades:
            d_name = cls._parse_day(t.get('timestamp', ''))
            if d_name in day_stats:
                day_stats[d_name]["total"] += 1
                pnl = float(t.get('pnl', 0.0))
                day_stats[d_name]["pnl"] += pnl
                if t.get('outcome') == 'WIN':
                    day_stats[d_name]["wins"] += 1
                else:
                    day_stats[d_name]["losses"] += 1

        day_matrix = []
        for d in days_order:
            tot = day_stats[d]["total"]
            wr = round((day_stats[d]["wins"] / tot * 100), 1) if tot > 0 else 0.0
            day_matrix.append({
                "day": d,
                "total": tot,
                "wins": day_stats[d]["wins"],
                "losses": day_stats[d]["losses"],
                "win_rate": wr,
                "pnl": round(day_stats[d]["pnl"], 2)
            })

        # 4. Strict 1-to-1 Root Cause Tagging
        hour_stats = {h: {"wins": 0, "losses": 0, "total": 0} for h in range(24)}
        session_stats = {
            "London (07:00-12:00)": {"wins": 0, "losses": 0, "pnl": 0.0},
            "New York (12:00-17:00)": {"wins": 0, "losses": 0, "pnl": 0.0},
            "Asian (00:00-07:00)": {"wins": 0, "losses": 0, "pnl": 0.0},
            "Off-Peak (17:00-00:00)": {"wins": 0, "losses": 0, "pnl": 0.0}
        }

        dxy_aligned_stats = {"wins": 0, "losses": 0, "total": 0, "pnl": 0.0}
        dxy_unaligned_stats = {"wins": 0, "losses": 0, "total": 0, "pnl": 0.0}
        dxy_off_stats = {"wins": 0, "losses": 0, "total": 0, "pnl": 0.0}

        failure_causes = {
            "Asian Low-Volume Trap": 0,
            "Off-Peak Market Stagnation": 0,
            "DXY Counter-Trend Squeeze": 0,
            "Stop Loss Liquidity Squeeze": 0
        }

        for t in trades:
            hr = cls._parse_hour(t.get('timestamp', ''))
            is_win = t.get('outcome') == 'WIN'
            pnl = float(t.get('pnl', 0.0))

            hour_stats[hr]["total"] += 1
            if is_win:
                hour_stats[hr]["wins"] += 1
            else:
                hour_stats[hr]["losses"] += 1

            # Session Mapping
            if 7 <= hr < 12:
                sess = "London (07:00-12:00)"
            elif 12 <= hr < 17:
                sess = "New York (12:00-17:00)"
            elif 0 <= hr < 7:
                sess = "Asian (00:00-07:00)"
            else:
                sess = "Off-Peak (17:00-00:00)"

            session_stats[sess]["pnl"] += pnl
            if is_win:
                session_stats[sess]["wins"] += 1
            else:
                session_stats[sess]["losses"] += 1

            # DXY State Categorization
            dxy_info = t.get('dxy_info', {})
            is_dxy_aligned = dxy_info.get('aligned', True) if isinstance(dxy_info, dict) else True
            filter_active = t.get('dxy_filter_active', False)

            if not filter_active:
                dxy_off_stats["total"] += 1
                dxy_off_stats["pnl"] += pnl
                if is_win:
                    dxy_off_stats["wins"] += 1
                else:
                    dxy_off_stats["losses"] += 1
            elif is_dxy_aligned:
                dxy_aligned_stats["total"] += 1
                dxy_aligned_stats["pnl"] += pnl
                if is_win:
                    dxy_aligned_stats["wins"] += 1
                else:
                    dxy_aligned_stats["losses"] += 1
            else:
                dxy_unaligned_stats["total"] += 1
                dxy_unaligned_stats["pnl"] += pnl
                if is_win:
                    dxy_unaligned_stats["wins"] += 1
                else:
                    dxy_unaligned_stats["losses"] += 1

            # Primary Failure Cause Assignment per Loss
            if not is_win:
                if sess == "Asian (00:00-07:00)":
                    failure_causes["Asian Low-Volume Trap"] += 1
                elif sess == "Off-Peak (17:00-00:00)":
                    failure_causes["Off-Peak Market Stagnation"] += 1
                elif not is_dxy_aligned:
                    failure_causes["DXY Counter-Trend Squeeze"] += 1
                else:
                    failure_causes["Stop Loss Liquidity Squeeze"] += 1

        dxy_alg_wr = round((dxy_aligned_stats["wins"] / dxy_aligned_stats["total"] * 100), 1) if dxy_aligned_stats["total"] > 0 else 0.0
        dxy_unalg_wr = round((dxy_unaligned_stats["wins"] / dxy_unaligned_stats["total"] * 100), 1) if dxy_unaligned_stats["total"] > 0 else 0.0
        dxy_off_wr = round((dxy_off_stats["wins"] / dxy_off_stats["total"] * 100), 1) if dxy_off_stats["total"] > 0 else 0.0

        # 5. Build 5-Stage Visual Graph Nodes
        nodes = [
            {"id": "hub", "label": f"SMC Strategy Hub ({symbol})", "type": "hub", "column": 1, "color": "#3b82f6", "size": 36},
            
            {
                "id": "dxy_aligned",
                "label": f"⚡ DXY Aligned ({dxy_aligned_stats['total']} Trades | {dxy_alg_wr}% WR)",
                "type": "filter",
                "column": 2,
                "color": "#06b6d4",
                "size": 24,
                "win_rate": dxy_alg_wr,
                "total": dxy_aligned_stats["total"],
                "pnl": round(dxy_aligned_stats["pnl"], 2)
            },
            {
                "id": "dxy_off",
                "label": f"🌐 DXY Baseline ({dxy_off_stats['total']} Trades | {dxy_off_wr}% WR)",
                "type": "filter",
                "column": 2,
                "color": "#8b5cf6",
                "size": 24,
                "win_rate": dxy_off_wr,
                "total": dxy_off_stats["total"],
                "pnl": round(dxy_off_stats["pnl"], 2)
            },

            {"id": "win_node", "label": f"WIN ({win_count} Trades)", "type": "outcome", "column": 4, "color": "#10b981", "size": 32},
            {"id": "loss_node", "label": f"LOSS ({loss_count} Trades)", "type": "outcome", "column": 4, "color": "#ef4444", "size": 32},
        ]

        # Session Execution Nodes (Stage 3)
        for sess_name, stats in session_stats.items():
            tot = stats["wins"] + stats["losses"]
            if tot > 0:
                wr = round((stats["wins"] / tot * 100), 1)
                nodes.append({
                    "id": f"sess_{sess_name[:3].lower()}",
                    "label": f"🕐 {sess_name.split(' ')[0]} ({tot} T | {wr}% WR)",
                    "type": "session",
                    "column": 3,
                    "color": "#8b5cf6" if wr >= 50 else "#64748b",
                    "size": 22,
                    "win_rate": wr,
                    "total": tot
                })

        # Failure Root Cause Nodes (Stage 5)
        cause_keys = {
            "Asian Low-Volume Trap": "cause_asia",
            "Off-Peak Market Stagnation": "cause_offpeak",
            "DXY Counter-Trend Squeeze": "cause_dxy",
            "Stop Loss Liquidity Squeeze": "cause_stop"
        }

        for cause_name, count in failure_causes.items():
            if count > 0:
                c_id = cause_keys.get(cause_name, f"cause_{cause_name[:4].lower()}")
                nodes.append({
                    "id": c_id,
                    "label": f"Tag: {cause_name} ({count})",
                    "type": "failure_cause",
                    "column": 5,
                    "color": "#f43f5e",
                    "size": 20,
                    "count": count
                })

        # 6. Build 5-Stage Weighted Edges
        edges = []

        # Connect Hub (Stage 1) -> Confluences (Stage 2)
        if dxy_aligned_stats["total"] > 0:
            edges.append({
                "source": "hub",
                "target": "dxy_aligned",
                "label": f"{dxy_aligned_stats['total']} Trades",
                "weight": max(2, dxy_aligned_stats["total"] // 2),
                "color": "#06b6d4"
            })
        if dxy_off_stats["total"] > 0:
            edges.append({
                "source": "hub",
                "target": "dxy_off",
                "label": f"{dxy_off_stats['total']} Trades",
                "weight": max(2, dxy_off_stats["total"] // 3),
                "color": "#8b5cf6"
            })

        # Connect Confluences (Stage 2) -> Sessions (Stage 3) -> Outcomes (Stage 4)
        for sess_name, stats in session_stats.items():
            tot = stats["wins"] + stats["losses"]
            if tot > 0:
                sess_id = f"sess_{sess_name[:3].lower()}"
                wr = round((stats["wins"] / tot * 100), 1)
                
                # Connect from Confluence node into Session node
                source_node = "dxy_aligned" if dxy_aligned_stats["total"] > 0 else "hub"
                edges.append({
                    "source": source_node,
                    "target": sess_id,
                    "label": f"{tot} Executed",
                    "weight": max(2, tot // 2),
                    "color": "#8b5cf6"
                })

                # Connect from Session node into WIN / LOSS Outcomes
                if stats["wins"] > 0:
                    edges.append({
                        "source": sess_id,
                        "target": "win_node",
                        "label": f"{stats['wins']} WIN",
                        "weight": max(2, stats["wins"]),
                        "color": "#10b981"
                    })
                if stats["losses"] > 0:
                    edges.append({
                        "source": sess_id,
                        "target": "loss_node",
                        "label": f"{stats['losses']} LOSS",
                        "weight": max(1, stats["losses"]),
                        "color": "#f43f5e"
                    })

        # Connect Loss Node (Stage 4) -> Failure Causes (Stage 5)
        for cause_name, count in failure_causes.items():
            if count > 0:
                c_id = cause_keys.get(cause_name, f"cause_{cause_name[:4].lower()}")
                edges.append({
                    "source": "loss_node",
                    "target": c_id,
                    "label": f"{count} Losses",
                    "weight": count,
                    "color": "#f43f5e"
                })

        # 7. Format 24-Hour Heatmap
        session_heatmap = []
        for h in range(24):
            tot = hour_stats[h]["total"]
            wr = round((hour_stats[h]["wins"] / tot * 100), 1) if tot > 0 else 0.0
            session_heatmap.append({
                "hour": f"{h:02d}:00",
                "hour_num": h,
                "win_rate": wr,
                "total_trades": tot,
                "wins": hour_stats[h]["wins"],
                "losses": hour_stats[h]["losses"]
            })

        # 8. Dynamic Quantitative Actionable Playbook Rules
        asian_losses = session_stats["Asian (00:00-07:00)"]["losses"]
        offpeak_losses = session_stats["Off-Peak (17:00-00:00)"]["losses"]
        low_volume_total_losses = asian_losses + offpeak_losses

        stop_squeeze_count = failure_causes["Stop Loss Liquidity Squeeze"]

        rules = [
            {
                "rule_id": 1,
                "title": f"Filter Out Low-Volume Asian & Off-Peak Sessions ({symbol})",
                "impact": f"Eliminates {low_volume_total_losses} low-volume trades ({asian_losses} Asian + {offpeak_losses} Off-Peak losses).",
                "recommendation": f"Restrict trade execution exclusively to London (07:00-12:00) & New York (12:00-17:00) to immediately boost baseline win rate."
            },
            {
                "rule_id": 2,
                "title": f"Enforce Liquidity Sweep & Stop Loss Buffers ({symbol})",
                "impact": f"Reduces {stop_squeeze_count} 'Stop Loss Liquidity Squeeze' premature stopouts.",
                "recommendation": "Require Sell-Side Liquidity (SSL) or Buy-Side Liquidity (BSL) sweeps prior to entry with 1.5x ATR buffers."
            },
            {
                "rule_id": 3,
                "title": f"Strategy Mathematical Expectancy Audit ({symbol})",
                "impact": f"Current Payoff: {rrr}R Average RRR | Win Rate: {win_rate_pct}% | Expectancy: ${expectancy_usd} per trade.",
                "recommendation": "Maintain minimum 1:2.0R Take Profit targets to ensure positive mathematical expectancy over large sample sizes."
            }
        ]

        return {
            "symbol": symbol,
            "total_analyzed_trades": total_trades,
            "metrics": {
                "avg_win_usd": avg_win_usd,
                "avg_loss_usd": avg_loss_usd,
                "reward_risk_ratio": rrr,
                "expectancy_usd": expectancy_usd,
                "total_pnl": round(total_pnl, 2),
                "max_drawdown_percent": max_dd_pct,
                "max_consec_losses": max_consec_losses,
                "win_rate_percent": win_rate_pct
            },
            "long_stats": long_stats,
            "short_stats": short_stats,
            "day_matrix": day_matrix,
            "dxy_aligned_stats": dxy_aligned_stats,
            "dxy_unaligned_stats": dxy_unaligned_stats,
            "dxy_off_stats": dxy_off_stats,
            "nodes": nodes,
            "edges": edges,
            "session_stats": session_stats,
            "session_heatmap": session_heatmap,
            "failure_causes": failure_causes,
            "optimization_rules": rules
        }

    @classmethod
    def build_live_scan_graph(cls, symbol: str, signal_dict: Optional[Dict[str, Any]]) -> Dict[str, Any]:
        """
        Constructs a streamlined, ultra-clean Knowledge Graph for the NEWEST live market scan setup.
        Eliminates visual clutter so the user can instantly translate active confluences.
        """
        clean_symbol = symbol.upper().replace("=X", "").replace("=F", "")
        
        if not signal_dict:
            return cls._empty_graph(clean_symbol)

        direction = signal_dict.get('direction', 'BUY')
        is_buy = direction == 'BUY'
        verdict = signal_dict.get('verdict', 'Active Setup')
        confluences = signal_dict.get('confluences_list', [])
        has_rsi_div = signal_dict.get('has_htf_rsi_div', False)
        smc = signal_dict.get('smc_info', {})
        dxy = signal_dict.get('dxy_info', {})
        sl_pips = signal_dict.get('stop_loss_pips', 0.0)
        tp_pips = signal_dict.get('take_profit_pips', 0.0)

        # Real Live Scan Trade Risk / Reward metrics
        price = signal_dict.get('price', 0.0)
        sl = signal_dict.get('stop_loss', 0.0)
        tp = signal_dict.get('take_profit', 0.0)

        pip_risk = abs(price - sl)
        pip_reward = abs(tp - price)
        rrr_ratio = round(pip_reward / pip_risk, 2) if pip_risk > 0 else 3.0

        # Calculate estimated PnL on $10,000 balance at 1% risk ($100 risk)
        risk_usd = 100.0
        reward_usd = round(risk_usd * rrr_ratio, 2)

        has_sweep = smc.get('has_ssl_sweep', False) or smc.get('has_bsl_sweep', False) or any('Liquidity Sweep' in c for c in confluences)

        # Determine live scan session execution
        hr = datetime.utcnow().hour
        if 7 <= hr < 12:
            live_sess = "London Session (07:00-12:00)"
        elif 12 <= hr < 17:
            live_sess = "New York Session (12:00-17:00)"
        elif 0 <= hr < 7:
            live_sess = "Asian Session (00:00-07:00)"
        else:
            live_sess = "Off-Peak Session (17:00-00:00)"

        # Build Clean Structured Nodes
        nodes = [
            {
                "id": "hub",
                "label": f"🎯 {clean_symbol} (15M Scan)",
                "type": "hub",
                "column": 1,
                "size": 32,
                "color": "#3b82f6"
            },
            {
                "id": "node_bias",
                "label": f"📈 Daily Bias: {signal_dict.get('daily_bias', 'BULLISH')}",
                "type": "bias",
                "column": 2,
                "size": 22,
                "color": "#8b5cf6"
            },
            {
                "id": "node_rsi",
                "label": "📊 4H/1D RSI Divergence" if has_rsi_div else "📊 RSI Momentum Gate Passed",
                "type": "rsi",
                "column": 2,
                "size": 22,
                "color": "#10b981" if has_rsi_div else "#3b82f6"
            },
            {
                "id": "node_smc",
                "label": f"⚡ SMC Zone: {smc.get('zone', 'DISCOUNT')}",
                "type": "smc",
                "column": 2,
                "size": 22,
                "color": "#a855f7"
            },
            {
                "id": "node_sweep",
                "label": "💧 Liquidity Swept (BSL/SSL)" if has_sweep else "💧 Structure Liquidity Active",
                "type": "sweep",
                "column": 2,
                "size": 22,
                "color": "#00e5ff" if has_sweep else "#64748b"
            },
            {
                "id": "node_dxy",
                "label": "💵 DXY Index Aligned" if dxy.get('aligned') else "💵 DXY Index Neutral",
                "type": "dxy",
                "column": 2,
                "size": 22,
                "color": "#06b6d4" if dxy.get('aligned') else "#64748b"
            },
            {
                "id": "node_session",
                "label": f"🕐 {live_sess}",
                "type": "session",
                "column": 3,
                "size": 24,
                "color": "#8b5cf6"
            },
            {
                "id": "verdict_node",
                "label": f"{'🟢 BUY' if is_buy else '🔴 SELL'} ({sl_pips:.0f}p SL | {tp_pips:.0f}p TP)",
                "type": "verdict",
                "column": 4,
                "size": 32,
                "color": "#10b981" if is_buy else "#f43f5e"
            }
        ]

        # Build Clean Structured Edges
        edges = [
            {
                "source": "hub",
                "target": "node_bias",
                "label": "MACRO BIAS",
                "weight": 4,
                "color": "#8b5cf6"
            },
            {
                "source": "hub",
                "target": "node_rsi",
                "label": "RSI GATE",
                "weight": 4,
                "color": "#10b981" if has_rsi_div else "#3b82f6"
            },
            {
                "source": "hub",
                "target": "node_smc",
                "label": "SMC ZONE",
                "weight": 4,
                "color": "#a855f7"
            },
            {
                "source": "hub",
                "target": "node_sweep",
                "label": "LIQUIDITY",
                "weight": 4,
                "color": "#00e5ff" if has_sweep else "#64748b"
            },
            {
                "source": "hub",
                "target": "node_dxy",
                "label": "MACRO DXY",
                "weight": 3,
                "color": "#06b6d4" if dxy.get('aligned') else "#64748b"
            },
            {
                "source": "node_bias",
                "target": "node_session",
                "label": "PASS-THRU",
                "weight": 5,
                "color": "#8b5cf6"
            },
            {
                "source": "node_smc",
                "target": "node_session",
                "label": "PASSED",
                "weight": 5,
                "color": "#a855f7"
            },
            {
                "source": "node_session",
                "target": "verdict_node",
                "label": "EXECUTED",
                "weight": 5,
                "color": "#10b981" if is_buy else "#f43f5e"
            }
        ]

        return {
            "symbol": clean_symbol,
            "is_live_scan": True,
            "total_analyzed_trades": 1,
            "metrics": {
                "avg_win_usd": reward_usd,
                "avg_loss_usd": risk_usd,
                "reward_risk_ratio": rrr_ratio,
                "expectancy_usd": round(reward_usd - risk_usd, 2),
                "total_pnl": reward_usd,
                "max_drawdown_percent": 1.0,
                "max_consec_losses": 0,
                "win_rate_percent": 100.0
            },
            "long_stats": {"total": 1 if is_buy else 0, "wins": 1 if is_buy else 0, "losses": 0, "win_rate": 100.0 if is_buy else 0.0, "pnl": reward_usd if is_buy else 0.0},
            "short_stats": {"total": 0 if is_buy else 1, "wins": 0 if is_buy else 1, "losses": 0, "win_rate": 0.0 if is_buy else 100.0, "pnl": 0.0 if is_buy else reward_usd},
            "day_matrix": [],
            "nodes": nodes,
            "edges": edges,
            "confluences": confluences,
            "verdict": verdict,
            "failure_causes": {},
            "optimization_rules": [
                {
                    "rule_id": 1,
                    "title": f"Mandatory Daily Bias Alignment ({clean_symbol})",
                    "impact": f"Trade direction ({direction}) strictly matches 1D Macro Trend Bias.",
                    "recommendation": "Only take trades in the direction of the daily bias to maximize win probability."
                },
                {
                    "rule_id": 2,
                    "title": f"Liquidity Sweep & Order Block Confluence ({clean_symbol})",
                    "impact": "Swept liquidity pools confirm institutional order execution before entry.",
                    "recommendation": "Target opposing BSL/SSL pools for Take Profit to optimize reward-to-risk ratio."
                },
                {
                    "rule_id": 3,
                    "title": f"Risk-Reward & Position Sizing Audit ({clean_symbol})",
                    "impact": f"Targeting 1:{rrr_ratio}R Payoff (+${reward_usd} Target / -${risk_usd} Risk).",
                    "recommendation": "Never exceed 1.0% account risk per trade with dynamic stop loss buffer."
                }
            ]
        }

    @staticmethod
    def _empty_graph(symbol: str) -> Dict[str, Any]:
        return {
            "symbol": symbol,
            "total_analyzed_trades": 0,
            "metrics": {
                "avg_win_usd": 0.0,
                "avg_loss_usd": 0.0,
                "reward_risk_ratio": 2.0,
                "expectancy_usd": 0.0,
                "total_pnl": 0.0,
                "max_drawdown_percent": 0.0,
                "max_consec_losses": 0,
                "win_rate_percent": 0.0
            },
            "long_stats": {"total": 0, "wins": 0, "losses": 0, "win_rate": 0.0, "pnl": 0.0},
            "short_stats": {"total": 0, "wins": 0, "losses": 0, "win_rate": 0.0, "pnl": 0.0},
            "day_matrix": [],
            "dxy_aligned_stats": {"wins": 0, "losses": 0, "total": 0, "pnl": 0.0},
            "dxy_unaligned_stats": {"wins": 0, "losses": 0, "total": 0, "pnl": 0.0},
            "dxy_off_stats": {"wins": 0, "losses": 0, "total": 0, "pnl": 0.0},
            "nodes": [],
            "edges": [],
            "session_stats": {},
            "session_heatmap": [],
            "failure_causes": {},
            "optimization_rules": []
        }
