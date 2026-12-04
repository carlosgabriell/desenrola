# DESENROLA! — como mexer no projeto (VS Code)

Sem framework: HTML/CSS/JS puro. Precisa só de **Node 18+** (testes) e **Python 3** (montar o site). Imagens (Pillow/scipy) só são necessárias se você refizer `marca/`.

## Primeiros passos
1. Abra a pasta no VS Code (`Arquivo > Abrir Pasta`) e aceite as extensões recomendadas (Live Server).
2. `Ctrl+Shift+B` (ou `npm run build`) monta tudo em `site/`, sincroniza os arquivos publicáveis na raiz e gera `previa/desenrola.html`.
3. Botão direito em `site/index.html` > **Open with Live Server**. Para testar várias abas na mesma máquina: `index.html?teste=1`.
4. `npm test` roda os testes das regras (`testes/regras.test.js`).

## Organização do projeto
- `src/`, `pacotes/` e `marca/` são os arquivos-fonte.
- `montar.py` e `montar_cartas.py` (Python) geram os arquivos publicáveis na raiz e em `site/`; não edite esses builds manualmente.
- `.vscode/settings.json` agrupa no Explorer os artefatos ao lado de `index.html` e os scripts auxiliares junto ao build principal.
- `.gitattributes` exclui builds gerados das estatísticas de linguagem do GitHub, para destacar o código-fonte Python, JavaScript e CSS.

## Onde está cada coisa
| Arquivo | O que faz |
|---|---|
| `pacotes/*.txt` | Cartas, uma palavra por linha. Formato no topo de cada arquivo. Rodar o build valida duplicatas e palavras proibidas. |
| `montar_cartas.py` | Valida os pacotes e gera `src/cartas.js` |
| `src/jogo.js` | Motor de regras: modos, pontos, sorteio sem repetição, efeitos. **Novo modo = entrada em `MODOS`.** |
| `src/progresso.js` | Histórico, ranking, conquistas |
| `src/telas.js` | Todas as telas (HTML em template strings) |
| `src/app.js` | Controle: salvamento, cronômetro, ações dos botões (`ACOES`) |
| `src/efeitos.js` | Mascote, sons, confete |
| `src/estilo.css` | Visual e responsividade |
| `src/config.js` | Supabase (online). Vazio = só jogo em um celular |
| `marca/` | Logo, mascote, poses (`marca/expr`) |

Depois de editar `src/` ou `pacotes/`, rode o build de novo.

## Modo online
Precisa de um projeto Supabase (URL + chave publicável em `src/config.js`) e hospedagem estática (`site/`). Ainda não configurado.
