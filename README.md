# API Delivery

API REST para gerenciamento de entregas de encomendas. O projeto permite cadastrar usuários, autenticar com JWT, criar e consultar entregas, atualizar o andamento de uma entrega e registrar seu histórico de movimentações.

## Funcionalidades

- Cadastro de usuários com senha criptografada;
- autenticação por e-mail e senha;
- autorização baseada nos perfis `customer` e `sale`;
- criação e listagem de entregas;
- atualização do status de uma entrega;
- registro e consulta do histórico da entrega;
- validação de dados com Zod;
- persistência em PostgreSQL com Prisma ORM;
- tratamento centralizado de erros;
- testes de integração com Jest e Supertest.

## Tecnologias

- Node.js
- TypeScript
- Express 5
- PostgreSQL 16
- Prisma ORM 7
- JSON Web Token
- bcrypt
- Zod
- Jest, ts-jest e Supertest
- Docker Compose

## Regras de negócio

O sistema possui dois perfis de usuário:

| Perfil | Permissões |
| --- | --- |
| `customer` | Consultar o histórico das próprias entregas |
| `sale` | Criar e listar entregas, alterar status e registrar ou consultar históricos |

Os possíveis estados de uma entrega são:

| Status | Descrição |
| --- | --- |
| `processing` | Entrega criada e em preparação |
| `shipped` | Entrega enviada |
| `delivered` | Entrega concluída |

Regras adicionais:

- Todo usuário criado pela rota pública recebe inicialmente o perfil `customer`.
- Um e-mail já cadastrado não pode ser utilizado novamente.
- Um registro manual de histórico só pode ser adicionado depois que a entrega estiver como `shipped`.
- Não é possível adicionar novos registros manuais a uma entrega com status `delivered`.
- Cada alteração de status cria automaticamente um registro no histórico.
- Um cliente somente pode consultar entregas vinculadas ao seu próprio usuário.

## Estrutura do projeto

```text
.
├── prisma/
│   ├── migrations/             # Histórico de alterações do banco
│   └── schema.prisma           # Modelos, enums e relacionamentos
├── src/
│   ├── configs/                # Configuração de autenticação
│   ├── controllers/            # Regras das operações HTTP
│   ├── database/               # Instância e conexão do Prisma
│   ├── middlewares/            # Autenticação, autorização e erros
│   ├── routes/                 # Definição das rotas da API
│   ├── test/                   # Testes de integração
│   ├── types/                  # Extensões de tipos do Express
│   ├── utils/                  # Classes e utilitários compartilhados
│   ├── app.ts                  # Configuração da aplicação Express
│   ├── env.ts                  # Validação das variáveis de ambiente
│   └── server.ts               # Inicialização do servidor HTTP
├── docker-compose.yml          # PostgreSQL para desenvolvimento
├── jest.config.ts              # Configuração dos testes
├── prisma.config.ts            # Configuração do Prisma
└── tsconfig.json               # Configuração do TypeScript
```

## Pré-requisitos

Antes de começar, instale:

- Node.js;
- npm;
- Docker e Docker Compose.

## Instalação

Clone o repositório, entre na pasta do projeto e instale as dependências:

```bash
git clone <URL_DO_REPOSITORIO>
cd api-delivery
npm install
```

### Variáveis de ambiente

Crie um arquivo `.env` na raiz:

```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/api-delivery?schema=public"
JWT_SECRET="substitua-por-uma-chave-secreta-forte"
```

| Variável | Finalidade |
| --- | --- |
| `DATABASE_URL` | Endereço de conexão com o PostgreSQL |
| `JWT_SECRET` | Chave usada para assinar e validar tokens JWT |

Não publique o arquivo `.env` nem use a chave de exemplo em produção.

### Banco de dados

Inicie o PostgreSQL definido no Compose:

```bash
docker compose up -d postgres
```

Aplique as migrations e gere o Prisma Client:

```bash
npx prisma migrate deploy
npx prisma generate
```

Em desenvolvimento, caso esteja criando uma nova migration, use:

```bash
npx prisma migrate dev --name nome_da_migration
```

## Execução

Inicie o servidor em modo de desenvolvimento:

```bash
npm run dev
```

A API ficará disponível em:

```text
http://localhost:3333
```

## Autenticação e autorização

Faça login pela rota `POST /sessions`. O token retornado expira em um dia.

Nas rotas protegidas, envie o token no cabeçalho:

```http
Authorization: Bearer SEU_TOKEN
```

O cadastro público não aceita o campo `role` e cria usuários como `customer`. Para usar as rotas administrativas durante o desenvolvimento, altere um usuário para `sale` diretamente no banco e faça login novamente, pois o perfil é armazenado dentro do token.

Exemplo com Prisma Studio:

```bash
npx prisma studio
```

## Rotas da API

### Usuários

#### `POST /users`

Cria um usuário do tipo `customer`. Rota pública.

```json
{
  "name": "Maria Silva",
  "email": "maria@example.com",
  "password": "password123"
}
```

