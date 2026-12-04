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
- É necessário visualizar manualmente as capturas em tela clara para uma aprovação artística final.
- O modo online depende da publicação no Supabase já configurado em `src/config.js`; a hospedagem estática precisa estar ativa.
- Itens amplos do pedido original que dependem de redesign completo de todas as telas não foram substituídos por reescritas grandes, preservando-se o funcionamento existente.
