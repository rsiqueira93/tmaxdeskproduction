# 12. Segurança e Hardening

O **Tmax Desk Enterprise** é protegido por múltiplas camadas de defesas técnicas e práticas recomendadas de segurança da informação, mitigando as principais vulnerabilidades descritas no catálogo de riscos **OWASP Top 10**.

---

## 🛡️ Proteção de APIs e Cabeçalhos: Helmet e Rate Limit

O servidor Express utiliza middlewares dedicados para blindar os endpoints contra acessos maliciosos e abusos de tráfego:

### 1. Hardening de Cabeçalhos HTTP (`helmet`)
O middleware **Helmet.js** configura cabeçalhos de segurança essenciais no cabeçalho das respostas HTTP de todos os endpoints para proteger o navegador e a sessão dos usuários:
*   `X-Frame-Options: SAMEORIGIN`: Impede que o portal de chamados seja renderizado dentro de frames ou iframes de sites de terceiros, neutralizando ataques de sequestro de clique (*Clickjacking*).
*   `X-Content-Type-Options: nosniff`: Bloqueia o farejamento de tipos de mídia do navegador (*Mime Sniffing*), forçando a execução estrita de estilos e scripts declarados.
*   `Content-Security-Policy (CSP)`: Controla as fontes permitidas de carregamento de scripts, folhas de estilo e recursos de mídia corporativos, bloqueando injeções arbitrárias de código.

### 2. Prevenção de Ataques de Força Bruta (`express-rate-limit`)
As rotas críticas de login (`/api/auth/login` e `/api/auth/admin-login`) e de redefinição de senhas são monitoradas por regras rígidas de limitação de taxa de requisições:
*   **Janela de Monitoramento:** Restringe o número de tentativas consecutivas de requisição por IP de origem dentro de um intervalo de tempo estabelecido (ex: no máximo 15 tentativas a cada 15 minutos).
*   **Bloqueio Automático:** Bloqueia acessos subsequentes do IP infrator devolvendo o status de erro HTTP `429 Too Many Requests` caso o limite seja excedido, mitigando de forma ativa ataques automatizados de adivinhação de senhas por força bruta e escaneamento de portas.

---

## 🔍 Prevenção contra Ataques Estruturais (XSS, SQL Injection e CSRF)

### 1. Blindagem contra SQL Injection (SQLi)
O sistema não monta comandos SQL a partir de concatenações de strings de texto enviadas pelos usuários. Toda interação de escrita e consulta ao banco de dados relacional é feita por meio de declarações preparadas e consultas parametrizadas fornecidas nativamente pelo **Drizzle ORM**. O driver de conexão PostgreSQL do Node.js isola os valores de entrada de dados, tratando-os como dados literais e desarmando qualquer tentativa de injeção de comandos SQL maliciosos nas caixas de texto.

### 2. Prevenção contra Scripting entre Sites (XSS)
Qualquer entrada de texto oriunda de campos de preenchimento livre de chamados, comentários ou cadastros é rigorosamente sanitizada e codificada antes de ser apresentada visualmente no navegador do usuário.
*   **Frontend Sanitization:** O frontend utiliza a função dedicada `escapeHtml()` para converter caracteres especiais de controle em suas representações lógicas inofensivas de entidades HTML:

```typescript
function escapeHtml(str: any): string {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
```

*   **Renderização Reativa Segura:** A manipulação dinâmica do DOM evita o uso de atribuições brutas de strings HTML (`innerHTML`) para conteúdos recebidos dos usuários, dando preferência estrita ao preenchimento de nós de texto seguros (`innerText` ou `textContent`).

---

## 🔑 Ocultação de Chaves de API e Segredos (*Secret Hiding*)

*   **Isolamento de Segredos de Servidor:** Chaves confidenciais de sistemas de terceiros, como credenciais de SMTP e senhas de banco de dados, são configuradas exclusivamente no ambiente do servidor por meio de variáveis de ambiente (`.env`).
*   **Bloqueio de Variáveis Client-side:** Nenhuma variável de ambiente de backend é prefixada com a nomenclatura `VITE_`. Isso garante que elas nunca sejam compiladas ou expostas no código JavaScript que trafega até o navegador do cliente, mantendo as chaves de API ocultas no servidor.
*   **Serviço de Proxy Seguro:** Todas as interações que requerem comunicação com serviços externos de entrega de mensagens ou webhooks de terceiros são executadas por meio de requisições proxy internas do backend, ocultando endpoints e tokens de segurança de terceiros do console do navegador do usuário final.
