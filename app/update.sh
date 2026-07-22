#!/bin/bash

set -e

echo "==============================="
echo "Atualizando Tmax Desk Enterprise"
echo "==============================="

# Validar se está sendo executado na raiz do projeto
if [ ! -f "package.json" ]; then
  echo "ERRO: Este script deve ser executado na raiz do projeto (onde o arquivo package.json está localizado)!"
  exit 1
fi

echo "Backup do .env..."
if [ -f ".env" ]; then
  cp .env .env.backup
  echo "Backup do arquivo .env realizado em .env.backup com sucesso."
else
  echo "Aviso: Arquivo .env não encontrado. Prosseguindo sem backup."
fi

echo "Atualizando repositório..."
if [ -d ".git" ]; then
  git pull
else
  echo "Aviso: Repositório Git não detectado. Pulando git pull."
fi

echo "Instalando dependências..."
npm install

echo "Executando migrations..."
npm run migrate

echo "Executando seed..."
npm run seed

echo "Gerando build..."
npm run build

echo "Reiniciando serviço..."
if command -v systemctl >/dev/null 2>&1; then
  if command -v sudo >/dev/null 2>&1; then
    sudo systemctl restart tmaxdesk
    echo "Validando serviço..."
    sudo systemctl --no-pager --full status tmaxdesk
  else
    systemctl restart tmaxdesk
    echo "Validando serviço..."
    systemctl --no-pager --full status tmaxdesk
  fi
else
  echo "Aviso: systemctl não encontrado. Pulando reinicialização do serviço."
fi

echo ""
echo "=================================="
echo "Atualização concluída com sucesso!"
echo "=================================="
