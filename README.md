# GymSelf

Sistema de gestão de treinos de musculação e evolução muscular com gamificação (XP, níveis, ranks, conquistas e mapa anatômico).

## Tecnologias

### Backend
- **Node.js** com SQLite nativo (`node:sqlite` / `DatabaseSync`)
- **TypeScript** e **Express**
- **Autenticação**: JWT (`jsonwebtoken`) e hash de senha (`bcryptjs`)

### Frontend
- **React 19** + **TypeScript** + **Vite**
- **Roteamento**: `react-router-dom`
- **Estilização**: `styled-components`
- **Ícones**: `lucide-react`

### Infraestrutura
- **Docker** e **Docker Compose** (frontend servido via Nginx)

## Estrutura do Projeto

```text
GymSelf/
├── backend/             # API REST em Express + TypeScript + SQLite
│   ├── src/
│   │   ├── config/      # Variáveis de ambiente e conexão SQLite
│   │   ├── db/          # Schema e seed inicial
│   │   ├── middlewares/ # Autenticação e tratamento de erros
│   │   ├── repositories/# Acesso ao banco de dados
│   │   ├── routes/      # Rotas da API
│   │   ├── services/    # Regras de negócio e gamificação
│   │   └── utils/
│   ├── Dockerfile
│   └── package.json
├── frontend/            # Aplicação web em React + Vite
│   ├── src/
│   │   ├── components/  # Componentes reutilizáveis e mapa anatômico
│   │   ├── contexts/    # Contexto de autenticação
│   │   ├── pages/       # Páginas da aplicação
│   │   ├── services/    # Cliente HTTP para a API
│   │   └── styles/      # Tema e estilos globais
│   ├── Dockerfile
│   ├── nginx.conf
│   └── package.json
└── docker-compose.yml
```

## Como Executar

### Opção 1: Docker Compose (recomendado)

Na raiz do projeto:

```bash
docker compose up --build
```

- Frontend disponível em: `http://localhost:8082`
- Os dados do SQLite são persistidos no volume Docker `gymself_data` (`/app/data/gymself.sqlite`).

> **Nota:** Para ambiente de produção, altere a variável `JWT_SECRET` definida no `docker-compose.yml`.

### Opção 2: Desenvolvimento Local

**Pré-requisitos:** Node.js com suporte a `node:sqlite` (ex.: Node.js 22.5+ ou 24+).

1. **Iniciar o Backend:**

```bash
cd backend
npm install
npm run dev
```

A API será iniciada por padrão em `http://localhost:3001`.

2. **Iniciar o Frontend:**

Em outro terminal:

```bash
cd frontend
npm install
npm run dev
```

O frontend será iniciado em `http://localhost:5173` com proxy configurado para encaminhar requisições `/api` para `http://localhost:3001`.

## Variáveis de Ambiente (Backend)

| Variável | Padrão | Descrição |
| --- | --- | --- |
| `PORT` | `3001` | Porta do servidor Express |
| `JWT_SECRET` | `gymself-local-dev-secret-change-in-prod` | Chave secreta para assinatura de tokens JWT |
| `DB_PATH` | `./data/gymself.sqlite` | Caminho do arquivo de banco SQLite |
| `CORS_ORIGIN` | `http://localhost:5173` | Origem permitida pelo CORS |

## Scripts Disponíveis

### Backend (`backend/`)
- `npm run dev`: inicia o servidor em modo watch com `tsx`
- `npm run build`: compila TypeScript para `dist/`
- `npm start`: executa a versão compilada (`dist/server.js`)

### Frontend (`frontend/`)
- `npm run dev`: inicia o servidor de desenvolvimento Vite
- `npm run build`: verifica tipos (`tsc -b`) e gera build de produção em `dist/`
- `npm run preview`: visualiza localmente o build de produção

## Rotas Principais da API

- `GET /api/health` — verificação de saúde da API
- `/api/auth` — autenticação e perfil do usuário
- `/api/muscles` — grupos musculares e evolução
- `/api/exercises` — cadastro e listagem de exercícios
- `/api/workouts` — criação e gestão de treinos
- `/api/sessions` — execução e histórico de sessões de treino
- `/api/gamification` — XP, níveis, ranks e conquistas
