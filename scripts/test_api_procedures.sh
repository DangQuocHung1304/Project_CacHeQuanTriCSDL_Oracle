#!/usr/bin/env bash
set -euo pipefail

BASE_URL="${BASE_URL:-http://localhost:3000}"
ADMIN_EMAIL="${ADMIN_EMAIL:-admin@company.com}"
ADMIN_PASSWORD="${ADMIN_PASSWORD:-admin123}"
EMPLOYEE_ID="${EMPLOYEE_ID:-1}"
SHIFT_ID="${SHIFT_ID:-1}"
YEAR="${YEAR:-2026}"

COOKIE_JAR=".cookies.txt"

echo "[1/3] Login to get session cookie"
curl -sS -i -c "$COOKIE_JAR" \
  -X POST "$BASE_URL/api/login" \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"$ADMIN_EMAIL\",\"password\":\"$ADMIN_PASSWORD\"}" | head -n 20

echo "\n[2/3] Test SP_CheckIn_Out via API"
curl -sS -b "$COOKIE_JAR" \
  -X POST "$BASE_URL/api/kiosk/check-in-out" \
  -H "Content-Type: application/json" \
  -d "{\"employee_id\":$EMPLOYEE_ID,\"shift_id\":$SHIFT_ID,\"auth_method\":\"PASSWORD\"}"

echo "\n\n[3/3] Test SP_Calculate_Monthly_Payroll(12, year) via Year-End API"
curl -sS -b "$COOKIE_JAR" \
  -X POST "$BASE_URL/api/admin/year-end-closing" \
  -H "Content-Type: application/json" \
  -d "{\"year\":$YEAR}"

echo "\n\nDone."
