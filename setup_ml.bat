@echo off
echo Installing Python dependencies for ML clustering...

REM Check if Python is installed
python --version >nul 2>&1
if %errorlevel% neq 0 (
    echo Error: Python is not installed or not in PATH
    echo Please install Python 3.8+ from https://python.org
    pause
    exit /b 1
)

REM Check if pip is available
pip --version >nul 2>&1
if %errorlevel% neq 0 (
    echo Error: pip is not available
    echo Please ensure pip is installed with Python
    pause
    exit /b 1
)

REM Install dependencies
echo Installing required packages...
pip install -r ml_clustering\requirements.txt

if %errorlevel% equ 0 (
    echo.
    echo ✓ ML clustering dependencies installed successfully!
    echo You can now use the enhanced clustering features.
) else (
    echo.
    echo ✗ Failed to install dependencies
    echo Please check the error messages above
)

pause