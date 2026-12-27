# Minuto90+3 — Gestor Web Dinâmico de Resultados e Plantéis de Futebol

Projeto desenvolvido no âmbito da unidade curricular de **Programação de Computadores III** (Licenciatura em Engenharia Multimédia — ISTEC Porto).

**Autores:**
- Bruno Silva (2025120)
- Afonso Monteiro (2025155)
- Manuel Figueiroa

## Descrição
Aplicação web full-stack focada nas 3 principais ligas europeias (**Liga Portugal**, **La Liga** e **Premier League**), com **6 clubes selecionados por liga** (18 clubes no total):

- **Liga Portugal:** FC Porto, SL Benfica, Sporting CP, SC Braga, Vitória SC e Santa Clara
- **La Liga:** Real Madrid, FC Barcelona, Atlético de Madrid, Real Betis, Sevilla e Athletic Club
- **Premier League (Big 6):** Arsenal, Chelsea, Liverpool, Manchester City, Manchester United e Tottenham Hotspur

Ao clicar em qualquer clube (na vista de Clubes, Classificações ou Jogos), é apresentada a ficha completa com **Treinador** e **Plantel** (Nome, Posição, Idade, Altura e Valor de Mercado). Campos sem informação aparecem automaticamente como **Dados em falta** e podem ser preenchidos no Painel Admin (`/admin.html`). Os modelos já estão preparados com `photoUrl` para adicionar fotos futuramente.

## Instalação e Execução

1. Copiar o ficheiro `.env` (ou criar a partir do `.env.example`) com a ligação do **MongoDB Atlas**:
   ```env
   PORT=3000
   MONGO_URI=mongodb+srv://<utilizador>:<password>@<cluster>.mongodb.net/minuto90
   JWT_SECRET=minuto90_segredo_2026
   ```

2. (Opcional, caso não use a pasta `node_modules` incluída) Instalar dependências:
   ```bash
   npm install
   ```

3. Popular a base de dados com as 3 ligas, os 18 clubes, os 552 jogadores dos plantéis, jogos e utilizadores demo:
   ```bash
   npm run seed
   ```

4. Iniciar o servidor:
   ```bash
   npm start
   ```
   Aceder a `http://localhost:3000` e ao painel admin em `http://localhost:3000/admin.html` (`admin@minuto90.pt` / `admin123`).
