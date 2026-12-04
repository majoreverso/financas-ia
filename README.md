# Finanças IA

Controle financeiro pessoal e da casa. Você lança gastos digitando do seu jeito ("almocei 32,50 no pix") e uma IA
separa valor, data, categoria e forma de pagamento para você só conferir e salvar.

Os dados ficam **numa planilha do Google no seu próprio Drive**. Não há servidor nem banco de dados de terceiros.

- **Android:** app nativo (APK)
- **Windows:** programa nativo
- **Navegador:** versão web em https://majoreverso.github.io/financas-ia/

> Projeto de uso pessoal e familiar, em desenvolvimento ativo. Veja o que mudou em cada versão no [CHANGELOG](CHANGELOG.md).

---

## Como funciona

```
 Celular (APK)   Windows   Navegador          Muse / outros apps
        \           |          /                      |
         \          |         /                       |
          v         v        v                        v
     ┌───────────────────────────────────────────────────────┐
     │ Planilha "Finanças IA — Pessoal" (no seu Google Drive) │
     │   Lançamentos · Categorias · Config · Caixa            │
     └───────────────────────────────────────────────────────┘
                              ^
                              |  lê os pedidos da aba "Caixa",
                              |  interpreta com IA e devolve rascunhos
                     Processador de IA (opcional)
```

1. Todos os apps leem e gravam **na mesma planilha**. Por isso o celular e o computador ficam sempre iguais.
2. Lançamentos feitos **à mão** são gravados na hora, sem IA.
3. Pedidos para a IA (texto livre, mensagens de outros apps) entram na aba **Caixa**. Um processador lê, interpreta
   e devolve rascunhos. O lançamento aparece na **Caixa de entrada** do app para você confirmar, editar ou descartar.
4. Nada é lançado sem a sua confirmação.

### Permissões que o app pede ao Google

| Permissão | Para quê |
|---|---|
| `drive.file` | Criar e editar **somente** as planilhas que o próprio app criou ou que você abriu nele. O app **não** vê os outros arquivos do seu Drive. |
| E-mail e perfil | Mostrar quem fez cada lançamento (útil na planilha compartilhada da casa). |

Política de privacidade: https://majoreverso.github.io/financas-ia/privacidade.html

---

## Instalar

