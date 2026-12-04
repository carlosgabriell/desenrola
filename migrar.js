/* Converte o banco da v1 para pacotes em texto, preservando cartas e pares de lados. Uso único. */
const C=require('./v1/cartas.js'),fs=require('fs');
const DEF={classico:'variedades',bichos:'animais',comidas:'comidas',brasil:'brasil',telas:'filmes',musica:'musicas',geek:'games',retro:'objetos',futebol:'esportes',extremo:'variedades'};
const lista=(cat,s)=>Object.fromEntries(s.split(';').map(w=>[w,cat]));
const O={
 classico:{...lista('objetos','Geladeira;Guarda-chuva;Travesseiro;Semáforo;Espelho;Relógio;Óculos;Chuveiro;Sapato;Vassoura;Mochila;Sabonete;Tesoura;Cadeira;Fogão;Chave;Controle remoto;Despertador;Quebra-cabeça;Fotografia;Microfone;Capacete;Mapa'),
  ...lista('profissoes','Palhaço;Dentista;Bombeiro;Médico;Astronauta;Detetive;Carteiro;Mágico;Pescador;Cozinheiro'),...lista('lugares','Piscina;Escola;Biblioteca;Fazenda;Praça;Farol;Aquário;Acampamento;Salão de beleza;Cinema'),
  ...lista('ciencia','Lua;Arco-íris;Vulcão;Eco;Gravidade;Robô;Foguete;Elevador;Sombra'),...lista('comidas','Abacaxi;Sorvete'),...lista('personagens','Bruxa;Fantasma'),...lista('esportes','Bicicleta;Academia')},
 brasil:{...lista('lugares','Amazônia;Rio de Janeiro;Pão de Açúcar;São Paulo;Cataratas do Iguaçu;Brasília;Lençóis Maranhenses;Pantanal;Sertão;Chapada Diamantina;Ouro Preto;Fernando de Noronha'),
  ...lista('famosos','Pedro Álvares Cabral;Tiradentes;Santos Dumont;Ayrton Senna;Lampião'),...lista('girias','Muvuca;Perrengue;Dengo;Xodó;Jeitinho')},
 telas:{...lista('personagens','Shrek;Branca de Neve;Cinderela;Peter Pan;Pinóquio;Chapeuzinho Vermelho;Scooby-Doo;Bob Esponja;Aladdin;Minions')},
 geek:{...lista('personagens','Super-herói;Vilão;Dragão;Alienígena;Pikachu;Homem-Aranha;Batman;Hulk;Thor;Harry Potter;Mulher-Maravilha;Zumbi;Super Mario;Sonic'),
  ...lista('ciencia','Celular;Computador;Fone de ouvido;Senha;Realidade virtual;Inteligência artificial;Máquina do tempo;Bluetooth;Hacker;Drone;Pen drive;Algoritmo;Criptomoeda;Atualização;Download;Cibersegurança;Buraco negro;Nuvem de dados;Pixel;Teletransporte;Robótica;Modo avião;Código de barras;Metaverso'),
  ...lista('memes','Internet;Foto selfie;Youtuber;Emoji;Meme;Fandom'),...lista('filmes','Streaming;Ficção científica;Multiverso;Easter egg;Mangá;Cosplay;Espada a laser')},
 retro:{...lista('personagens','Chaves;Chapolin'),...lista('famosos','Xuxa'),...lista('filmes','Programa de auditório;Matinê'),...lista('musicas','Jingle'),...lista('games','Pogobol;Cubo mágico;Brick game;Tamagotchi'),...lista('variedades','Amarelinha;Queimada;Plano Real;Hiperinflação')},
 futebol:{...lista('famosos','Pelé;Marta;Neymar')}
};
const NOME={Bicicleta:'Voleio',Zebra:'Azarão'};
const TROCA={Bicicleta:['Chute','Ar','Primeira','Antes de cair','Gol'],Zebra:['Surpresa','Resultado','Favorito','Fraco','Ganhar']};
for(const [k,d] of Object.entries(C)){
 let out=`@nome ${d.nome}\n@icone ${d.icone}\n@cor ${d.cor}\n@categoria ${DEF[k]}\n`;
 for(const lv of [1,2,3]){const ws=d.cards.filter(c=>c[2]===lv);if(!ws.length)continue;out+=`#${lv}\n`;
  for(let [w,f] of ws){const cat=(O[k]||{})[w]; if(k==='futebol'&&NOME[w]){f=TROCA[w];w=NOME[w];} out+=w+'|'+f.join(',')+(cat&&cat!==DEF[k]?'|'+cat:'')+'\n';}}
 fs.writeFileSync(`pacotes/${k}.txt`,out);}
console.log('ok');
