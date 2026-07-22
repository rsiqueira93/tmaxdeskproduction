# 11. DevOps, Deploy e Infraestrutura

A infraestrutura e o processo de entrega contínua do **Tmax Desk Enterprise** são otimizados para oferecer alta resiliência, tempo de inicialização acelerado (*fast cold-starts*) e portabilidade absoluta entre nuvens.

---

## 🚀 Plataforma de Hospedagem: Google Cloud Run

O sistema foi arquitetado para ser executado de forma containerizada dentro de contêineres sem estado (*serverless*) sob a infraestrutura do **Google Cloud Run**.

*   **Escalabilidade Automática:** O Cloud Run dimensiona automaticamente o número de instâncias ativas de contêiner de acordo com o volume de requisições HTTPS recebidas, reduzindo a escala a zero instâncias em períodos de ociosidade para otimização de custos operacionais.
*   **Porta Padrão de Escuta:** O servidor Express é configurado estritamente para escutar na porta de contêiner `3000` (`0.0.0.0:3000`), exigida pela camada de roteamento interno e ingress do Cloud Run.
*   **Keep-Alive por SSE:** Para evitar que o timeout padrão de 5 minutos do Cloud Run interrompa as conexões do Server-Sent Events, o backend envia heartbeats a cada 15 segundos, mantendo a conexão ativa de forma indefinida.

---

## 🛠️ Processo de Compilação Multi-Fase (Build Pipeline)

A compilação do sistema em produção é controlada por um pipeline multi-fase otimizado, acionado pelo comando padrão de compilação:

```bash
npm run build
```

Este comando executa duas tarefas distintas em sequência:

### 1. Compilação do Frontend (Vite)
```bash
vite build
```
O compilador Vite varre a árvore de componentes, remove códigos não utilizados, realiza o agrupamento (*bundling*) e a minificação de arquivos TypeScript e CSS. O resultado de saída consiste em ativos estáticos (HTML, JS, CSS, fontes) gravados fisicamente na pasta de distribuição `./dist/`.

### 2. Compilação do Servidor (Esbuild)
```bash
esbuild server.ts --bundle --platform=node --format=cjs --packages=external --sourcemap --outfile=dist/server.cjs
```
O empacotador Esbuild compila o arquivo de entrada do servidor TypeScript em um arquivo de script autônomo formatado em CommonJS (`dist/server.cjs`).
*   **Resolução de ESM/CJS:** Evita conflitos operacionais de importação de módulos e incompatibilidades de caminhos relativos ao gerar um arquivo unificado em formato clássico CJS (`.cjs`).
*   **Instabilidade de Cold-Starts:** Diminui drasticamente a quantidade de acessos físicos a disco para leitura de submódulos de dependências no carregamento inicial do contêiner, reduzindo o tempo de boot para frações de segundo.
*   **Mapeamento de Erros (`sourcemap`):** Mantém a rastreabilidade e geração de relatórios de erros estruturados no console de produção.

### Comando de Inicialização Oficial
Em produção, o contêiner inicializa o portal de suporte executando o comando padrão de produção:
```bash
npm run start
# Executa internamente: node dist/server.cjs
```

---

## 📜 Scripts Auxiliares de Operação (DevOps Scripts)

O portal disponibiliza dois scripts bash otimizados para agilizar atualizações e backups de dados em servidores dedicados Linux:

### 1. Script de Atualização Automatizada (`./update.sh`)
Executa o ciclo completo de atualização de versão da plataforma:
1.  Realiza o pull da versão mais recente a partir do repositório Git de controle de origem.
2.  Instala novas dependências de pacotes do `package.json` de forma limpa.
3.  Executa o pipeline de compilação (`npm run build`).
4.  Aplica migrações pendentes no banco PostgreSQL utilizando o Drizzle Kit.
5.  Reinicializa os serviços do servidor Express para aplicação das mudanças em quente.

### 2. Script de Backup Preventivo (`./backup.sh`)
Garante a segurança e histórico de dados corporativos de suporte:
1.  Efetua o dump estrutural e de dados completo de todas as tabelas do sistema por meio do utilitário nativo do PostgreSQL `pg_dump`.
2.  Compacta o backup gerando arquivos compactados em formato GZIP com carimbo temporal: `backup-{data-hora}.sql.gz`.
3.  Salva uma cópia de segurança física dos arquivos de anexo localizados na pasta `uploads/`.
4.  Executa políticas de retenção preventiva, expurgando de forma automatizada dumps com mais de **30 dias** de existência para conservação de espaço em disco.
