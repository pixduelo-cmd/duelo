# DueloPix — protótipos jogáveis

Protótipo estático em português europeu, com dominó, xadrez e sinuca contra o computador. Não contém dinheiro, contas, partidas online ou ranking.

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

## Verificação

As páginas foram testadas no Chromium: uma jogada de dominó, o movimento e2-e4 seguido da resposta do computador no xadrez, e a tacada por arrasto na sinuca. Foram verificados os realces legais no xadrez, ausência de erros JavaScript e o layout móvel a 375 px. As novas regras de grupos e bola na mão foram testadas no código do jogo, mas a simulação continua a ser um protótipo, não uma implementação oficial certificada de 8-ball.
