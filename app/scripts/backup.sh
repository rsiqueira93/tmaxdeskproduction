#!/bin/bash
<<<<<<< Updated upstream

# Script de backup seguro para o Tmax Desk Enterprise
# Exclui arquivos sensíveis como .env, .env.backup, e qualquer arquivo .env* do backup compactado.

set -e

BACKUP_DIR="backups"
mkdir -p "$BACKUP_DIR"

TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
BACKUP_FILE="$BACKUP_DIR/tmaxdesk_backup_$TIMESTAMP.tar.gz"

echo "Gerando backup seguro do Tmax Desk..."

# Gerar backup excluindo segredos (.env, .env.backup, etc.) e pastas pesadas/temporárias
tar --exclude='.env' \
    --exclude='.env.backup' \
    --exclude='*.env*' \
    --exclude='node_modules' \
    --exclude='dist' \
    --exclude='backups' \
    --exclude='.git' \
    -czf "$BACKUP_FILE" .

echo "Backup gerado com sucesso em: $BACKUP_FILE"
echo "O backup foi higienizado e não contém credenciais ou arquivos .env!"
=======
set -euo pipefail

ROOT="/opt/TmaxDeskEnterprise"
BACKUP_ROOT="$ROOT/backups"
DATE=$(date +"%Y-%m-%d_%H-%M-%S")
DEST="$BACKUP_ROOT/$DATE"

echo "===================================="
echo "TMAX DESK - BACKUP"
echo "===================================="

echo "[1/8] Criando diretórios..."
mkdir -p "$DEST/project"

echo "[2/8] Salvando informações do Git..."
if git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
    git rev-parse HEAD > "$DEST/git_commit.txt" || true
    git status > "$DEST/git_status.txt" || true
fi

echo "[3/8] Backup do .env..."
cp "$ROOT/.env" "$DEST/.env"

echo "[4/8] Backup do projeto..."

mkdir -p "$DEST/project"

rsync -a \
    --exclude=".git" \
    --exclude="node_modules" \
    --exclude="backups" \
    --exclude="uploads" \
    "$ROOT/" \
    "$DEST/project/"

echo "[5/8] Backup PostgreSQL..."

docker exec postgres-tmaxshift \
    pg_dump \
    -U tmaxadmin \
    -d tmaxdesk \
    -Fc \
    > "$DEST/database.dump"

echo "[6/8] Backup do systemd..."

if [ -f /etc/systemd/system/tmaxdesk.service ]; then
    sudo cp \
        /etc/systemd/system/tmaxdesk.service \
        "$DEST/tmaxdesk.service"
fi

echo "[7/8] Backup Apache..."

if [ -d /etc/apache2/sites-enabled ]; then
    mkdir -p "$DEST/apache"

    sudo cp -a \
        /etc/apache2/sites-enabled \
        "$DEST/apache/" 2>/dev/null || true

    sudo cp -a \
        /etc/apache2/sites-available \
        "$DEST/apache/" 2>/dev/null || true
fi

echo "[8/8] Gerando hashes..."

find "$DEST" -type f -exec sha256sum {} \; > "$DEST/SHA256SUMS"

echo
echo "===================================="
echo "Backup concluído."
echo
echo "Local:"
echo "$DEST"
echo "===================================="
>>>>>>> Stashed changes
