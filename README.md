# Teste-TCC

Interface do alimentador inteligente PetFeeder.

## Acesso

- `login.html`: autenticação de usuários.
- `cadastro.html`: criação de conta e cadastro do primeiro pet.
- `index.html`: painel principal, acessível após o login.

Nesta versão, as requisições de login e cadastro são simuladas separadamente
em `auth.js` e os dados ficam no `localStorage` do navegador.

## Estoque de ração

No painel, o botão **Reabastecer** registra quantos gramas foram colocados no
reservatório. O saldo é mantido no `localStorage`, não muda ao trocar de pet e
respeita a capacidade máxima simulada de 300g.

Para validar as regras de reabastecimento e persistência:

```bash
node test-restock.js
```
