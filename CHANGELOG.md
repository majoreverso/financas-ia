# Histórico de versões

Formato: o que mudou para quem usa. A versão mais nova fica no topo.

## 1.2.0 (em desenvolvimento)
- Android: leitura das notificações dos apps de banco e pagamento, com envio automático das transações para a Caixa.
- Regras para os formatos mais comuns de Banco do Brasil, Nubank, Mercado Pago, Itaú e Bradesco.
- Filtro de lançamentos repetidos entre celular, computador e outros apps.
- IA por chave de API (OpenRouter ou Google Gemini), configurável nos Ajustes.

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
