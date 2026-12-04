# Relatorio — polimento DESENROLA!

## O que mudou
- Corrigida a geração dos arquivos UTF-8 no Windows (`src/cartas.js`, `previa/desenrola.html`, `site/index.html` e `manifest.webmanifest`).
- Centralizados novos tokens visuais no `:root`: espaçamentos, raios, sombras e escala tipográfica.
- Retirada a paisagem decorativa baseada em degradês e padrões de IA no fundo da aplicação.
- Evoluída a carta para perspectiva 3D, flip de entrada, verso com marca D!, reflexo durante o arrasto e sombra dinâmica.
- Adicionado arrasto da carta: deslocamento para a direita registra acerto; deslocamento para a esquerda passa quando o modo permite.
- Mantidos os estados de movimento reduzido, sem animação decorativa e com comunicação visual por cor/texto.
- Ampliados os testes E2E para verificar `nova`, animação `fantasma`, recuperação, alerta com/sem movimento reduzido e responsividade.
- Preparado o build publicado em `site/` e a versão única em `previa/desenrola.html`.

## Arquivos alterados
- `montar_cartas.py`
- `montar.py`
- `src/estilo.css`
- `src/app.js`
- `testes/e2e.py`
- `RELATORIO.md`
- `site/` reconstruído
- `previa/desenrola.html` reconstruído

## Testes executados

### Build

Resultado real:

```text
cartas físicas 456 | palavras 912
pacotes {'classico': 100, 'bichos': 30, 'brasil': 30, 'comidas': 30, 'esportes': 15, 'extremo': 30, 'futebol': 30, 'games': 10, 'gente': 16, 'girias': 15, 'geek': 30, 'memes': 15, 'musica': 30, 'retro': 30, 'telas': 30, 'mundo': 15}
previa 453 KB
```

### Motor de regras

Resultado real: `23` testes passaram, `0` falharam.

### Playwright/E2E

Resultado real: `PASSOU 39 FALHOU 0`.

Cobertura final:
- os 5 modos;
- carta com classe `nova`;
- animação `fantasma`;
- cronômetro normal e reduzido;
- recuperação após recarregar;
- histórico, ranking, conquistas, ajustes e tutorial;
- viewports 360x740, 390x844, 844x390, 768x1024, 1366x768 e 1920x1080;
- ausência de rolagem horizontal e de erros de console.

## Capturas
- `testes/capturas/turno-classico.png`
- `testes/capturas/inicio-celular.png`
- `testes/capturas/inicio-iphone.png`
- `testes/capturas/inicio-paisagem.png`
- `testes/capturas/inicio-tablet.png`
- `testes/capturas/inicio-notebook.png`
- `testes/capturas/inicio-desktop.png`

## Pendências
- Capturas verificadas visualmente no Chromium; ainda não houve teste em aparelhos físicos.
- O modo online depende da publicação no Supabase já configurado em `src/config.js`; a hospedagem estática precisa estar ativa.
- Itens amplos do pedido original que dependem de redesign completo de todas as telas não foram substituídos por reescritas grandes, preservando-se o funcionamento existente.

## Ajustes de interface posteriores
- Filtros do ranking mantêm contraste no estado selecionado e voltam ao topo após a mudança.
- Corrigido o rótulo acessível oculto que acrescentava 1 px à altura do documento e acionava rolagem na tela inicial.
- Início agora centraliza melhor os elementos, reduz espaçamentos em telas baixas e usa composição lado a lado em paisagem.
- Cronômetro exibe a unidade em segundos.
- O build sincroniza os arquivos da raiz (GitHub Pages) com `site/`; o E2E abre a página da raiz.
- E2E inclui dados longos no ranking e viewport móvel baixo; última execução: 23 testes de regras e 57 verificações E2E aprovados.
- Captura adicional em `testes/capturas/inicio-celular-baixo.png`.
- Fundo pontilhado restaurado e coberto por verificação E2E.
- Saídas de publicação marcadas como geradas para que o GitHub Linguist dê peso aos fontes reais.
- Configuração da Vercel define publicação estática a partir da raiz sem executar o script Python durante o deploy.
- A tela inicial em celular baixo fica sem rolagem também quando há uma partida salva; os seis atalhos continuam visíveis.
- O turno compacto em telas de até 680 px remove a sobreposição dos controles e mantém carta, cronômetro e ações visíveis sem rolagem.
- O rótulo “segundos” foi reposicionado dentro do mostrador; o viewport impede zoom por gesto em todas as telas, inclusive no arquivo de prévia.
- E2E agora confere zoom, o rótulo no mostrador, a partida em 320x568 e a home compacta com partida salva.
- Saída final validada: `montar.py` concluiu (`previa 457 KB`), `node --test testes/regras.test.js` passou com `23` testes e `python testes/e2e.py` terminou com `PASSOU 68 FALHOU 0`.
- Capturas atualizadas e conferidas no Chromium: `testes/capturas/turno-classico.png` e `testes/capturas/inicio-celular-baixo.png`; sem teste em aparelho físico.
