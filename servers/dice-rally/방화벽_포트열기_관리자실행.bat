@echo off
chcp 65001 >nul
echo Windows 방화벽에서 주사위 랠리(TCP 3001 포트) 접속을 허용합니다...
netsh advfirewall firewall add rule name="Dice Rally Port 3001" dir=in action=allow protocol=TCP localport=3001
echo 완료되었습니다! 이제 같은 학교 내부망 PC에서도 http://PC_IP:3001 로 직접 접속할 수 있습니다.
pause
