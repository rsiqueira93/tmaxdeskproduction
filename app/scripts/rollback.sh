#!/bin/bash
set -e

ROOT="/opt/TmaxDeskEnterprise"
BACKUP="$1"

if [ -z "$BACKUP" ]; then
    echo "Uso:"
    echo "  rollback.sh <pasta_do_backup>"
    exit 1
fi

if [ ! -d "$BACKUP" ]; then
    echo "Backup não encontrado."
    exit 1
fi

echo "===================================="
echo " TMAX DESK - ROLLBACK"
echo "===================================="

echo "[1/6] Parando serviço..."
sudo systemctl stop tmaxdesk || true

echo "[2/6] Restaurando projeto..."
sudo rsync -a --delete \
    --exclude="backups" \
    --exclude="uploads" \
    --exclude="node_modules" \
    "$BACKUP/project/" \
    "$ROOT/"

echo "[3/6] Restaurando .env..."
cp "$BACKUP/.env" "$ROOT/.env"

echo "[4/6] Restaurando banco..."
docker exec -i postgres-tmaxshift dropdb -U tmaxadmin --if-exists tmaxdesk
docker exec -i postgres-tmaxshift createdb -U tmaxadmin tmaxdesk
cat "$BACKUP/database.sql" | docker exec -i postgres-tmaxshift psql -U tmaxadmin -d tmaxdesk

echo "[5/6] Instalando dependências..."
cd "$ROOT"
npm install

echo "[6/6] Iniciando serviço..."
sudo systemctl start tmaxdesk

echo
echo "===================================="
echo "Rollback concluído com sucesso."
echo "===================================="
