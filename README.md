# Attendance System Setup Guide (macOS)

## 1) Install Node.js LTS

### Option A: Homebrew (recommended)

Run these commands in Terminal:

~~~bash
# Install Homebrew if missing
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"

# Install Node.js LTS
brew install node@20
brew link --overwrite --force node@20

# Verify
node -v
npm -v
~~~

### Option B: Official .pkg installer

1. Go to https://nodejs.org
2. Download the LTS macOS Installer (.pkg)
3. Install and reopen Terminal
4. Verify:

~~~bash
node -v
npm -v
~~~

## 2) Install project dependencies

At project root:

~~~bash
npm install
npm install oracledb
npm install -D @types/node
~~~

Then restart TypeScript server in VS Code:

1. Command Palette
2. TypeScript: Restart TS Server

## 3) Configure Oracle environment variables

Create file .env.local in project root:

~~~env
DB_USER=ATTENDANCE_ADMIN
DB_PASSWORD=your_password_here
DB_HOST=localhost
DB_PORT=1521
DB_SERVICE_NAME=xepdb1
~~~

The connection string format used by app is:

DB_HOST:DB_PORT/DB_SERVICE_NAME

Example:

localhost:1521/xepdb1

## 4) Oracle Instant Client on macOS (Intel + Apple Silicon)

Node-oracledb v6 can run in Thin mode without Instant Client, but for full Oracle client compatibility you can enable Thick mode.

### Download

From Oracle Instant Client downloads page, get:

1. Basic or Basic Lite package for macOS
2. SDK package for macOS

Choose architecture matching your machine:

1. Apple Silicon (M1/M2/M3): ARM64 package
2. Intel Mac: x86_64 package

### Install location

Example target folder:

~~~bash
mkdir -p "$HOME/oracle/instantclient"
# Unzip downloaded zips into this folder
~~~

### zsh profile setup

Add to ~/.zshrc:

~~~bash
export OCI_LIB_DIR="$HOME/oracle/instantclient"
export OCI_INC_DIR="$HOME/oracle/instantclient/sdk/include"
export DYLD_LIBRARY_PATH="$OCI_LIB_DIR:$DYLD_LIBRARY_PATH"
~~~

Apply changes:

~~~bash
source ~/.zshrc
~~~

### Optional app-side init for Thick mode

If needed, initialize oracledb client in server code:

~~~ts
import oracledb from "oracledb";

oracledb.initOracleClient({
	libDir: process.env.OCI_LIB_DIR,
});
~~~

## 5) Run app

~~~bash
npm run dev
~~~

Open http://localhost:3000

## 6) Verify API routes call stored procedures

### Quick script (included in project)

~~~bash
chmod +x scripts/test_api_procedures.sh
BASE_URL=http://localhost:3000 \
ADMIN_EMAIL=admin@company.com \
ADMIN_PASSWORD=admin123 \
EMPLOYEE_ID=1 \
SHIFT_ID=1 \
YEAR=2026 \
./scripts/test_api_procedures.sh
~~~

This script verifies:

1. Login and session cookie
2. SP_CheckIn_Out via API /api/kiosk/check-in-out
3. SP_Calculate_Monthly_Payroll(12, year) via API /api/admin/year-end-closing

## 7) One-shot setup script (included)

You can also use:

~~~bash
chmod +x scripts/macos_setup_commands.sh
./scripts/macos_setup_commands.sh
~~~
