# SGST Acidentes · versão desktop 2.0

Site do **SGST Acidentes** para computador e notebook, com a identidade **SG SST**. Ele traz:

- menu lateral, cabeçalho com pesquisa e notificações
- tabela de ocorrências com ordenação, filtros, paginação e exportação
- formulário em colunas, com índice das seções
- detalhe da ocorrência com painel lateral e histórico
- atalhos de teclado

**Os dados e as regras são os mesmos do app.** O núcleo (`site/js/sgst-core.js`) é uma cópia exata do script do SGST - Acidentes 1.5.0. Isso inclui o banco no navegador, os campos, a numeração, os cálculos de custo, o PDF, o backup e a sincronização com o Firebase. A interface desktop só usa as funções dele, sem gravar nada por conta própria. No celular e no tablet (telas abaixo de 1024 px), o site mantém o layout do app de hoje.

---

## 1. O que tem na pasta

```
site/                  ← o que vai para a internet (é o site pronto)
  index.html
  css/sgst-base.css    ← CSS do app original, sem alteração
  css/desktop.css      ← identidade SG SST e layout de computador
  js/sgst-core.js      ← núcleo do app original, sem alteração
  js/desktop.js        ← interface desktop
  assets/logo-sgst-acidentes.svg
  sw.js, manifest.webmanifest   ← abrir sem internet e "instalar" no Chrome/Edge
  config.example.js    ← modelo do config.js (Firebase)
original/index.html    ← o app original, guardado sem nenhuma alteração
src/                   ← arquivos-fonte da interface desktop
tools/build.py         ← monta a pasta site/ a partir do original
tests/                 ← testes automáticos, capturas de tela e arquivos gerados
RELATORIO-TESTES.md    ← resultado dos testes
```

## 2. Publicar o site (GitHub Pages, pelo navegador)

Faça do mesmo jeito que você publicou o SGST EPI. Não precisa instalar nada.

1. **Separe o `config.js`.** É o **mesmo arquivo** do site do SGST Documentos, com a configuração do Firebase. Copie de lá. Se não tiver, faça uma cópia do `config.example.js`, renomeie para `config.js` e cole a configuração do app da Web (Firebase › Configurações do projeto › Seus apps).
2. **Abra o repositório do site do SGST Acidentes no GitHub.** Se ainda não existir, crie um em *New repository* (por exemplo `sgst-acidentes`, público).
   - Se o site já existe, use o **mesmo repositório**. O endereço continua igual e os computadores que já usam o site mantêm os dados guardados.
3. Clique em **Add file › Upload files** e arraste **todo o conteúdo da pasta `site/`**: o `index.html` e as pastas `css`, `js` e `assets`, mais `sw.js`, `manifest.webmanifest` e `.nojekyll`. Junte o seu `config.js`.
   - Arraste o **conteúdo** da pasta, e não a pasta `site` em si. O `index.html` precisa ficar na raiz do repositório.
   - O `.nojekyll` começa com ponto e pode ficar escondido no Windows. Se não aparecer, pode deixar sem ele.
4. Clique em **Commit changes**.
5. Vá em **Settings › Pages**. Em *Branch*, escolha `main` e `/ (root)` e clique em **Save**. Em 1 ou 2 minutos aparece o endereço, algo como `https://seu-usuario.github.io/sgst-acidentes/`.
6. **Atualizações futuras:** suba de novo só os arquivos que mudaram. O site busca a versão nova sozinho quando tem internet.

**Teste rápido depois de publicar** (é o que não deu para testar daqui com o seu Firebase real):

1. Abra o endereço no Chrome ou no Edge e clique em **Entrar com a conta do SGST - Documentos**. Use o mesmo e-mail e senha.
2. Confira se as ocorrências já registradas aparecem.
3. Registre uma ocorrência de teste. Ela deve aparecer no celular em alguns segundos.
4. Gere o PDF dessa ocorrência e depois exclua a ocorrência de teste.
5. Se o login der erro de domínio, inclua `seu-usuario.github.io` no Firebase em *Authentication › Settings › Authorized domains*.

## 3. Usar no computador sem publicar

- **Só neste computador:** dê duplo clique em `site/index.html`. Abre no Chrome ou no Edge e guarda os dados no navegador, mas **sem sincronizar com a nuvem**, porque o Firebase não aceita login em arquivo aberto do disco.
- **Com sincronização, testando localmente:** com o Python instalado, abra o Prompt de Comando na pasta `site` e rode `python -m http.server 8080`. Depois abra `http://localhost:8080`.

