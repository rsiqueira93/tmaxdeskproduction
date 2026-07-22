# 09. Ciclo de Vida do Chamado

O fluxo operacional de gerenciamento de incidentes e requisições de serviço no **Tmax Desk Enterprise** possui regras rígidas de transição de estado, controle de responsabilidades e emissão de alertas integrados para assegurar a conformidade com as regras de atendimento corporativo.

---

## 🔄 Status e Transições de Estado

Cada chamado percorre um ciclo de vida composto por quatro estados lógicos definidos no banco de dados. As transições de status modificam o comportamento do ticket e disparam comunicações eletrônicas automáticas:

```
      ┌──────────────┐
      │     OPEN     │ (Aberto - Criado pelo cliente ou analista)
      └──────┬───────┘
             │ Atribuição de Agente / Início de Atendimento
             ▼
      ┌──────────────┐
      │   PROGRESS   │ (Em atendimento - Analista interagindo)
      └──────┬───────┘
             │ Solução proposta pelo analista
             ▼
      ┌──────────────┐
      │   RESOLVED   │ (Resolvido - Aguardando validação do cliente)
      └──────┬───────┘
             │ Confirmação ou transcurso de prazo de SLA
             ▼
      ┌──────────────┐
      │    CLOSED    │ (Encerrado - Finalizado sem possibilidade de reabertura)
      └──────────────┘
```

### Detalhamento dos Status

1.  **Aberto (`open`):** O chamado foi criado e está posicionado na fila de triagem geral. Ainda não há um agente de suporte associado para resolução do problema. Os clientes podem editar detalhes do ticket neste estágio.
2.  **Em Atendimento (`progress`):** Um analista técnico assumiu o chamado ou foi atribuído a ele por um administrador. O chamado passa a constar na fila pessoal de trabalho do agente.
3.  **Resolvido (`resolved`):** O analista realizou os testes e encaminhou a solução para o cliente. O ticket fica congelado aguardando que o cliente faça a validação da resolução ou solicite esclarecimentos.
4.  **Encerrado (`closed`):** Estágio final do ticket. O cliente confirmou a resolução ou o sistema aplicou o encerramento por transcurso de prazo de ociosidade. Nenhuma mensagem ou resposta adicional pode ser inserida em chamados encerrados.

---

## 🤖 Atribuição Automática e Triagem

Durante o ciclo de vida do ticket, a atribuição de responsáveis técnicos segue regras para otimizar o tempo de resposta:

*   **Autoatribuição Rápida:** Ao visualizar um chamado com status "Aberto" na fila geral, qualquer analista com permissão para a respectiva empresa pode clicar em "Assumir Chamado", associando seu ID ao ticket e alterando o status para "Em Atendimento" instantaneamente.
*   **Encaminhamento Administrativo:** Administradores gerais podem utilizar a interface de edição para delegar o chamado para agentes específicos ou movê-los entre grupos de atendimento.

---

## 📧 Notificações e Modelos de E-mail de Transição

Toda mudança de estado crítica dispara mensagens eletrônicas estruturadas para manter clientes e analistas informados sobre o progresso. Os modelos de e-mail aceitam a injeção de variáveis lógicas parametrizadas em tempo de execução:

| Variável | Conteúdo Substituído no Envio |
| :--- | :--- |
| `{nome}` | Nome do cliente solicitante do chamado. |
| `{ticket}` | ID numérico sequencial do chamado correspondente. |
| `{data}` | Data em formato legível da alteração (`DD/MM/AAAA`). |
| `{hora}` | Horário exato de registro (`HH:MM`). |
| `{assunto}` | Breve título ou descrição do chamado. |
| `{resposta}` | Conteúdo da última resposta ou solução registrada pelo suporte. |

### Fluxos de Comunicação Disparados

1.  **Abertura de Chamado:** Notifica o cliente confirmando o registro com sucesso e envia alertas para a equipe de agentes vinculados ao grupo de atendimento da categoria correspondente.
2.  **Início de Atendimento:** O cliente recebe uma notificação informando o nome e e-mail do analista de suporte que assumiu o chamado, indicando que o atendimento foi iniciado.
3.  **Nova Resposta Registrada:** Envia o conteúdo bruto da mensagem digitada pelo analista no corpo do e-mail do cliente, permitindo que o cliente responda diretamente acessando o portal de chamados.
4.  **Resolução de Chamado:** Envia uma mensagem personalizada com instruções de encerramento, permitindo que o cliente acione o botão de validação ou conteste a resolução em caso de persistência de falhas técnicas.
