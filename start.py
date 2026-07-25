import subprocess
import time
import sys
import os

if hasattr(sys.stdout, 'reconfigure'):
    try:
        sys.stdout.reconfigure(encoding='utf-8')
    except Exception:
        pass

print("=========================================================================")
print(" LAUNCHING QUANT-FX AUTOMATED TECHNICAL ANALYSIS & PATTERN DASHBOARD")
print("=========================================================================")

root_dir = os.path.dirname(os.path.abspath(__file__))
backend_dir = os.path.join(root_dir, "backend")
frontend_dir = os.path.join(root_dir, "frontend")

# 1. Start FastAPI Backend Server
print("[1/2] Starting Python FastAPI Backend Server on http://localhost:8000...")
api_process = subprocess.Popen(
    [sys.executable, "api.py"],
    cwd=backend_dir
)

time.sleep(3)

# 2. Start Next.js Frontend Server
print("[2/2] Starting Next.js Web Dashboard on http://localhost:3000...")
frontend_process = subprocess.Popen(
    ["cmd", "/c", "npm", "run", "dev"],
    cwd=frontend_dir
)

print("\n=========================================================================")
print(" SYSTEM READY!")
print(" • Frontend Web Dashboard: http://localhost:3000")
print(" • Backend API Documentation: http://localhost:8000/docs")
print(" Press Ctrl+C to stop both servers.")
print("=========================================================================\n")

try:
    api_process.wait()
    frontend_process.wait()
except KeyboardInterrupt:
    print("\nShutting down servers...")
    api_process.terminate()
    frontend_process.terminate()
    sys.exit(0)
