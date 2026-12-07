@echo off
rem Doppelklick startet alles. Die eigentliche Logik steht in scripts\start.ps1.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\start.ps1"
