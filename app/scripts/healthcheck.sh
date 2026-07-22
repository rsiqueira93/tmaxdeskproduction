#!/bin/bash
set -e

URL="http://127.0.0.1:3000"

echo "===================================="
echo "TMAX DESK - HEALTH CHECK"
echo "===================================="

if ! systemctl is-active --quiet tmaxdesk; then
    echo "ERRO: Serviço tmaxdesk parado."
    exit 1
fi

STATUS=$(curl -s -o /dev/null -w "%{http_code}" "$URL")

if [ "$STATUS" != "200" ]; then
    echo "ERRO: Aplicação respondeu HTTP $STATUS"
    exit 1
fi

echo "OK - Aplicação operacional."