Resposta `201 Created`:

```json
{
  "id": "uuid-do-usuario",
  "name": "Maria Silva",
  "email": "maria@example.com",
  "role": "customer",
  "createdAT": "2026-07-02T12:00:00.000Z",
  "updatedAT": null
}
```

A senha é armazenada como hash e não é devolvida pela API.

### Sessões

#### `POST /sessions`

Autentica um usuário. Rota pública.

```json
{
  "email": "maria@example.com",
  "password": "password123"
}
```

Resposta `200 OK`:

```json
{
  "token": "seu-token-jwt"
}
```

### Entregas

Todas as rotas desta seção exigem autenticação e perfil `sale`.

#### `POST /deliveries`

Cria uma entrega vinculada a um cliente.

```json
{
  "user_id": "uuid-do-cliente",
  "description": "Notebook"
}
```

Retorna `201 Created` sem conteúdo no corpo.

#### `GET /deliveries`

Lista todas as entregas e inclui o nome e o e-mail de cada cliente.

Resposta `200 OK`:

```json
{
  "deliveries": [
    {
      "id": "uuid-da-entrega",
      "userId": "uuid-do-cliente",
      "description": "Notebook",
      "status": "processing",
      "createdAT": "2026-07-02T12:00:00.000Z",
      "updatedAT": null,
      "user": {
        "name": "Maria Silva",
        "email": "maria@example.com"
      }
    }
  ]
}
```

#### `PATCH /deliveries/:id/status`

Atualiza o status e cria automaticamente um registro no histórico.

```json
{
  "status": "shipped"
}
```

Valores aceitos: `processing`, `shipped` e `delivered`. Retorna `200 OK` sem conteúdo no corpo.

### Histórico das entregas

#### `POST /logs`

Adiciona uma movimentação ao histórico. Exige perfil `sale`.

```json
{
  "delivery_id": "uuid-da-entrega",
  "description": "Encomenda recebida no centro de distribuição"
}
```

Retorna `201 Created` sem conteúdo no corpo.

#### `GET /logs/:delivery_id/show`

Consulta uma entrega com todo o seu histórico. Aceita os perfis `sale` e `customer`; clientes só podem acessar as próprias entregas.

Resposta atual: `201 Created` com a entrega e o array `logs`.

```json
{
  "id": "uuid-da-entrega",
  "userId": "uuid-do-cliente",
  "description": "Notebook",
  "status": "shipped",
  "logs": [
    {
      "id": "uuid-do-registro",
      "description": "shipped",
      "deliveryId": "uuid-da-entrega",
      "createdAT": "2026-07-02T13:00:00.000Z",
      "updatedAT": null
    }
  ]
}
```

## Resumo de acesso

| Método | Rota | Autenticação | Perfil |
| --- | --- | --- | --- |
| `POST` | `/users` | Não | Público |
| `POST` | `/sessions` | Não | Público |
| `POST` | `/deliveries` | Sim | `sale` |
| `GET` | `/deliveries` | Sim | `sale` |
| `PATCH` | `/deliveries/:id/status` | Sim | `sale` |
| `POST` | `/logs` | Sim | `sale` |
| `GET` | `/logs/:delivery_id/show` | Sim | `sale` ou dono da entrega |

## Erros

Erros de negócio seguem este formato:

```json
{
  "message": "Descrição do erro"
}
```

Falhas de validação retornam `400 Bad Request`:

```json
{
  "message": "validation error",
  "issues": {}
}
```

Respostas comuns:

| Status | Situação |
| --- | --- |
| `400` | Dados inválidos ou regra de negócio não atendida |
| `401` | Token ausente, inválido ou perfil sem permissão |
| `404` | Entrega não encontrada |
| `500` | Erro interno ou falha de infraestrutura |

## Testes

Os testes são de integração: eles executam a aplicação Express e acessam o PostgreSQL configurado em `DATABASE_URL`. Portanto, o container e as migrations precisam estar disponíveis antes da execução.

Execute em modo watch:

```bash
npm run test:dev
```

Para uma única execução:

```bash
NODE_OPTIONS=--experimental-vm-modules npx jest --runInBand --watch=false
```

O aviso sobre `VM Modules` é emitido pelo Node.js porque essa opção ainda é experimental; ele não representa uma falha do teste.

## Modelo de dados

- `User`: usuário autenticável, com perfil `customer` ou `sale`.
- `Delivery`: entrega pertencente a um usuário e com um status atual.
- `DeliveryLog`: evento do histórico vinculado a uma entrega.

Relacionamentos:

```text
User 1 ─── N Delivery 1 ─── N DeliveryLog
```

## Scripts disponíveis

| Comando | Descrição |
| --- | --- |
| `npm run dev` | Inicia a API com recarregamento automático |
| `npm run test:dev` | Executa o Jest em modo watch e sequencial |

## Licença

Este projeto está licenciado sob a licença ISC.
