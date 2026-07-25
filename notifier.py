import sys
import os
import requests
import config

# Set console output encoding to UTF-8 if supported
if hasattr(sys.stdout, 'reconfigure'):
    try:
        sys.stdout.reconfigure(encoding='utf-8')
    except Exception:
        pass

class Notifier:
    """Delivers instant push notifications to Telegram, Discord, or Console with attached visual chart images."""

    @staticmethod
    def send_telegram_alert(message: str, image_path: str = None) -> bool:
        """Sends a message + optional chart image photo via Telegram Bot API."""
        if not config.TELEGRAM_BOT_TOKEN or not config.TELEGRAM_CHAT_ID:
            return False
            
        try:
            # If chart image is available, send photo with caption
            if image_path and os.path.exists(image_path):
                url = f"https://api.telegram.org/bot{config.TELEGRAM_BOT_TOKEN}/sendPhoto"
                with open(image_path, 'rb') as photo_file:
                    payload = {
                        "chat_id": config.TELEGRAM_CHAT_ID,
                        "caption": message,
                        "parse_mode": "Markdown"
                    }
                    files = {"photo": photo_file}
                    res = requests.post(url, data=payload, files=files, timeout=15)
                    return res.status_code == 200
            else:
                # Text-only fallback
                url = f"https://api.telegram.org/bot{config.TELEGRAM_BOT_TOKEN}/sendMessage"
                payload = {
                    "chat_id": config.TELEGRAM_CHAT_ID,
                    "text": message,
                    "parse_mode": "Markdown"
                }
                res = requests.post(url, json=payload, timeout=10)
                return res.status_code == 200
        except Exception as e:
            print(f"[ERROR] Failed to send Telegram alert: {e}")
            return False

    @staticmethod
    def send_discord_alert(message: str, image_path: str = None) -> bool:
        """Sends a message + optional chart image via Discord Webhook."""
        if not config.DISCORD_WEBHOOK_URL:
            return False
            
        try:
            if image_path and os.path.exists(image_path):
                with open(image_path, 'rb') as f:
                    payload = {"content": message}
                    files = {"file": f}
                    res = requests.post(config.DISCORD_WEBHOOK_URL, data=payload, files=files, timeout=15)
                    return res.status_code in [200, 204]
            else:
                payload = {"content": message}
                res = requests.post(config.DISCORD_WEBHOOK_URL, json=payload, timeout=10)
                return res.status_code in [200, 204]
        except Exception as e:
            print(f"[ERROR] Failed to send Discord alert: {e}")
            return False

    @classmethod
    def notify(cls, signal, image_path: str = None):
        """Format and dispatch signal notification across enabled channels."""
        emoji = "🟢 BUY SIGNAL" if signal.direction == "BUY" else "🔴 SELL SIGNAL"
        pattern_str = f"\n• *Pattern Shape:* `{signal.pattern_info['pattern']}`" if signal.pattern_info else ""
        
        message = (
            f"*{emoji}*\n"
            f"• *Symbol:* `{signal.symbol}`\n"
            f"• *Entry Price:* `{signal.price:.5f}`\n"
            f"• *Stop Loss:* `{signal.stop_loss:.5f}`\n"
            f"• *Take Profit:* `{signal.take_profit:.5f}`\n"
            f"• *Reason:* {signal.reason}"
            f"{pattern_str}\n"
            f"• *Timeframe:* {config.TIMEFRAME}"
        )
        
        # Always output to console with safe encoding fallback
        try:
            print(f"\n================ ALERT ================\n{message}")
            if image_path:
                print(f"• Chart Image Generated: file:///{image_path.replace('\\', '/')}")
            print(f"=======================================\n")
        except UnicodeEncodeError:
            safe_message = message.encode('ascii', errors='backslashreplace').decode('ascii')
            print(f"\n================ ALERT ================\n{safe_message}")
            if image_path:
                print(f"• Chart Image Generated: file:///{image_path.replace('\\', '/')}")
            print(f"=======================================\n")
        
        # Send to Telegram & Discord if configured
        cls.send_telegram_alert(message, image_path)
        cls.send_discord_alert(message, image_path)
