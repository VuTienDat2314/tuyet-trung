@echo off
echo Dang khoi dong Tuyet Trung Han Dao Hanh Desktop v63.0...
if not exist node_modules (
  npm install
)
npm start
