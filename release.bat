@echo off
setlocal EnableExtensions EnableDelayedExpansion
chcp 65001 >nul
cd /d "%~dp0"

echo ==================================================
echo   SpecCraft 1-Click Release (GitHub + npm)
echo ==================================================
echo.

echo [1/5] Commit thay doi (neu co)...
set "HAS_CHANGES="
for /f "delims=" %%i in ('git status --porcelain') do set "HAS_CHANGES=1"

if defined HAS_CHANGES (
    git add -A
    git commit -m "chore: update speccraft"
    if errorlevel 1 (
        echo [ERROR] Git commit that bai!
        pause
        exit /b 1
    )
) else (
    echo   Khong co file moi can commit.
)

echo.
echo [2/5] Tu dong tang version (patch)...
call npm version patch
if errorlevel 1 (
    echo [ERROR] npm version that bai!
    pause
    exit /b 1
)

for /f "delims=" %%v in ('node -p "require('./package.json').version"') do set "NEW_VER=%%v"
echo   New version: v!NEW_VER!

echo.
echo [3/5] Push code + tag v!NEW_VER! len GitHub...
git push && git push --tags
if errorlevel 1 (
    echo [ERROR] Git push that bai!
    pause
    exit /b 1
)

echo.
echo [4/5] Publish @nntdinh/speccraft@!NEW_VER! len npm...
:OTP_LOOP
set "OTP="
set /p "OTP=Nhap ma OTP 6 so tu Authenticator (Enter neu dung token bypass 2FA): "
if "!OTP!"=="" (
    call npm publish --access public
) else (
    call npm publish --access public --otp=!OTP!
)
if errorlevel 1 (
    echo.
    echo [WARN] Publish that bai (co the ma OTP sai hoac het han). Nhap lai ma OTP moi nhe!
    goto OTP_LOOP
)

echo.
echo [5/5] Cap nhat Antigravity plugin tren may nay...
call node dist/cli/index.js install-plugin

echo.
echo ==================================================
echo   XONG! Da len v!NEW_VER! tren GitHub + npm!
echo ==================================================
pause
endlocal
