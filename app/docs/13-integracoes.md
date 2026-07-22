# 13. Integrações e Notificações Externas

O **Tmax Desk Enterprise** possui um sistema robusto e modularizado de notificações externas e comunicações automatizadas, permitindo que as equipes de suporte e os clientes sejam atualizados de forma dinâmica através de múltiplos canais de comunicação.

---

## 📧 Integração de E-mail (Nodemailer SMTP / Ethereal)

O canal primário de notificação corporativa é o envio de e-mails, integrado por meio da biblioteca **Nodemailer**.

*   **Autenticação e Entrega:** Suporta as especificações de transporte padrão do mercado SMTP, com autenticação TLS/SSL sobre conexões seguras.
*   **Tratamento de Falhas (Error Resilience):** O disparo de e-mails em lote é executado de forma assíncrona, capturando e registrando falhas operacionais em blocos `try/catch` no console sem que uma falha na entrega de e-mail interrompa ou cancele a transação principal de banco de dados do chamado técnico.
*   **Envio Fallback para Desenvolvimento/Homologação:** Quando executado fora do ambiente de produção (ou se as credenciais de e-mail estiverem ausentes), o sistema utiliza o simulador de caixa de correio **Ethereal Email** de forma automática. O link exclusivo de visualização do e-mail disparado é exposto no log do console, ideal para validações rápidas sem envio real.

---

## 💬 Integração com Microsoft Teams (Incoming Webhooks)

Para agilizar o tempo de resposta técnica interno, o sistema integra-se de forma nativa com canais de comunicação corporativa do **Microsoft Teams** por meio de **Incoming Webhooks**.

*   **Configuração de Endpoints:** Administradores podem cadastrar URLs de webhook fornecidas pelo Teams diretamente no painel de configurações de canais de notificação.
*   **Envio de Cartões Adaptáveis (Actionable Message Cards):** Quando um novo chamado é criado, o `notificationService` dispara uma requisição POST enviando um payload formatado em JSON estruturando cartões visuais interativos ricos no canal do Teams:
    *   *Tema Visual de Destaque:* Cor de realce com base na prioridade do chamado (Vermelho para Urgente, Laranja para Alto, Cinza para Normal/Baixo).
    *   *Informações Chave:* Exibe o número sequencial do ticket, título, cliente solicitante, empresa afetada e descrição textual resumida.
    *   *Botões de Ação Direta:* Inclui links físicos acionáveis que direcionam o analista de suporte diretamente para a tela de atendimento do chamado correspondente no portal.

### Exemplo de Payload de Cartão do Microsoft Teams
```json
{
  "@type": "MessageCard",
  "@context": "http://schema.org/extensions",
  "themeColor": "f97316",
  "summary": "Novo Chamado Registrado no HelpDesk",
  "sections": [{
    "activityTitle": "🎫 Chamado #104 Criado",
    "activitySubtitle": "Empresa: Filtros Brasil | Categoria: E-mails/Problema",
    "facts": [
      { "name": "Solicitante", "value": "João Silva" },
      { "name": "Prioridade", "value": "Normal" }
    ],
    "text": "Não estou conseguindo enviar e-mails para domínios externos a partir do Outlook."
  }]
}
```

---

## 📱 Integração com WhatsApp (API de Mensageria)

O sistema suporta opcionalmente um canal integrado de envio de mensagens curtas automáticas de texto via **API do WhatsApp** para notificar clientes sobre a abertura de chamados ou envio de respostas do analista:

*   **Consumo de Provedor Externo:** O `notificationService` possui ganchos parametrizados para realizar requisições REST externas (via `axios` ou `fetch` nativo) enviando payloads JSON contendo o número telefônico sanitizado do contato de cliente e o texto formatado da notificação corporativa.
*   **Padrão de Disparos:** Envia mensagens transacionais diretas sinalizando a criação do chamado, identificando o número de protocolo do chamado e informando o canal oficial para acompanhamento e interação direta.
*   **Tratamento de Contatos de WhatsApp:** O cadastro do telefone do contato é sanitizado pelo script backend, removendo formatações e adicionando o código de país padrão do Brasil (`55`) e o dígito correspondente para garantir conformidade de entrega de mensagens de texto na rede móvel.
