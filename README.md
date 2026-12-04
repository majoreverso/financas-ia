<div align="center">

<img src="icon-512.png" alt="Ícone do Finanças IA" width="112" height="112">

# Finanças IA

**Controle financeiro pessoal e da casa: escreva o gasto do seu jeito e a IA organiza para você só conferir.**

[![Última versão](https://img.shields.io/github/v/release/majoreverso/financas-ia?label=vers%C3%A3o&color=0f7a5a)](https://github.com/majoreverso/financas-ia/releases/latest)
[![Abrir no navegador](https://img.shields.io/badge/abrir-no%20navegador-0f7a5a?logo=googlechrome&logoColor=white)](https://majoreverso.github.io/financas-ia/)
[![Issues abertas](https://img.shields.io/github/issues/majoreverso/financas-ia?label=issues)](https://github.com/majoreverso/financas-ia/issues)
[![Último commit](https://img.shields.io/github/last-commit/majoreverso/financas-ia?label=atualizado)](https://github.com/majoreverso/financas-ia/commits/main)

![Android](https://img.shields.io/badge/Android-app%20nativo-3DDC84?logo=android&logoColor=white)
![Windows](https://img.shields.io/badge/Windows-programa-0078D6?logo=windows&logoColor=white)
![PWA](https://img.shields.io/badge/Web-PWA-5A0FC8?logo=pwa&logoColor=white)
![Flutter](https://img.shields.io/badge/Flutter-Dart-02569B?logo=flutter&logoColor=white)
![Google Sheets](https://img.shields.io/badge/dados-Google%20Planilhas-34A853?logo=googlesheets&logoColor=white)

[**Baixar**](https://github.com/majoreverso/financas-ia/releases/latest) ·
[**Usar no navegador**](https://majoreverso.github.io/financas-ia/) ·
[Novidades](CHANGELOG.md) ·
[Roadmap](#roadmap) · [Quadro](https://github.com/users/majoreverso/projects/1) ·
[Privacidade](https://majoreverso.github.io/financas-ia/privacidade.html)

</div>

---

Você digita *"almocei 32,50 no pix"* e o app separa **valor, data, categoria e forma de pagamento**. Os dados ficam
numa **planilha do Google no seu próprio Drive**: sem servidor e sem banco de dados de terceiros. Nada é lançado sem a
sua confirmação.

> Projeto de uso pessoal e familiar, em desenvolvimento ativo. Veja o que mudou em cada versão no [CHANGELOG](CHANGELOG.md).

## Sumário

- [Funcionalidades](#funcionalidades)
- [Como usar](#como-usar)
- [Como funciona](#como-funciona)
- [Guia rápido das telas](#guia-rápido-das-telas)
- [Roadmap](#roadmap)
- [Como acompanhar e contribuir](#como-acompanhar-e-contribuir)
- [Privacidade](#privacidade)

## Funcionalidades

| | Recurso | Android / Windows | Navegador |
|---|---|:---:|:---:|
| ✍️ | **Lançar por texto com IA** — escreva do seu jeito e a IA lança no extrato | ✅ | ✅ |
| 🧾 | **Lançar à mão** — tipo, valor, data, descrição, categoria e forma de pagamento | ✅ | ✅ |
| 📥 | **Caixa de entrada** (ícone no topo) — pedidos da IA esperando você confirmar, editar ou descartar | ✅ | ✅ |
| 💳 | **Cartões de crédito** — fatura atual, vencimento, limite disponível e compras parceladas | ✅ | — |
| 📊 | **Painel** — entradas, saídas e saldo do mês, gastos por categoria | ✅ | ✅ |
| 📜 | **Extrato** — todos os lançamentos; toque para editar ou excluir | ✅ | ✅ |
| 🔔 | **Notificações dos bancos** — compras, Pix e transferências entram direto no extrato (ou na Caixa de entrada, se preferir) | Android | — |
| 🔁 | **Filtro de repetidos** — a mesma compra vinda de vários caminhos entra uma vez só | ✅ | — |
| 🔑 | **IA por chave de API** (Google Gemini ou OpenRouter): o app funciona sozinho, sem computador | ✅ | — |
| ⬆️ | **Atualização automática** — avisa quando há versão nova e instala | ✅ | — |
| 📷 | **Lançar por foto** de recibo e pelo "Compartilhar" do celular | [em breve](https://github.com/majoreverso/financas-ia/issues/37) | ✅ |
| 🎯 | **Metas** mensais por categoria e meta de economia do ano | [em breve](https://github.com/majoreverso/financas-ia/issues/38) | ✅ |
| 🏠 | **Planilha da Casa** compartilhada: divisão de contas, contas fixas e acertos entre moradores | ✅ | ✅ |
| 💬 | **Conversa da Casa** — recados rápidos entre os moradores | ✅ | — |
| 🧭 | **Primeiro acesso guiado** — permissões, IA e Casa num passo a passo | ✅ | — |
| 🎨 | **Temas** — claro, escuro ou automático, em cinco cores | ✅ | — |
| 🔗 | **Integração com outros apps** (assistentes, automações) pela aba *Caixa* da planilha | ✅ | ✅ |

## Como usar

Os instaladores ficam na página de **[Releases](https://github.com/majoreverso/financas-ia/releases/latest)**.

<details open>
<summary><b>🤖 Android</b></summary>

1. No celular, abra a página de Releases e baixe `financas-ia.apk`.
2. Ao abrir o arquivo, permita **instalar apps desta fonte**.
3. O Play Protect pode avisar que o app é desconhecido (ele não está na Play Store): toque em **Instalar mesmo assim**.
4. Abra o **Finanças IA** e toque em **Entrar com Google**. Na primeira vez, o app cria a sua planilha e mostra um
   passo a passo para liberar as notificações, ligar a IA e criar ou entrar numa Casa.
5. **Recebeu convite para uma Casa?** Toque em **Recebi um convite**: abre uma página com 3 passos (entrar com a sua
   conta, escolher a planilha da Casa, voltar ao app). O Google exige essa escolha uma única vez.

</details>

<details open>
<summary><b>🪟 Windows</b></summary>

1. Baixe `financas-ia-windows.zip` e extraia numa pasta.
2. Abra `financasia.exe`. Se quiser, crie um atalho no Menu Iniciar.
3. **Entrar com Google** abre o navegador só para o login e depois volta para o programa.

</details>

<details open>
<summary><b>🌐 Navegador</b></summary>

1. Acesse **https://majoreverso.github.io/financas-ia/** e entre com sua conta Google.
2. Na primeira vez, o app cria a planilha *"Finanças IA — Pessoal"* no seu Drive, com categorias e formas de pagamento iniciais.
3. Para usar como app, escolha **Instalar** / **Adicionar à tela inicial** no menu do navegador.

</details>

**Atualizações.** A partir da versão 1.1.0, o app confere sozinho se há versão nova ao abrir e mostra
**"Nova versão — Atualizar"**. No Android, o sistema pede um toque de confirmação (apps fora da Play Store); no Windows,
o programa troca os arquivos e reabre. Também dá para conferir em **Ajustes → Procurar atualização**.

**Aviso "O Google não verificou este app".** Pode aparecer no primeiro login: é esperado num projeto pessoal que não
passou pela verificação comercial do Google. Toque em **Avançado → Acessar Finanças IA**.

## Como funciona

```mermaid
flowchart TB
    A["📱 Android"] --> P
    W["🪟 Windows"] --> P
    N["🌐 Navegador"] --> P
    O["🔗 Outros apps<br/>(assistentes, automações)"] -->|"linha na aba Caixa"| P
    P[("📗 Planilha no seu Google Drive<br/>Lançamentos · Categorias · Config · Caixa")]
    P <-->|"lê pedidos e devolve rascunhos"| IA["🧠 IA<br/>(Claude, Gemini, OpenRouter ou Ollama local)"]
```

1. Todos os apps leem e gravam **na mesma planilha**, por isso celular e computador ficam iguais.
2. Lançamentos feitos **à mão** são gravados na hora, sem IA.
3. Notificações dos bancos e mensagens de outros apps entram **direto no extrato** (dá para desligar em Ajustes e
   conferir uma a uma). O que você escreve em **Ler com IA** volta como rascunho para você conferir antes de salvar.
4. A IA pode ser um **provedor por chave de API** (Google Gemini, OpenRouter) configurado no próprio app, que funciona
   **sem computador nenhum**, ou um **processador opcional no computador** que usa o Claude ou uma IA local com **Ollama**.
5. Notificações de bancos em formatos comuns já chegam preenchidas por regras, sem precisar de IA, e a categoria é
   aprendida com o seu histórico.

### Mandar lançamentos de outros apps

Qualquer app ou assistente com acesso ao seu Google Planilhas pode **acrescentar uma linha** na aba **Caixa**,
preenchendo só estas colunas (as outras ficam vazias):

| Coluna | Valor |
|---|---|
| C `origem` | nome do app, ex.: `muse` |
| D `destino` | `pessoal` (ou `casa`) |
| E `texto` | o texto da notificação ou mensagem, completo |
| G `status` | `fila` |

O item é interpretado e entra direto no extrato (ou na Caixa de entrada, se "Lançar direto no extrato" estiver desligado).

### Tecnologias

| Parte | Tecnologia |
|---|---|
| Apps Android e Windows | Flutter (Dart), com leitor de notificações nativo em Kotlin no Android |
| Versão web | PWA em JavaScript puro, instalável e com fila para quando a conexão cai |
| Dados | Google Planilhas (API do Sheets) no Drive de cada pessoa |
| IA | Claude, Google Gemini, OpenRouter ou Ollama (local) |

## Guia rápido das telas

| Tela | O que faz |
|---|---|
| **Painel** | Entradas, saídas e saldo do mês, gastos por categoria. A Caixa de entrada fica no ícone 📥 do topo. |
| **Extrato** | Todos os lançamentos, com cartão e parcela. Toque num deles para editar ou excluir. |
| **Cartões** | Fatura atual e fechada, vencimento e limite disponível de cada cartão. Toque para ver as compras de cada fatura. |
| **Lançar** (botão +) | **Ler com IA**: escreva do seu jeito e confira. **Preencher à mão**: todos os campos. |
| **Ajustes** | Conta, lançar direto no extrato, IA por chave de API, notificações dos bancos (Android) e versão do app. |

<details>
<summary><b>🔔 Ler as notificações dos bancos (Android)</b></summary>

Em **Ajustes → Notificações dos bancos**, o app guia os passos:

1. **Permitir acesso às notificações** e ativar o Finanças IA. No Android 13 ou mais novo, se a opção estiver
   bloqueada ("configuração restrita"), abra as informações do app, toque no menu ⋮ → **Permitir configurações
   restritas** e volte ao passo 1.
2. **Liberar da economia de bateria**, para o celular não fechar o app em segundo plano.

A partir daí, compras, Pix e transferências de qualquer banco entram direto no extrato. Gasto que não é Pix vem como
**Cartão de Crédito** (débito e boleto só quando a notificação diz); se a notificação mostra "final 1234" ou "em 3x", o
lançamento já vai para o cartão certo e é dividido nas parcelas. A tela mostra as últimas notificações capturadas e o
que aconteceu com cada uma.

</details>

<details>
<summary><b>🔑 IA sem depender do computador (chave de API)</b></summary>

Em **Ajustes → IA por chave de API**, escolha o provedor, cole a sua chave, toque em **Buscar modelos**, **Testar** e
**Salvar**. Por padrão ela é usada **sempre** (o app não depende do computador); dá para trocar para "só quando o
computador estiver desligado".

| Provedor | Onde conseguir | Custo |
|---|---|---|
| Google Gemini | [Google AI Studio](https://aistudio.google.com) | tem uso gratuito |
| OpenRouter | [openrouter.ai](https://openrouter.ai) | modelos terminados em `:free` não cobram |

</details>

<details>
<summary><b>💳 Cartões de crédito e parcelas</b></summary>

Na aba **Cartões**, toque em **Adicionar cartão** e informe nome, final (4 dígitos), limite, dia do fechamento e dia do
vencimento. Ao lançar no crédito, escolha o cartão e em quantas vezes:

- A compra parcelada vira **um lançamento por parcela**, uma por mês (os centavos que sobram vão na última).
- Compra feita **no dia do fechamento ou depois** entra na fatura seguinte.
- **Limite disponível** = limite − tudo o que ainda não venceu (inclui parcelas futuras). Fatura vencida conta como paga.
- Os cartões ficam na aba **Cartões** da planilha; o app cria a aba e as colunas novas sozinho em planilhas antigas.

</details>

<details>
<summary><b>🔁 Lançamentos repetidos</b></summary>

A mesma compra pode chegar por vários caminhos (notificação do celular, outro app, lançamento à mão). O app compara
**valor** e **horário** e deixa entrar uma vez só. Ao salvar algo com o mesmo valor e a mesma data de um lançamento
que já existe, ele pergunta antes.

</details>

## Roadmap

O andamento fica no **[quadro Finanças IA — Roadmap](https://github.com/users/majoreverso/projects/1)** (A fazer → Em andamento → Feito), e o trabalho está agrupado em **[milestones](https://github.com/majoreverso/financas-ia/milestones)**:

| Marco | Foco |
|---|---|
| 🚨 [Correções críticas de dados](https://github.com/majoreverso/financas-ia/milestone/1) | Nada de lançamento perdido, duplicado ou com valor errado. |
| 🔄 [Confiabilidade e sincronização](https://github.com/majoreverso/financas-ia/milestone/2) | Uso sem internet, sincronização entre aparelhos, atualizações e desempenho. |
| 📱 [App nativo — funcionalidades](https://github.com/majoreverso/financas-ia/milestone/3) | Planilha da Casa, Extrato com filtros, foto, metas, IA no aparelho e instalador para Windows. |
| 🧪 [Qualidade: testes, CI e documentação](https://github.com/majoreverso/financas-ia/milestone/4) | Testes automatizados, integração contínua, releases reproduzíveis e documentação. |
| ♿ [Acessibilidade e UX](https://github.com/majoreverso/financas-ia/milestone/5) | Leitores de tela, mensagens de erro claras e ajustes de uso. |

Já pronto: login com Google nos três ambientes, lançar à mão e por IA, Caixa de entrada, atualização automática,
leitura das notificações dos bancos direto no extrato, filtro de repetidos, IA por chave de API e cartões de crédito
com fatura e parcelas. Detalhes no [CHANGELOG](CHANGELOG.md).

## Como acompanhar e contribuir

- 📋 **[Issues abertas](https://github.com/majoreverso/financas-ia/issues)** — filtre por
  [prioridade alta](https://github.com/majoreverso/financas-ia/issues?q=is%3Aopen+label%3A%22prioridade%3A+alta%22),
  [bugs](https://github.com/majoreverso/financas-ia/issues?q=is%3Aopen+label%3Abug) ou
  [melhorias](https://github.com/majoreverso/financas-ia/issues?q=is%3Aopen+label%3Amelhoria).
- 🐞 Encontrou um problema? [Relate aqui](https://github.com/majoreverso/financas-ia/issues/new/choose).
- 💡 Tem uma ideia? [Sugira uma melhoria](https://github.com/majoreverso/financas-ia/issues/new/choose).
- 📦 Versões publicadas: [Releases](https://github.com/majoreverso/financas-ia/releases).

Ao abrir uma issue, use valores de exemplo: não cole dados financeiros reais nem informações pessoais.

## Privacidade

- Seus lançamentos ficam **numa planilha no seu próprio Google Drive**. Não há servidor nem banco de dados de terceiros.
- O app pede ao Google acesso **só às planilhas que ele mesmo criou ou que você abriu nele** — não vê os outros
  arquivos do seu Drive.
- O login é feito na tela do próprio Google.
- Você pode revogar o acesso a qualquer momento em [myaccount.google.com/permissions](https://myaccount.google.com/permissions).

Leia a **[política de privacidade](https://majoreverso.github.io/financas-ia/privacidade.html)** completa.

---

<div align="center">
<sub>Feito com Flutter, Google Planilhas e IA · <a href="https://majoreverso.github.io/financas-ia/">majoreverso.github.io/financas-ia</a></sub>
</div>