## 4. Atalhos de teclado

| Tecla | Faz |
|---|---|
| Ctrl + K ou / | Pesquisa rápida (ocorrência, pessoa, setor, módulo) |
| N | Registrar ocorrência |
| 1 a 6 | Início, Dashboard, Ocorrências, Custos, Unidades e setores, Configurações |
| Ctrl + S | Salvar o formulário aberto |
| [ | Recolher ou expandir o menu |
| Esc | Fechar menus e pesquisa |
| ? | Mostrar os atalhos |
| ← → e P (no modo apresentação) | Trocar slide e ligar o automático |

## 5. Funcionalidades preservadas (todas as que existem no app original)

- **Início:** botão de registro, pendências, Cruz da Segurança do mês e atalhos para os módulos.
- **Ocorrências:**
  - registro de acidente e de incidente, com numeração automática 001/AAAA
  - status: Análise preliminar, Em investigação e Concluída
  - unidade, setor, local, pessoa envolvida (com sugestões a partir dos colaboradores), equipamento, veículo da frota e testemunhas
  - lesão e atendimento
  - até 4 fotos, reduzidas para sincronizar
  - rascunho automático com recuperação depois de fechar o navegador
  - edição, troca rápida de status e exclusão com confirmação
- **Investigação:** as 7 seções originais:
  - colaborador
  - circunstâncias (com "Resultou em óbito?")
  - condições de trabalho (com os EPIs usados)
  - lesão e afastamento
  - atendimento médico
  - entrevista e campo
  - ações corretivas
- **Ishikawa:** espinha de peixe com os 6 Ms, causas sugeridas e próprias, e causa raiz.
- **5 Porquês:** os registros antigos continuam guardados e aparecem na tela e no PDF.
- **PDF da ocorrência:** com a coruja e as cores da Tempermax, Ishikawa, fotos e assinaturas. Envio com resumo em texto.
- **Dashboard:**
  - pendências
  - KPIs: dias sem acidente, acidentes, incidentes, em aberto, dias de afastamento e custo
  - Cruz da Segurança com navegação por mês e placar de acidentes
  - custo por período, por funcionário, por mês e por setor
  - acidentes e incidentes por mês, por setor, partes do corpo e fatores
  - filtros de período e setor
  - **modo apresentação** em tela cheia
- **Custos:** a regra de salário com encargos ÷ 30 × dias de afastamento (até 15), mais o custo operacional; parâmetros de encargos e número de funcionários; os custos antigos são aproveitados.
- **Riscos e desvios vindos do SGST Documentos:** quase acidente, condição insegura e ato inseguro entram no placar e na Cruz. O registro deles continua no SGST Documentos, como no original.
- **Cadastros:** unidades e setores de trabalho (renomear e incluir).
- **Importação da planilha de acidentes (.csv do Excel):** com prévia, identificação de trajeto, criação de setores e sem duplicar.
- **Backup:** exportar e importar (.json, inclusive o backup do SGST Documentos), juntando sem apagar nada.
- **Sincronização Firebase:**
  - mesma conta do SGST Documentos
  - fila de alterações pendentes
  - funcionamento offline e reenvio automático quando a conexão volta
- **Tema claro e escuro:** mesma preferência e mesma chave do app.

## 6. Melhorias da versão desktop

- **Estrutura:**
  - menu lateral fixo por módulos, que pode ser recolhido (a escolha fica guardada), com indicação da página ativa e contador de ocorrências em aberto
  - usuário na parte de baixo do menu
  - botão do modo apresentação
- **Cabeçalho:**
  - caminho da página e empresa/unidade
  - **pesquisa rápida** com teclado (setas e Enter)
  - **notificações** só com pendências reais: acidentes em aberto, custos não lançados, rascunhos não terminados, erros ou envios pendentes da sincronização
  - tema e menu do perfil (configurações, conta, exportar backup, atalhos)
- **Ocorrências em tabela profissional:**
  - cabeçalho fixo e ordenação por qualquer coluna
  - pesquisa, filtro por situação, setor e ano
  - paginação de 25, 50 ou 100 linhas
  - selos de tipo e de status
  - ações rápidas (abrir, editar, PDF)
  - **exportar planilha (.csv)** da lista filtrada
  - faixa de indicadores no topo
- **Detalhe da ocorrência:** conteúdo à esquerda e painel lateral com resumo, ações, **histórico de alterações** da ocorrência e exclusão separada.
- **Formulário:**
  - índice lateral das seções com o progresso de preenchimento (ex.: 4/8)
  - abrir ou recolher todas as seções
  - campos em 2 ou 3 colunas
  - **marcação dos campos obrigatórios** e validação em tempo real
  - barra fixa com **Cancelar** e **Salvar** (Ctrl+S); o rascunho continua guardado
- **Fotos:** miniaturas menores e **visualizador** em tamanho grande, com as setas.
- **Início executivo:** saudação, indicadores do ano, últimas ocorrências e Cruz da Segurança ao lado.
- **Organização das telas:**
  - Custos em duas colunas, com o cálculo do custo ao lado dos campos
  - Configurações e Sincronização em cartões
  - Unidades e setores lado a lado
  - Dashboard em 3 colunas em monitores grandes
- **No computador:**
  - o PDF é **baixado direto**, em vez de abrir a janela "Compartilhar" do Windows
  - ao sair da tela cheia, a apresentação também fecha
- **Resolução e estabilidade:**
  - layout ajustado para 1024, 1366, 1440, 1920 e ultrawide (2560 e 3440)
  - estados de carregamento, vazio e erro (se uma tela falhar, aparece um aviso com "Voltar ao início" e os dados não são tocados)
- **Site:** abre sem internet depois do primeiro acesso (service worker) e pode ser "instalado" como app no Chrome ou no Edge.
- **Acessibilidade:** link "pular para o conteúdo", foco visível, navegação por teclado na tabela e rótulos para leitores de tela.

## 7. Limitações e observações

- **O Firebase real não foi testado daqui.** A sincronização foi testada com um Firebase simulado, com dois computadores ao mesmo tempo, offline e na volta da conexão. O código de sincronização é o original. Faça o teste rápido da seção 2.
- **Navegadores:** testado no Google Chrome. Edge usa o mesmo motor. Firefox e o sistema Windows não estavam disponíveis no ambiente de testes.
- **Não existem no app original (não foram inventados):**
  - registro de riscos e desvios (fica no SGST Documentos)
  - importação de .xlsx (o app importa .csv salvo pelo Excel)
  - câmera ao vivo no computador (as fotos entram pelo seletor de arquivos)
  - "notificações" além das pendências calculadas pelo próprio app
- **O nome com hífen ainda aparece em alguns textos.** Como o núcleo foi mantido idêntico, a boas-vindas, o rodapé do PDF e o nome do arquivo de backup ainda dizem "SGST - Acidentes". Dá para trocar para "SGST Acidentes" mudando só esses textos no núcleo.
- **Identidade visual oficial SG SST (v2.1):** ícone oficial do SGST Acidentes (sirene vermelha) em `assets/logo-sgst-acidentes.svg`, escudo da marca em `assets/marca-sgsst.svg` e paleta oficial (azul-escuro, Vermelho Alerta, Azul Institucional) em `css/sgst-marca.css`, carregado por último. Para voltar ao visual anterior, basta tirar a linha desse CSS do `index.html`. A coruja da Tempermax continua só nos PDFs.
- **Dados ficam por navegador e por endereço:** cada navegador guarda os dados do seu próprio endereço. Em um computador novo, basta entrar na conta para os dados descerem da nuvem, ou importar um backup.

## 8. Para quem for mexer no código

- **Montar o site:** `python3 tools/build.py`. Ele lê `original/index.html` sem alterar, extrai o CSS, o núcleo e o pdf-lib sem mudar nenhum byte, junta com `src/` e confere por SHA-256 que o núcleo é idêntico. Se o app do celular mudar, troque `original/index.html` e rode de novo.
- **Testes:** sirva a pasta `site` (`python3 -m http.server 8765 --directory site`) e rode `python3 tests/run_tests.py` (precisa de `pip install playwright pypdf pillow` e do Google Chrome). Depois, `python3 tools/relatorio_testes.py` gera o relatório.
- **Regra da camada desktop:** só chamar funções do núcleo (`go`, `setTab`, `render`, `upsert`, `sendOccPDF`, `exportBackup`, `Cloud`…). Não gravar no banco por conta própria e não alterar cálculos.
