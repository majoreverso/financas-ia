# Histórico de versões

Formato: o que mudou para quem usa. A versão mais nova fica no topo.

## 1.4.1 (04/12/2026) — Android
- Convidar para a Casa: quando o Google recusa o compartilhamento feito pelo app, o app inclui a pessoa nos moradores,
  guia o compartilhamento pelo botão Compartilhar do Google Planilhas e copia um link pronto para mandar a ela.

## 1.4.0 (04/12/2026) — Android
- **Primeiro acesso guiado**: depois do login, o app cria a sua planilha sozinho e mostra um passo a passo para
  liberar a leitura das notificações, a bateria, ligar a IA e entrar (ou criar) a Casa. Já sai registrando.
- **Casa no app** (seletor 👤 Minhas | 🏠 Casa no topo): quem deve a quem, registrar acerto, total do mês e a sua
  parte, contas fixas com "Lançar", divisão igual, por % ou por R$, e convites por e-mail. Mesma planilha da versão web.
- **Entrar numa Casa pelo app**: o botão "Recebi um convite" abre uma página guiada de 3 passos (entrar, escolher a
  planilha, voltar ao app). O app percebe sozinho quando você volta. A parte pessoal de cada um continua separada.
- **Conversa da Casa**: mensagens rápidas entre os moradores na Caixa de entrada.
- **A IA lança tudo direto** no extrato, inclusive o que você escreve em "Ler com IA". A Caixa de entrada virou um
  **registro** do que entrou, do que ficou repetido e do que deu erro.
- **Extrato** mostra a forma de pagamento (⚡ Pix, 💳 Crédito…) e o banco (cartão ou app que avisou).
- **Painel**: tocar em Entrou, Saiu, Saldo ou numa categoria abre só aqueles lançamentos.
- **Visual novo e temas**: em Ajustes → Aparência, escolha Claro, Escuro ou Automático e a cor do app (Verde, Azul,
  Roxo, Coral ou Grafite). Cartões de crédito com cara de cartão, Painel com o saldo em destaque e estados vazios mais
  simpáticos.
- **Ícone novo**: barras subindo com o brilho da IA.
- Esta versão foi publicada só para Android; o programa do Windows continua na 1.3.0.

## 1.3.0 (04/12/2026)
- **Cartões de crédito** (nova aba Cartões): nome, final, limite, dia de fechamento e de vencimento. Cada cartão mostra a
  fatura atual, a fatura fechada a pagar, o vencimento e o limite disponível; tocando, dá para navegar pelas faturas.
- **Compras parceladas**: ao lançar no crédito, escolha o cartão e em quantas vezes. Cada parcela vira um lançamento,
  uma por mês. Notificações e mensagens com "em 3x" ou "final 1234" já chegam no cartão e nas parcelas certas.
- **Direto no extrato**: notificações dos bancos e mensagens de outros apps (ex.: Muse) são lançadas sem pedir
  confirmação. Dá para desligar em Ajustes → Lançar direto no extrato. O que você escreve em "Ler com IA" continua
  aparecendo para conferir.
- **Sem depender do computador**: a IA por chave de API passa a ser usada sempre por padrão, e o app cria a planilha
  "Finanças IA — Pessoal" na primeira vez (antes era preciso abrir a versão web).
- Notificação sem histórico do estabelecimento recebe uma categoria pelas palavras mais comuns (mercado, farmácia,
  posto, streaming…), em vez de ficar sem categoria.
- Compra aprovada com aviso de pontos não é mais ignorada.

## 1.2.1 (04/12/2026)
- **Caixa de entrada virou um botão** no topo da tela (ícone de bandeja com o número de itens esperando), que abre
  numa tela própria. O Painel ficou só com o resumo do mês.
- Correção: mensagens vindas de outros apps (ex.: Muse) ficavam presas em "processando" quando a IA do celular as lia,
  e uma linha extra aparecia na planilha. Itens parados há mais de 3 minutos voltam sozinhos para a fila.
- Forma de pagamento: gasto que não é Pix (nem débito ou boleto escrito na mensagem) passa a vir como
  **Cartão de Crédito**. Dá para trocar no app ao conferir.
- A IA passa a reconhecer compras aprovadas que vêm com aviso de cashback ou pontos (antes eram tratadas como propaganda).

## 1.2.0 (03/12/2026)
- **Android lê as notificações dos bancos** (Ajustes → Notificações dos bancos). Funciona com qualquer banco ou app
  de pagamento: reconhece compra, Pix, transferência e pagamento, e ignora saldo, fatura, códigos e propaganda.
  Mesmo com o app fechado, a transação vai para a Caixa de entrada; sem internet, fica guardada e sobe depois.
- **Regras prontas** para os formatos comuns (Banco do Brasil, Nubank, Mercado Pago, Itaú, Bradesco): o lançamento já
  chega preenchido, sem precisar de IA. A categoria é aprendida com o histórico (o mesmo estabelecimento recebe a
  categoria que você usou antes).
- **Filtro de repetidos**: a mesma compra vinda da notificação, de outro app (ex.: Muse) ou lançada à mão entra uma
  vez só (mesmo valor e horário próximo). Ao salvar algo com mesmo valor e data de um lançamento existente, o app pergunta.
- **IA por chave de API** (Ajustes → IA por chave de API): Google Gemini (tem uso gratuito) ou OpenRouter (tem modelos
  gratuitos). Com ela, o celular e o Windows leem a Caixa sem depender do computador ligado. A chave fica só no aparelho.
- Processador do computador: comando `--chave gemini|openrouter CHAVE` e uso da chave como reserva quando o Claude falha.
- Quando o modelo de IA escolhido está sobrecarregado, o app tenta outro automaticamente.

## 1.1.0 (03/12/2026)
- **Atualização automática**: o app avisa quando há versão nova e instala com um toque (Android) ou sozinho (Windows).
- **Ajustes** mostra a versão instalada e tem o botão "Procurar atualização".
- Correção: o botão **Descartar** da Caixa de entrada não funcionava em itens repetidos ou enviados por outros
  apps sem identificador; cada clique criava uma linha nova na planilha.
- Avisos de erro na Caixa de entrada passam a aparecer na tela, em vez de falhar em silêncio.

## 1.0.0 (03/12/2026)
- **Apps nativos** para Android e Windows (antes só havia a versão web).
- Login com Google nativo: no Android pelo seletor de contas do sistema; no Windows pelo navegador, só para entrar.
- **Painel**: entradas, saídas e saldo do mês, gastos por categoria.
- **Extrato** com todos os lançamentos; toque para editar ou excluir.
- **Lançar**: com IA (texto livre) ou à mão.
- **Caixa de entrada**: pedidos da IA e de outros apps esperando confirmação.

## Versão web (antes da 1.0.0)
- App web instalável que guarda os dados em Planilhas Google no Drive de cada pessoa.
- Planilha da casa compartilhada entre os moradores, com divisão de contas e contas fixas.
- Integração com outros apps (ex.: o assistente Muse) pela aba Caixa da planilha.
- Página inicial e política de privacidade públicas para a tela de login do Google.
