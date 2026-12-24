# F-NOTAS — desenho do estoque

Restaurante que compra uma vez por semana. Celular fotografa e conta; computador comanda.
Uma tarefa por tela. Nada entra no estoque sem a pessoa confirmar.

## Rotina

| Quando | Celular | Computador |
|---|---|---|
| Chegou a compra | Lê o QR Code da nota; se não der, fotografa | Confirma os itens |
| Véspera da compra | Conta o que sobrou (20 itens principais primeiro) | Vê a lista de compras |
| Dia da compra | Leva a lista | Vê o que mudou de preço |

## Telas

**Celular**
1. **Nota**: botão grande (QR Code ou foto).
2. **Contar**: um produto por tela, com última contagem e mínimo. "Pular" não perde o progresso.
3. **Comprar**: lista com 🔴 comprar já, 🟡 atenção, 🟢 tranquilo.

**Computador**
1. **Conferir**: foto da nota ao lado dos itens lidos.
2. **Estoque**: planilha com produto, saldo, mínimo, gasto por semana, último preço.
3. **Lista de compras**: quantidade sugerida, fornecedor mais barato já usado, total estimado.
4. **Preços**: o que subiu desde a compra anterior.

## Lista de compras (dentro do app)

- Monta sozinha pelo saldo e pelo gasto; a pessoa acrescenta, tira ou muda quantidades.
- No mercado, marca item por item no celular, mesmo sem internet. Pode ser enviada por WhatsApp.
- Ao fotografar a nota, compara lista x comprado: o que faltou e o que ficou mais caro.
- Conquista: "lista 100% comprada".
- Tabelas: `listas` (semana, situação) e `itens_lista` (produto ou texto livre, sugerido, ajustado, marcado).

## Dados (Supabase)

Tudo ligado a um `restaurante`, para cada um ver só o seu.

| Tabela | Conteúdo |
|---|---|
| `restaurantes`, `membros` | quem pode ver o quê |
| `produtos` | nome, unidade base, mínimo, ativo |
| `fornecedores` | CNPJ, nome |
| `apelidos` | fornecedor + texto da nota → produto + fator de conversão |
| `itens_nota` | nota, texto original, quantidade, preço, produto |
| `movimentos` | compra, contagem, perda, ajuste; nunca apaga, só corrige com outro movimento |
| `contagens` | semana, produto, quantidade |

## Contas (no servidor)

- Gasto da semana = contagem anterior + compras − perdas − contagem atual.
- Gasto médio = média das últimas 4 semanas (menos enquanto não houver 4).
- Comprar = gasto médio + mínimo (reserva) − saldo, arredondado para cima pela embalagem.
- 🔴 saldo não cobre os dias até a próxima compra; 🟡 saldo abaixo do gasto médio + mínimo; 🟢 resto.
- Aviso de preço: preço por unidade base 5% ou mais acima da compra anterior.
- Sem histórico: comprar = mínimo − saldo.

## Etapas (um Pull Request cada)

1. Entrada com Google funcionando (pré-requisito).
2. Itens da nota: leitura por IA, confirmação, produtos e apelidos.
3. Planilha de estoque no computador.
4. Contagem no celular.
5. Lista de compras, com testes automáticos das contas.
6. Aviso de preço e cópia semanal no Drive.

Cupom de mercado por foto entra desde a etapa 2.

## Permissões (valem também no banco)

Caixinhas por pessoa: conferir, contar, comprar, ver estoque, ver preços, gerenciar usuários. Fotografar todos podem.
Modelos: Administrador (tudo), Comprador (lista, estoque, preços), Cozinha (contar).
Ninguém muda as próprias permissões, nem as do dono, nem entrega o que não tem.
"Ver estoque" esconde a tela; as quantidades em si continuam legíveis para a equipe. Preços são bloqueados no banco.

## Situação em 24/12/2026

Feito: equipe por convite de e-mail, chave da IA por pessoa, leitura dos itens, estoque, contagem, lista, aviso de preço, planilha para Excel, guia passo a passo, fotos reduzidas.

Falta: configurar o login com Google e testar com conta real; fotos no Google Drive de cada restaurante; leitura do QR Code da nota.
