# Minuto90+3 — Gestor Web Dinâmico de Resultados de Futebol

Projeto desenvolvido no âmbito da unidade curricular de **Programação de Computadores III** (Licenciatura em Engenharia Multimédia — ISTEC Porto).

**Autores:**
- Bruno Silva (2025120)
- Afonso Monteiro (2025155)
- Manuel Figueiroa

## Descrição
Aplicação web full-stack inspirada no Flashscore, focada exclusivamente em futebol nas três principais ligas europeias acompanhadas em Portugal: **Liga Portugal**, **La Liga** e **Premier League**.

## Tecnologias
- **Backend:** Node.js, Express, Mongoose, JWT, Bcryptjs, Multer, CORS, Dotenv
- **Base de Dados:** MongoDB Atlas (5 coleções relacionadas: `leagues`, `teams`, `matches`, `players`, `users`)
- **Frontend:** HTML5, CSS3 e JavaScript (ES6+) servidos a partir da pasta `public/`

## Instalação e Execução

1. Clonar o repositório e instalar dependências:
   ```bash
   npm install
   ```

2. Criar o ficheiro `.env` a partir do `.env.example` e preencher com a ligação do **MongoDB Atlas**:
   ```env
   PORT=3000
   MONGO_URI=mongodb+srv://<utilizador>:<password>@<cluster>.mongodb.net/minuto90
   JWT_SECRET=minuto90_segredo_2026
   ```

3. Popular a base de dados com as 3 ligas, 12 equipas, jogadores, jogos e utilizadores demo:
   ```bash
   npm run seed
   ```

4. Iniciar o servidor:
   ```bash
   npm start
   ```
   Aceder no navegador a `http://localhost:3000` (e ao painel admin em `http://localhost:3000/admin.html` com `admin@minuto90.pt` / `admin123`).

## Principais Endpoints (API REST)

| Método | Endpoint | Descrição | Acesso |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/leagues` | Lista as 3 ligas | Público |
| `GET` | `/api/leagues/:id/standings` | Classificação automática da liga | Público |
| `GET` | `/api/teams?league=&search=` | Lista e pesquisa equipas | Público |
| `POST` | `/api/teams` | Cria equipa (suporta upload de emblema) | Admin |
| `GET` | `/api/matches?league=&status=&search=` | Lista jogos com filtros e paginação | Público |
| `GET` | `/api/matches/:id` | Detalhes e eventos de um jogo | Público |
| `POST / PUT / DELETE` | `/api/matches/:id` | Gestão CRUD de jogos e resultados | Admin |
| `GET` | `/api/players?sort=goals` | Lista jogadores / melhores marcadores | Público |
| `POST` | `/api/auth/login` | Autenticação e emissão de token JWT | Público |
