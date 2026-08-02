from typing import Dict

class PositionSizeCalculator:
    """
    Institutional Position Sizing & Account Risk Calculator.
    Calculates exact Standard Lots, Mini Lots, Micro Lots, monetary risk ($), and TP profit ($)
    based on Account Equity, Risk %, Entry Price, and Stop Loss Price.
    """

    @staticmethod
    def calculate(
        account_balance: float,
        risk_percent: float,
        entry_price: float,
        stop_loss: float,
        take_profit: float,
        symbol: str = "EURUSD"
    ) -> Dict:
        """
        Calculates position sizes and risk/reward monetary breakdowns.
        """
        account_balance = max(100.0, float(account_balance))
        risk_percent = max(0.1, min(10.0, float(risk_percent)))
        entry_price = float(entry_price)
        stop_loss = float(stop_loss)
        take_profit = float(take_profit)

        # Monetary risk ($) based on account balance %
        risk_amount = account_balance * (risk_percent / 100.0)

        # Pip distance calculation across asset classes
        sym_upper = symbol.upper()
        if "JPY" in sym_upper:
            pip_size = 0.01
        elif "GC=F" in sym_upper or "XAU" in sym_upper or "GOLD" in sym_upper:
            pip_size = 0.1
        else:
            pip_size = 0.0001

        stop_loss_pips = abs(entry_price - stop_loss) / pip_size
        take_profit_pips = abs(take_profit - entry_price) / pip_size

        if stop_loss_pips <= 0:
            stop_loss_pips = 15.0

        # Standard Lot Pip Value (approx $10 per pip for EURUSD)
        pip_value_per_standard_lot = 10.0

        # Exact standard lot size: Lots = Risk_Amount / (SL_pips * Pip_Value)
        standard_lots = risk_amount / (stop_loss_pips * pip_value_per_standard_lot)
        standard_lots = round(max(0.01, standard_lots), 2)

        # Expected Profit ($)
        reward_amount = standard_lots * take_profit_pips * pip_value_per_standard_lot

        # Risk-to-Reward Ratio
        rr_ratio = round(reward_amount / max(0.01, risk_amount), 2)

        return {
            "account_balance": account_balance,
            "risk_percent": risk_percent,
            "risk_amount_usd": round(risk_amount, 2),
            "reward_amount_usd": round(reward_amount, 2),
            "stop_loss_pips": round(stop_loss_pips, 1),
            "take_profit_pips": round(take_profit_pips, 1),
            "recommended_lots": standard_lots,
            "mini_lots": round(standard_lots * 10, 1),
            "micro_lots": round(standard_lots * 100, 0),
            "risk_reward_ratio": f"1:{rr_ratio}"
        }