Os arquivos ficam na página de **[Releases](https://github.com/majoreverso/financas-ia/releases/latest)**.

### Android
1. No celular, abra a página de Releases e baixe `financas-ia.apk`.
2. Ao abrir o arquivo, permita **instalar apps desta fonte**.
3. O Play Protect pode avisar que o app é desconhecido (ele não está na Play Store): toque em **Instalar mesmo assim**.
4. Abra o **Finanças IA** e toque em **Entrar com Google**.

### Windows
1. Baixe `financas-ia-windows.zip` e extraia numa pasta (ex.: `%LOCALAPPDATA%\Programs\Financas IA`).
2. Abra `financasia.exe`. Se quiser, crie um atalho no Menu Iniciar.
3. **Entrar com Google** abre o navegador só para o login e depois volta para o programa.

### Atualizações
A partir da versão 1.1.0, o app confere sozinho se há versão nova ao abrir e mostra **"Nova versão — Atualizar"**.
- **Android:** baixa e abre o instalador. O Android sempre pede um toque de confirmação para apps fora da Play Store.
- **Windows:** baixa, troca os arquivos e reabre o programa.

Também dá para conferir em **Ajustes → Procurar atualização**.

### Aviso "O Google não verificou este app"
Pode aparecer no primeiro login. É esperado num projeto pessoal que não passou pela verificação comercial do Google.
Toque em **Avançado → Acessar Finanças IA**.

---

## Usar

| Tela | O que faz |
|---|---|
| **Painel** | Caixa de entrada (pedidos da IA esperando confirmação), entradas, saídas e saldo do mês, gastos por categoria. |
| **Extrato** | Todos os lançamentos. Toque num deles para editar ou excluir. |
| **Ajustes** | Conta, status do processador de IA, IA por chave de API, notificações dos bancos (Android) e versão do app. |
| **Lançar** (botão +) | **Ler com IA**: escreva do seu jeito e confira o que a IA entendeu. **Preencher à mão**: tipo, valor, data, descrição, categoria e forma de pagamento. |

Na primeira vez, a versão web cria a planilha "Finanças IA — Pessoal" no seu Drive com categorias e formas de
pagamento iniciais. Você pode editar a planilha diretamente, desde que mantenha os nomes das abas e das colunas.

### Mandar lançamentos de outros apps (Muse, automações)
Qualquer app ou assistente com acesso ao seu Google Planilhas pode **acrescentar uma linha** na aba **Caixa**
preenchendo só estas colunas (as outras ficam vazias):

| Coluna | Valor |
|---|---|
| C `origem` | nome do app, ex.: `muse` |
| D `destino` | `pessoal` (ou `casa`) |
| E `texto` | o texto da notificação ou mensagem, completo |
| G `status` | `fila` |

O processador completa os demais campos, interpreta o texto e o item aparece na Caixa de entrada.

### Ler as notificações dos bancos (Android)
**Ajustes → Notificações dos bancos.** O app guia os passos:
1. **Permitir acesso às notificações** e ativar o Finanças IA.
   No Android 13 ou mais novo, se a opção estiver bloqueada ("configuração restrita"), abra as informações do app,
   toque no menu ⋮ → **Permitir configurações restritas** e volte ao passo 1.
2. **Liberar da economia de bateria**, para o celular não fechar o app em segundo plano.

A partir daí, compras, Pix e transferências de qualquer banco aparecem na Caixa de entrada para você confirmar.
A tela mostra as últimas notificações capturadas e o que aconteceu com cada uma (enviada, repetida, enviada para a IA).

### IA sem depender do computador (chave de API)
**Ajustes → IA por chave de API.** Escolha o provedor, cole a chave, toque em **Buscar modelos**, **Testar** e **Salvar**.

| Provedor | Onde pegar a chave | Custo |
|---|---|---|
| Google Gemini | https://aistudio.google.com → Get API key | tem uso gratuito |
| OpenRouter | https://openrouter.ai → Keys | modelos terminados em `:free` não cobram |

Você escolhe se a chave é usada **só quando o computador estiver desligado** ou **sempre**.

### Processador no computador (opcional)
Quem tiver o processador do computador pode usar a assinatura do Claude ou uma IA local (Ollama), e também
cadastrar uma chave de API pela linha de comando:

```
python worker.py --chave gemini SUA_CHAVE
python worker.py --chave openrouter SUA_CHAVE [modelo]
```

A chave fica só naquele computador (`%LOCALAPPDATA%\FinancasIA\ai.json`).

### Lançamentos repetidos
A mesma compra pode chegar por vários caminhos (notificação do celular, outro app, lançamento à mão). O app compara
**valor** e **horário** e deixa entrar uma vez só. Ao salvar algo com o mesmo valor e a mesma data de um lançamento
que já existe, ele pergunta antes.

---

## Estado atual e próximos passos

Pronto:
- Login com Google no Android, Windows e navegador
- Lançar à mão, editar, excluir
- Lançar por texto com IA, Caixa de entrada com confirmar/descartar
- Atualização automática
- Leitura das notificações dos bancos no Android, com regras para os formatos comuns
- Filtro de lançamentos repetidos
- IA por chave de API (Gemini ou OpenRouter)

Próximos: lançar por foto de recibo, planilha compartilhada da casa (divisão de contas), metas, uso sem internet e
IA rodando dentro do celular.

---

## Segurança

- Nenhuma senha é guardada pelo app. O login é feito pelo próprio Google.
- Chaves de API que você cadastrar ficam **só no seu aparelho**, nunca na planilha nem neste repositório.
- Para revogar o acesso: https://myaccount.google.com/permissions
