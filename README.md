# DueloPix — jogos de estratégia

Site estático em português europeu, com dominó, xadrez e sinuca contra o computador. A interface usa uma identidade visual comum, cartões de jogos e apresentação responsiva. Não contém dinheiro, contas, partidas online ou ranking.

## Identidade visual

A página inicial e os jogos usam a folha partilhada `assets/site.css`. A fotografia de destaque da mesa de bilhar está incluída localmente em `assets/billiards-feature.jpg` (imagem de stock encontrada através da pesquisa de imagens do Unsplash), para não depender de carregamento externo.

## Executar localmente

É possível abrir `index.html` directamente num navegador. Para testar por HTTP, execute a partir da pasta do projecto:

```bash
python3 -m http.server 8080
```

Depois abra `http://localhost:8080`.

## Publicar com GitHub e Fly.io

O código está no repositório privado `pixduelo-cmd/duelo`, na branch `main`. O projecto inclui um `Dockerfile` para construir o site estático com Nginx, que escuta no porto `8080`. No fluxo Fly.io ligado ao GitHub, seleccione este repositório e use o `Dockerfile`; configure o serviço para encaminhar HTTP para o porto interno `8080`. A associação final depende da aplicação/organização Fly escolhida.

Não há segredos ou variáveis de ambiente nesta versão. A biblioteca `chess.js` 0.10.3 está guardada localmente em `lib/`; a sua licença está em `lib/CHESS-LICENSE.txt`.

## Supabase

O Supabase ainda não está ligado: os jogos actuais são locais e não guardam pontuações. Poderá ser integrado para autenticação, perfil, ranking, histórico ou lobby online. Para partidas competitivas, as jogadas e o estado têm de ser validados no servidor; não se deve confiar no estado enviado pelo navegador. Nunca colocar a chave `service_role` no código do cliente.

## Jogos incluídos

- **Dominó:** partidas contra o computador, compra no monte, pontuação até 50 e escolha de ponta quando há duas jogadas possíveis.
- **Xadrez:** jogador com as brancas, validação de movimentos por `chess.js`, destaque da seleção e dos destinos legais; promoção para dama.
- **Sinuca:** tacada por arrasto (distância define a força), slider alternativo, 7 bolas lisas, 7 listradas e a bola 8. A primeira bola encaçapada legalmente atribui os grupos; encaçapar uma bola do próprio grupo mantém a vez. Após a branca cair numa bolsa, o adversário recebe bola na mão e toca num ponto livre para a colocar. A bola 8 só pode ser encaçapada depois de limpar o próprio grupo. A física e algumas regras continuam simplificadas.

## Sugestões para jogos futuros

A página inicial apresenta como ideias, ainda não implementadas, **Jogo do galo** (jogo da velha), **Damas**, **Penáltis**, **Futebol de botão**, **Duelo de facas**, **Ludo rápido**, **Pedra, papel e tesoura** e **Mau-Mau**. Não aparecem como jogos disponíveis até serem efectivamente desenvolvidos.

## Verificação

As páginas foram testadas no Chromium: carregamento da fotografia e navegação, uma jogada de dominó, o movimento e2-e4 no xadrez e a tacada por arrasto na sinuca. O layout foi verificado em desktop e a 390 px de largura, sem overflow horizontal nem erros JavaScript. As regras de grupos e bola na mão também foram testadas; a simulação continua a ser um protótipo, não uma implementação oficial certificada de 8-ball.
