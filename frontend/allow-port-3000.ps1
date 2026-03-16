# Run as Administrator: Right-click -> Run with PowerShell (Admin)
netsh advfirewall firewall add rule name="Next.js dev 3000" dir=in action=allow protocol=TCP localport=3000
Write-Host "Done. Port 3000 allowed. Try http://YOUR_IP:3000 from other devices."
