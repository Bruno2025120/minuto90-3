/* =========================================================
   Minuto 90+3 — Resumo do Clube, Fundação, Valor Total & Troféus
   ========================================================= */
(() => {
  const TROPHY_REF_LABEL = 'Ref.: até maio de 2025 (época 2024/25)';

  // cat: 'league' (Ligas/Nacionais), 'cup' (Taças & Supertaças), 'intl' (Europeus & Mundiais)
  const CLUB_PROFILES = {
    'arsenal': {
      founded: 1886,
      city: 'Londres, Inglaterra',
      nickname: 'The Gunners',
      summary: 'Fundado em 1886 no sul de Londres e hoje sediado em Islington, o Arsenal é um dos clubes mais históricos do futebol inglês. Reconhecido pelo futebol ofensivo, pela temporada invicta de 2003/04 ("The Invincibles") e pelo recorde de Taças de Inglaterra (FA Cup), combina talento jovem com ambição constante na Premier League e na Europa.',
      trophies: [
        { name: 'Liga Inglesa (1.ª Div./PL)', cat: 'league', icon: '🏆', years: [1931, 1933, 1934, 1935, 1938, 1948, 1953, 1971, 1989, 1991, 1998, 2002, 2004] },
        { name: 'Taça de Inglaterra (FA Cup)', cat: 'cup', icon: '🥇', years: [1930, 1936, 1950, 1971, 1979, 1993, 1998, 2002, 2003, 2005, 2014, 2015, 2017, 2020] },
        { name: 'Taça da Liga (EFL Cup)', cat: 'cup', icon: '🥈', years: [1987, 1993] },
        { name: 'Supertaça (Community Shield)', cat: 'cup', icon: '🛡️', years: [1930, 1931, 1933, 1934, 1938, 1948, 1953, '1991*', 1998, 1999, 2002, 2004, 2014, 2015, 2017, 2020, 2023] },
        { name: 'Taça das Taças', cat: 'intl', icon: '🌍', years: [1994] },
        { name: 'Taça das Cidades com Feiras', cat: 'intl', icon: '🌍', years: [1970] }
      ]
    },
    'manchester city': {
      founded: 1880,
      city: 'Manchester, Inglaterra',
      nickname: 'The Citizens',
      summary: 'Nascido em 1880 em Manchester, o Manchester City afirmou-se no século XXI como uma potência mundial. Destaca-se pelo futebol de posse dominante, conquistas sucessivas da Premier League e pela histórica conquista da Liga dos Campeões em 2023.',
      trophies: [
        { name: 'Liga Inglesa (1.ª Div./PL)', cat: 'league', icon: '🏆', years: [1937, 1968, 2012, 2014, 2018, 2019, 2021, 2022, 2023, 2024] },
        { name: 'Taça de Inglaterra (FA Cup)', cat: 'cup', icon: '🥇', years: [1904, 1934, 1956, 1969, 2011, 2019, 2023] },
        { name: 'Taça da Liga (EFL Cup)', cat: 'cup', icon: '🥈', years: [1970, 1976, 2014, 2016, 2018, 2019, 2020, 2021] },
        { name: 'Supertaça (Community Shield)', cat: 'cup', icon: '🛡️', years: [1937, 1968, 1972, 2012, 2018, 2019, 2024] },
        { name: 'Liga dos Campeões', cat: 'intl', icon: '⭐', years: [2023] },
        { name: 'Taça das Taças', cat: 'intl', icon: '🌍', years: [1970] },
        { name: 'Supertaça Europeia', cat: 'intl', icon: '🌐', years: [2023] },
        { name: 'Mundial de Clubes', cat: 'intl', icon: '👑', years: [2023] }
      ]
    },
    'liverpool': {
      founded: 1892,
      city: 'Liverpool, Inglaterra',
      nickname: 'The Reds',
      summary: 'Fundado em 1892 em Anfield, o Liverpool é um gigante do futebol inglês e europeu, com um palmarés recheado de títulos nacionais e europeus. O clube é célebre pela intensidade do seu jogo e pela atmosfera inconfundível do hino "You\'ll Never Walk Alone".',
      trophies: [
        { name: 'Liga Inglesa (1.ª Div./PL)', cat: 'league', icon: '🏆', years: [1901, 1906, 1922, 1923, 1947, 1964, 1966, 1973, 1976, 1977, 1979, 1980, 1982, 1983, 1984, 1986, 1988, 1990, 2020, 2025] },
        { name: 'Taça de Inglaterra (FA Cup)', cat: 'cup', icon: '🥇', years: [1965, 1974, 1986, 1989, 1992, 2001, 2006, 2022] },
        { name: 'Taça da Liga (EFL Cup)', cat: 'cup', icon: '🥈', years: [1981, 1982, 1983, 1984, 1995, 2001, 2003, 2012, 2022, 2024] },
        { name: 'Supertaça (Community Shield)', cat: 'cup', icon: '🛡️', years: ['1964*', '1965*', 1966, 1974, 1976, '1977*', 1979, 1980, 1982, '1986*', 1988, 1989, '1990*', 2001, 2006, 2022] },
        { name: 'Liga dos Campeões / TCE', cat: 'intl', icon: '⭐', years: [1977, 1978, 1981, 1984, 2005, 2019] },
        { name: 'Liga Europa / Taça UEFA', cat: 'intl', icon: '🌍', years: [1973, 1976, 2001] },
        { name: 'Supertaça Europeia', cat: 'intl', icon: '🌐', years: [1977, 2001, 2005, 2019] },
        { name: 'Mundial de Clubes', cat: 'intl', icon: '👑', years: [2019] }
      ]
    },
    'chelsea': {
      founded: 1905,
      city: 'Londres, Inglaterra',
      nickname: 'The Blues',
      summary: 'Fundado em 1905 junto a Stamford Bridge, o Chelsea tornou-se num dos clubes mais competitivos da Europa moderna, somando títulos da Premier League, Ligas dos Campeões e troféus internacionais com uma identidade ambiciosa e forte presença londrina.',
      trophies: [
        { name: 'Liga Inglesa (1.ª Div./PL)', cat: 'league', icon: '🏆', years: [1955, 2005, 2006, 2010, 2015, 2017] },
        { name: 'Taça de Inglaterra (FA Cup)', cat: 'cup', icon: '🥇', years: [1970, 1997, 2000, 2007, 2009, 2010, 2012, 2018] },
        { name: 'Taça da Liga (EFL Cup)', cat: 'cup', icon: '🥈', years: [1965, 1998, 2005, 2007, 2015] },
        { name: 'Supertaça (Community Shield)', cat: 'cup', icon: '🛡️', years: [1955, 2000, 2005, 2009] },
        { name: 'Liga dos Campeões', cat: 'intl', icon: '⭐', years: [2012, 2021] },
        { name: 'Liga Europa', cat: 'intl', icon: '🌍', years: [2013, 2019] },
        { name: 'Liga Conferência UEFA', cat: 'intl', icon: '🌍', years: [2025] },
        { name: 'Taça das Taças', cat: 'intl', icon: '🌍', years: [1971, 1998] },
        { name: 'Supertaça Europeia', cat: 'intl', icon: '🌐', years: [1998, 2021] },
        { name: 'Mundial de Clubes', cat: 'intl', icon: '👑', years: [2021] }
      ]
    },
    'tottenham hotspur': {
      founded: 1882,
      city: 'Londres, Inglaterra',
      nickname: 'Spurs',
      summary: 'Fundado em 1882 no norte de Londres, o Tottenham Hotspur tem uma longa tradição de futebol criativo e ofensivo. Foi o primeiro clube inglês do século XX a vencer a dobradinha (Liga e Taça) e joga num dos estádios mais modernos do mundo.',
      trophies: [
        { name: 'Liga Inglesa (1.ª Div.)', cat: 'league', icon: '🏆', years: [1951, 1961] },
        { name: 'Taça de Inglaterra (FA Cup)', cat: 'cup', icon: '🥇', years: [1901, 1921, 1961, 1962, 1967, 1981, 1982, 1991] },
        { name: 'Taça da Liga (EFL Cup)', cat: 'cup', icon: '🥈', years: [1971, 1973, 1999, 2008] },
        { name: 'Supertaça (Community Shield)', cat: 'cup', icon: '🛡️', years: [1921, 1951, 1961, 1962, '1967*', '1981*', '1991*'] },
        { name: 'Liga Europa / Taça UEFA', cat: 'intl', icon: '🌍', years: [1972, 1984, 2025] },
        { name: 'Taça das Taças', cat: 'intl', icon: '🌍', years: [1963] }
      ]
    },
    'manchester united': {
      founded: 1878,
      city: 'Manchester, Inglaterra',
      nickname: 'The Red Devils',
      summary: 'Com origens em 1878 como Newton Heath, o Manchester United é um dos emblemas mais icónicos e titulados do desporto mundial. Famoso por Old Trafford, pela formação de grandes estrelas e pelo histórico "Treble" de 1999.',
      trophies: [
        { name: 'Liga Inglesa (1.ª Div./PL)', cat: 'league', icon: '🏆', years: [1908, 1911, 1952, 1956, 1957, 1965, 1967, 1993, 1994, 1996, 1997, 1999, 2000, 2001, 2003, 2007, 2008, 2009, 2011, 2013] },
        { name: 'Taça de Inglaterra (FA Cup)', cat: 'cup', icon: '🥇', years: [1909, 1948, 1963, 1977, 1983, 1985, 1990, 1994, 1996, 1999, 2004, 2016, 2024] },
        { name: 'Taça da Liga (EFL Cup)', cat: 'cup', icon: '🥈', years: [1992, 2006, 2009, 2010, 2017, 2023] },
        { name: 'Supertaça (Community Shield)', cat: 'cup', icon: '🛡️', years: [1908, 1911, 1952, 1956, 1957, '1965*', '1967*', '1977*', 1983, '1990*', 1993, 1994, 1996, 1997, 2003, 2007, 2008, 2010, 2011, 2013, 2016] },
        { name: 'Liga dos Campeões / TCE', cat: 'intl', icon: '⭐', years: [1968, 1999, 2008] },
        { name: 'Liga Europa', cat: 'intl', icon: '🌍', years: [2017] },
        { name: 'Taça das Taças', cat: 'intl', icon: '🌍', years: [1991] },
        { name: 'Supertaça Europeia', cat: 'intl', icon: '🌐', years: [1991] },
        { name: 'Intercontinental / Mundial Clubes', cat: 'intl', icon: '👑', years: [1999, 2008] }
      ]
    },
    'fc porto': {
      founded: 1893,
      city: 'Porto, Portugal',
      nickname: 'Os Dragões',
      summary: 'Fundado em 1893 na Invicta, o Futebol Clube do Porto é uma referência incontornável em Portugal e na Europa, sendo o clube português com mais troféus internacionais, incluindo duas Taças/Ligas dos Campeões e títulos mundiais.',
      trophies: [
        { name: 'Primeira Liga', cat: 'league', icon: '🏆', years: [1935, 1939, 1940, 1956, 1959, 1978, 1979, 1985, 1986, 1988, 1990, 1992, 1993, 1995, 1996, 1997, 1998, 1999, 2003, 2004, 2006, 2007, 2008, 2009, 2011, 2012, 2013, 2018, 2020, 2022] },
        { name: 'Taça de Portugal', cat: 'cup', icon: '🥇', years: [1956, 1958, 1968, 1977, 1984, 1988, 1991, 1994, 1998, 2000, 2001, 2003, 2006, 2009, 2010, 2011, 2020, 2022, 2023, 2024] },
        { name: 'Taça da Liga', cat: 'cup', icon: '🥈', years: [2023] },
        { name: 'Supertaça Cândido de Oliveira', cat: 'cup', icon: '🛡️', years: [1981, 1983, 1984, 1986, 1990, 1991, 1993, 1994, 1996, 1998, 1999, 2001, 2003, 2004, 2006, 2009, 2010, 2011, 2012, 2013, 2018, 2020, 2022, 2024] },
        { name: 'Campeonato de Portugal', cat: 'cup', icon: '🏅', years: [1922, 1925, 1932, 1937] },
        { name: 'Liga dos Campeões / TCE', cat: 'intl', icon: '⭐', years: [1987, 2004] },
        { name: 'Liga Europa / Taça UEFA', cat: 'intl', icon: '🌍', years: [2003, 2011] },
        { name: 'Supertaça Europeia', cat: 'intl', icon: '🌐', years: [1987] },
        { name: 'Taça Intercontinental', cat: 'intl', icon: '👑', years: [1987, 2004] }
      ]
    },
    'sl benfica': {
      founded: 1904,
      city: 'Lisboa, Portugal',
      nickname: 'As Águias',
      summary: 'Fundado em 1904 em Lisboa, o Sport Lisboa e Benfica é o clube mais titulado do campeonato português e bicampeão europeu na década de 1960. Conta com uma das maiores massas associativas do mundo e uma academia de formação de elite.',
      trophies: [
        { name: 'Primeira Liga', cat: 'league', icon: '🏆', years: [1936, 1937, 1938, 1942, 1943, 1945, 1950, 1955, 1957, 1960, 1961, 1963, 1964, 1965, 1967, 1968, 1969, 1971, 1972, 1973, 1975, 1976, 1977, 1981, 1983, 1984, 1987, 1989, 1991, 1994, 2005, 2010, 2014, 2015, 2016, 2017, 2019, 2023] },
        { name: 'Taça de Portugal', cat: 'cup', icon: '🥇', years: [1940, 1943, 1944, 1949, 1951, 1952, 1953, 1955, 1957, 1959, 1962, 1964, 1969, 1970, 1972, 1980, 1981, 1983, 1985, 1986, 1987, 1993, 1996, 2004, 2014, 2017] },
        { name: 'Taça da Liga', cat: 'cup', icon: '🥈', years: [2009, 2010, 2011, 2012, 2014, 2015, 2016, 2025] },
        { name: 'Supertaça Cândido de Oliveira', cat: 'cup', icon: '🛡️', years: [1980, 1985, 1989, 2005, 2014, 2016, 2017, 2019, 2023] },
        { name: 'Campeonato de Portugal', cat: 'cup', icon: '🏅', years: [1930, 1931, 1935] },
        { name: 'Taça dos Campeões Europeus', cat: 'intl', icon: '⭐', years: [1961, 1962] }
      ]
    },
    'sporting cp': {
      founded: 1906,
      city: 'Lisboa, Portugal',
      nickname: 'Os Leões',
      summary: 'Fundado em 1906 em Lisboa, o Sporting Clube de Portugal é um dos "Três Grandes" do futebol português e uma referência mundial na formação de talentos, tendo lançado vários vencedores da Bola de Ouro e estrelas internacionais.',
      trophies: [
        { name: 'Primeira Liga', cat: 'league', icon: '🏆', years: [1941, 1944, 1947, 1948, 1949, 1951, 1952, 1953, 1954, 1958, 1962, 1966, 1970, 1974, 1980, 1982, 2000, 2002, 2021, 2024, 2025] },
        { name: 'Taça de Portugal', cat: 'cup', icon: '🥇', years: [1941, 1945, 1946, 1948, 1954, 1963, 1971, 1973, 1974, 1978, 1982, 1995, 2002, 2007, 2008, 2015, 2019, 2025] },
        { name: 'Taça da Liga', cat: 'cup', icon: '🥈', years: [2018, 2019, 2021, 2022] },
        { name: 'Supertaça Cândido de Oliveira', cat: 'cup', icon: '🛡️', years: [1982, 1987, 1995, 2000, 2002, 2007, 2008, 2015, 2021] },
        { name: 'Campeonato de Portugal', cat: 'cup', icon: '🏅', years: [1923, 1934, 1936, 1938] },
        { name: 'Taça das Taças', cat: 'intl', icon: '🌍', years: [1964] }
      ]
    },
    'santa clara': {
      founded: 1921,
      city: 'Ponta Delgada, Açores',
      nickname: 'Os Açorianos',
      summary: 'Fundado em 1921 em São Miguel, o Clube Desportivo Santa Clara é o principal representante do futebol açoriano nas competições nacionais e europeias, reconhecido pela garra em casa no Estádio de São Miguel.',
      trophies: [
        { name: 'Segunda Liga (II Liga)', cat: 'league', icon: '🏆', years: [2001, 2024] }
      ]
    },
    'sc braga': {
      founded: 1921,
      city: 'Braga, Portugal',
      nickname: 'Os Arsenalistas',
      summary: 'Fundado em 1921, o Sporting Clube de Braga consolidou-se como a quarta força do futebol português, com presenças regulares nas provas da UEFA, conquistas na Taça de Portugal e Taça da Liga e uma infraestrutura desportiva de referência.',
      trophies: [
        { name: 'Taça de Portugal', cat: 'cup', icon: '🥇', years: [1966, 2016, 2021] },
        { name: 'Taça da Liga', cat: 'cup', icon: '🥈', years: [2013, 2020, 2024] },
        { name: 'Taça FPF (1.ª Divisão)', cat: 'cup', icon: '🏅', years: [1977] },
        { name: 'Taça Intertoto UEFA', cat: 'intl', icon: '🌍', years: [2008] }
      ]
    },
    'gil vicente': {
      founded: 1924,
      city: 'Barcelos, Portugal',
      nickname: 'Os Galos',
      summary: 'O Gil Vicente representa a cidade de Barcelos e joga no Estádio Cidade de Barcelos.',
      trophies: []
    },
    'fc barcelona': {
      founded: 1899,
      city: 'Barcelona, Espanha',
      nickname: 'Blaugrana',
      summary: 'Fundado em 1899, o FC Barcelona é mundialmente conhecido pelo lema "Més que un club", pelo estilo de posse e ataque apoiado na academia La Masia e por um palmarés repleto de títulos da La Liga e da Liga dos Campeões.',
      trophies: [
        { name: 'La Liga', cat: 'league', icon: '🏆', years: [1929, 1945, 1948, 1949, 1952, 1953, 1959, 1960, 1974, 1985, 1991, 1992, 1993, 1994, 1998, 1999, 2005, 2006, 2009, 2010, 2011, 2013, 2015, 2016, 2018, 2019, 2023, 2025] },
        { name: 'Copa del Rey', cat: 'cup', icon: '🥇', years: [1910, 1912, 1913, 1920, 1922, 1925, 1926, 1928, 1942, 1951, 1952, 1953, 1957, 1959, 1963, 1968, 1971, 1978, 1981, 1983, 1988, 1990, 1997, 1998, 2009, 2012, 2015, 2016, 2017, 2018, 2021, 2025] },
        { name: 'Supercopa de España', cat: 'cup', icon: '🛡️', years: [1983, 1991, 1992, 1994, 1996, 2005, 2006, 2009, 2010, 2011, 2013, 2016, 2018, 2023, 2025] },
        { name: 'Copa de la Liga', cat: 'cup', icon: '🥈', years: [1983, 1986] },
        { name: 'Liga dos Campeões / TCE', cat: 'intl', icon: '⭐', years: [1992, 2006, 2009, 2011, 2015] },
        { name: 'Taça das Taças', cat: 'intl', icon: '🌍', years: [1979, 1982, 1989, 1997] },
        { name: 'Supertaça Europeia', cat: 'intl', icon: '🌐', years: [1992, 1997, 2009, 2011, 2015] },
        { name: 'Mundial de Clubes', cat: 'intl', icon: '👑', years: [2009, 2011, 2015] }
      ]
    },
    'real madrid': {
      founded: 1902,
      city: 'Madrid, Espanha',
      nickname: 'Los Blancos',
      summary: 'Fundado em 1902, o Real Madrid é o clube mais galardoado da história da Liga dos Campeões e da La Liga. Reconhecido pela mentalidade vencedora no Santiago Bernabéu, reuniu ao longo das décadas alguns dos maiores nomes do futebol mundial.',
      trophies: [
        { name: 'La Liga', cat: 'league', icon: '🏆', years: [1932, 1933, 1954, 1955, 1957, 1958, 1961, 1962, 1963, 1964, 1965, 1967, 1968, 1969, 1972, 1975, 1976, 1978, 1979, 1980, 1986, 1987, 1988, 1989, 1990, 1995, 1997, 2001, 2003, 2007, 2008, 2012, 2017, 2020, 2022, 2024] },
        { name: 'Copa del Rey', cat: 'cup', icon: '🥇', years: [1905, 1906, 1907, 1908, 1917, 1934, 1936, 1946, 1947, 1962, 1970, 1974, 1975, 1980, 1982, 1989, 1993, 2011, 2014, 2023] },
        { name: 'Supercopa de España', cat: 'cup', icon: '🛡️', years: [1988, 1989, 1990, 1993, 1997, 2001, 2003, 2008, 2012, 2017, 2020, 2022, 2024] },
        { name: 'Copa de la Liga', cat: 'cup', icon: '🥈', years: [1985] },
        { name: 'Liga dos Campeões / TCE', cat: 'intl', icon: '⭐', years: [1956, 1957, 1958, 1959, 1960, 1966, 1998, 2000, 2002, 2014, 2016, 2017, 2018, 2022, 2024] },
        { name: 'Liga Europa / Taça UEFA', cat: 'intl', icon: '🌍', years: [1985, 1986] },
        { name: 'Supertaça Europeia', cat: 'intl', icon: '🌐', years: [2002, 2014, 2016, 2017, 2022, 2024] },
        { name: 'Intercontinental / Mundial Clubes', cat: 'intl', icon: '👑', years: [1960, 1998, 2002, 2014, 2016, 2017, 2018, 2022, 2024] }
      ]
    },
    'atletico de madrid': {
      founded: 1903,
      city: 'Madrid, Espanha',
      nickname: 'Los Colchoneros',
      summary: 'Fundado em 1903, o Atlético de Madrid destaca-se pela garra competitiva, solidez tática e paixão incondicional dos seus adeptos. É um dos grandes protagonistas de Espanha e presença habitual nas fases decisivas da Europa.',
      trophies: [
        { name: 'La Liga', cat: 'league', icon: '🏆', years: [1940, 1941, 1950, 1951, 1966, 1970, 1973, 1977, 1996, 2014, 2021] },
        { name: 'Copa del Rey', cat: 'cup', icon: '🥇', years: [1960, 1961, 1965, 1972, 1976, 1985, 1991, 1992, 1996, 2013] },
        { name: 'Supercopa de España', cat: 'cup', icon: '🛡️', years: [1985, 2014] },
        { name: 'Liga Europa', cat: 'intl', icon: '🌍', years: [2010, 2012, 2018] },
        { name: 'Taça das Taças', cat: 'intl', icon: '🌍', years: [1962] },
        { name: 'Supertaça Europeia', cat: 'intl', icon: '🌐', years: [2010, 2012, 2018] },
        { name: 'Taça Intercontinental', cat: 'intl', icon: '👑', years: [1974] }
      ]
    },
    'real betis': {
      founded: 1907,
      city: 'Sevilha, Espanha',
      nickname: 'Los Verdiblancos',
      summary: 'Fundado em 1907 em Sevilha, o Real Betis Balompié é celebrado pela massa adepta apaixonada do Benito Villamarín, pelo futebol técnico e pela rivalidade histórica no dérbi sevilhano.',
      trophies: [
        { name: 'La Liga', cat: 'league', icon: '🏆', years: [1935] },
        { name: 'Copa del Rey', cat: 'cup', icon: '🥇', years: [1977, 2005, 2022] }
      ]
    },
    'sevilla': {
      founded: 1890,
      city: 'Sevilha, Espanha',
      nickname: 'Los Nervionenses',
      summary: 'Fundado em 1890, o Sevilla FC é um dos clubes mais antigos de Espanha e o recordista absoluto de títulos da Liga Europa, construindo uma reputação lendária nas noites europeias no Ramón Sánchez-Pizjuán.',
      trophies: [
        { name: 'La Liga', cat: 'league', icon: '🏆', years: [1946] },
        { name: 'Copa del Rey', cat: 'cup', icon: '🥇', years: [1935, 1939, 1948, 2007, 2010] },
        { name: 'Supercopa de España', cat: 'cup', icon: '🛡️', years: [2007] },
        { name: 'Liga Europa / Taça UEFA', cat: 'intl', icon: '🌍', years: [2006, 2007, 2014, 2015, 2016, 2020, 2023] },
        { name: 'Supertaça Europeia', cat: 'intl', icon: '🌐', years: [2006] }
      ]
    },
    'athletic club': {
      founded: 1898,
      city: 'Bilbau, Espanha',
      nickname: 'Los Leones',
      summary: 'Fundado em 1898 no País Basco, o Athletic Club é um dos únicos clubes que nunca desceu de divisão na La Liga e mantém orgulhosamente a filosofia histórica de competir exclusivamente com jogadores nascidos ou formados no território basco.',
      trophies: [
        { name: 'La Liga', cat: 'league', icon: '🏆', years: [1930, 1931, 1934, 1936, 1943, 1956, 1983, 1984] },
        { name: 'Copa del Rey', cat: 'cup', icon: '🥇', years: [1903, 1904, 1910, 1911, 1914, 1915, 1916, 1921, 1923, 1930, 1931, 1932, 1933, 1943, 1944, 1945, 1950, 1955, 1956, 1958, 1969, 1973, 1984, 2024] },
        { name: 'Supercopa de España', cat: 'cup', icon: '🛡️', years: [1984, 2015, 2021] }
      ]
    }
  };

  let latestClubData = null;

  const prevFetch = window.fetch.bind(window);
  window.fetch = async (...args) => {
    const res = await prevFetch(...args);
    try {
      const url = typeof args[0] === 'string' ? args[0] : (args[0] && args[0].url) || '';
      if (/\/api\/teams\/[^/?#]+$/.test(url) && res.ok) {
        const clone = res.clone();
        clone.json().then((data) => {
          if (data && data.name) {
            latestClubData = data;
            setTimeout(injectClubProfile, 40);
          }
        }).catch(() => {});
      }
    } catch (_) {}
    return res;
  };

  function normalizeName(str) {
    return (str || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();
  }

  function findProfile(name) {
    const key = normalizeName(name);
    if (CLUB_PROFILES[key]) return CLUB_PROFILES[key];
    const match = Object.keys(CLUB_PROFILES).find((k) => key.includes(k) || k.includes(key));
    return match ? CLUB_PROFILES[match] : null;
  }

  function parseMarketValueToEur(raw) {
    if (raw === null || raw === undefined) return 0;
    if (typeof raw === 'number' && Number.isFinite(raw)) return raw;

    const str = String(raw).trim();
    if (!str || /falta|n\/d|desconhecido|-/i.test(str)) return 0;

    const lower = str.toLowerCase();
    let mult = 1;
    if (/\b(mil\s*m|bn|b)\b/i.test(lower) || /[\d.,]\s*b\b/i.test(lower)) {
      mult = 1e9;
    } else if (/m\b|milh/i.test(lower)) {
      mult = 1e6;
    } else if (/k\b|mil\b/i.test(lower)) {
      mult = 1e3;
    }

    const numMatch = lower.match(/[\d.,]+/);
    if (!numMatch) return 0;

    let numStr = numMatch[0];
    if (mult > 1) {
      numStr = numStr.replace(',', '.');
      const parts = numStr.split('.');
      if (parts.length > 2) numStr = parts.slice(0, -1).join('') + '.' + parts[parts.length - 1];
    } else {
      numStr = numStr.replace(/[.,](?=\d{3}\b)/g, '').replace(',', '.');
    }

    const val = parseFloat(numStr);
    return Number.isFinite(val) ? Math.round(val * mult) : 0;
  }

  function formatCompactEur(totalEur) {
    if (!totalEur || totalEur <= 0) return 'Dados em falta';
    if (totalEur >= 1e6) {
      const mVal = totalEur / 1e6;
      return `€${mVal.toLocaleString('pt-PT', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}M`;
    }
    if (totalEur >= 1e3) {
      const kVal = totalEur / 1e3;
      return `€${Math.round(kVal).toLocaleString('pt-PT')}k`;
    }
    return `€${totalEur.toLocaleString('pt-PT')}`;
  }

  function formatFullEur(totalEur) {
    if (!totalEur || totalEur <= 0) return '';
    return `€${Math.round(totalEur).toLocaleString('pt-PT')}`;
  }

  function computeSquadMarketTotals(detailSec, clubName) {
    let players = [];
    if (latestClubData && normalizeName(latestClubData.name) === normalizeName(clubName) && Array.isArray(latestClubData.players)) {
      players = latestClubData.players;
    }

    let totalEur = 0;
    let valuedCount = 0;

    if (players.length > 0) {
      for (const p of players) {
        const eur = parseMarketValueToEur(p.marketValue);
        if (eur > 0) {
          totalEur += eur;
          valuedCount++;
        }
      }
      return { totalEur, valuedCount, totalPlayers: players.length };
    }

    const rows = detailSec.querySelectorAll('tbody tr');
    rows.forEach((tr) => {
      const cells = tr.querySelectorAll('td');
      if (cells.length) {
        const eur = parseMarketValueToEur(cells[cells.length - 1].textContent);
        if (eur > 0) {
          totalEur += eur;
          valuedCount++;
        }
      }
    });
    return { totalEur, valuedCount, totalPlayers: rows.length };
  }

  function computeTrophyCounts(trophies = []) {
    let total = 0;
    let leagues = 0;
    let cups = 0;
    let intl = 0;
    let hasShared = false;

    trophies.forEach((t) => {
      const c = Array.isArray(t.years) ? t.years.length : 0;
      total += c;
      if (t.cat === 'league') leagues += c;
      else if (t.cat === 'cup') cups += c;
      else if (t.cat === 'intl') intl += c;
      if ((t.years || []).some((y) => String(y).includes('*'))) hasShared = true;
    });

    return { total, leagues, cups, intl, hasShared };
  }

  function buildTrophiesSectionHtml(profile) {
    const trophies = profile?.trophies || [];
    if (!trophies.length) return '';

    const stats = computeTrophyCounts(trophies);

    const itemsHtml = trophies.map((t) => {
      const years = Array.isArray(t.years) ? t.years : [];
      const count = years.length;
      const latestYear = years.length ? String(years[years.length - 1]).replace('*', '') : '—';

      const chipsHtml = years.map((y, yi) => {
        const isLatest = yi === years.length - 1 ? ' is-latest' : '';
        return `<span class="trophy-year-chip${isLatest}">${y}</span>`;
      }).join('');

      return `
        <details class="trophy-item">
          <summary>
            <div class="trophy-item-left">
              <span class="trophy-icon">${t.icon || '🏆'}</span>
              <div class="trophy-name-wrap">
                <span class="trophy-name">${t.name}</span>
                <span class="trophy-last">Último: ${latestYear}</span>
              </div>
            </div>
            <div class="trophy-item-right">
              <span class="trophy-count-badge">${count}</span>
              <span class="trophy-chevron">▼</span>
            </div>
          </summary>
          <div class="trophy-years-wrap">
            ${chipsHtml}
          </div>
        </details>
      `;
    }).join('');

    const sharedNote = stats.hasShared
      ? ' • <strong>*</strong> Título partilhado.'
      : '';

    return `
      <div class="club-trophies-section" id="clubTrophiesAnchor">
        <div class="club-trophies-head">
          <div class="club-trophies-title">
            <h4>🏆 Palmarés &amp; Troféus</h4>
            <span class="club-trophies-ref">${TROPHY_REF_LABEL}</span>
          </div>
          <div class="club-trophies-actions">
            <button type="button" class="club-trophies-more-btn" data-open="0" aria-expanded="false" aria-controls="clubTrophiesPanel">
              <span class="more-label">Ver mais</span>
              <span class="more-chevron" aria-hidden="true"></span>
            </button>
          </div>
        </div>

        <div class="club-trophies-summary">
          <div class="trophy-sum-box is-total">
            <span>Total</span>
            <strong>${stats.total}</strong>
          </div>
          <div class="trophy-sum-box">
            <span>Ligas</span>
            <strong>${stats.leagues}</strong>
          </div>
          <div class="trophy-sum-box">
            <span>Taças &amp; Supertaças</span>
            <strong>${stats.cups}</strong>
          </div>
          <div class="trophy-sum-box">
            <span>Internacionais</span>
            <strong>${stats.intl}</strong>
          </div>
        </div>

        <div class="club-trophies-panel" id="clubTrophiesPanel">
          <div class="club-trophies-panel-inner">
            <div class="club-trophies-toolbar">
              <span class="club-trophies-hint">Clica numa competição para ver os anos</span>
              <button type="button" class="club-trophies-toggle-all" data-expanded="0">Ver anos</button>
            </div>

            <div class="club-trophies-grid">
              ${itemsHtml}
            </div>

            <p class="trophy-footnote">
              Contagem confirmada até maio de 2025 (fim da época 2024/25) — conquistas posteriores (verão de 2025 e época 2025/26) não estão incluídas${sharedNote}
            </p>
          </div>
        </div>
      </div>
    `;
  }

  function injectClubProfile() {
    const detailSec = document.getElementById('clubDetailSection');
    if (!detailSec || detailSec.style.display === 'none') return;

    const header = detailSec.querySelector('.club-detail-header');
    if (!header) return;

    const nameEl = header.querySelector('h2');
    if (!nameEl) return;
    const clubName = nameEl.textContent.trim();
    if (!clubName) return;

    const profile = findProfile(clubName);
    const trophyStats = computeTrophyCounts(profile?.trophies || []);
    const { totalEur, valuedCount } = computeSquadMarketTotals(detailSec, clubName);
    const totalCompact = formatCompactEur(totalEur);
    const avgEur = valuedCount > 0 ? Math.round(totalEur / valuedCount) : 0;
    const currentYear = new Date().getFullYear();

    // 1) Adicionar pills ao cabeçalho apenas quando existem dados reais
    const statsWrap = header.querySelector('.club-header-stats');
    if (statsWrap && !statsWrap.dataset.profileEnhanced) {
      statsWrap.dataset.profileEnhanced = '1';

      if (profile?.founded) {
        const foundedPill = document.createElement('div');
        foundedPill.className = 'stat-pill';
        foundedPill.innerHTML = `<span>Fundado em</span><strong>${profile.founded}</strong>`;
        statsWrap.appendChild(foundedPill);
      }

      if (trophyStats.total > 0) {
        const trophyPill = document.createElement('div');
        trophyPill.className = 'stat-pill club-trophy-pill';
        trophyPill.title = 'Clica para ver o palmarés completo e os anos';
        trophyPill.innerHTML = `<span>Troféus</span><strong>🏆 ${trophyStats.total}</strong>`;
        trophyPill.addEventListener('click', () => {
          const anchor = detailSec.querySelector('#clubTrophiesAnchor');
          const panel = detailSec.querySelector('#clubTrophiesPanel');
          const moreBtn = detailSec.querySelector('.club-trophies-more-btn');
          if (panel && !panel.classList.contains('is-open')) {
            panel.classList.add('is-open');
            if (moreBtn) {
              moreBtn.dataset.open = '1';
              moreBtn.setAttribute('aria-expanded', 'true');
              const label = moreBtn.querySelector('.more-label');
              if (label) label.textContent = 'Ver menos';
            }
          }
          if (anchor) anchor.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
        statsWrap.appendChild(trophyPill);
      }

      if (totalEur > 0) {
        const valuePill = document.createElement('div');
        valuePill.className = 'stat-pill club-value-pill';
        valuePill.title = `Soma oficial do plantel: ${formatFullEur(totalEur)}`;
        valuePill.innerHTML = `<span>Valor Total</span><strong>${totalCompact}</strong>`;
        statsWrap.appendChild(valuePill);
      }
    }

    // 2) Inserir cartão "Sobre o Clube" + apenas métricas com dados reais
    if (!detailSec.querySelector('.club-about-card')) {
      const aboutCard = document.createElement('div');
      aboutCard.className = 'card club-about-card';

      const foundedChipHtml = profile?.founded
        ? `<span class="club-founded-chip">🏛️ Fundado em ${profile.founded}</span>`
        : '';
      const ageText = profile?.founded ? `${currentYear - profile.founded} anos de história` : '';
      const nickHtml = profile?.nickname ? `<span class="club-nickname-tag">• ${profile.nickname}</span>` : '';
      const summaryText = profile?.summary
        || `${clubName} compete oficialmente na época 2026/27. Consulta abaixo o treinador, plantel e estatísticas atualizadas.`;

      const metricBoxes = [];

      if (profile?.founded) {
        metricBoxes.push(`
          <div class="club-metric-box">
            <span>Fundação</span>
            <strong>${profile.founded}</strong>
            ${profile.city ? `<small>${profile.city}</small>` : ''}
          </div>
        `);
      }

      if (trophyStats.total > 0) {
        const parts = [];
        if (trophyStats.leagues > 0) parts.push(`${trophyStats.leagues} ligas`);
        if (trophyStats.cups > 0) parts.push(`${trophyStats.cups} taças`);
        if (trophyStats.intl > 0) parts.push(`${trophyStats.intl} int.`);
        metricBoxes.push(`
          <div class="club-metric-box">
            <span>Troféus</span>
            <strong>🏆 ${trophyStats.total}</strong>
            ${parts.length ? `<small>${parts.join(' • ')}</small>` : ''}
          </div>
        `);
      }

      if (totalEur > 0) {
        const playersLabel = valuedCount === 1 ? 'jogador' : 'jogadores';
        metricBoxes.push(`
          <div class="club-metric-box">
            <span>Valor Total do Plantel</span>
            <strong>${totalCompact}</strong>
            <small>${formatFullEur(totalEur)} (${valuedCount} ${playersLabel})</small>
          </div>
        `);
      }

      if (avgEur > 0) {
        metricBoxes.push(`
          <div class="club-metric-box">
            <span>Média por Jogador</span>
            <strong>${formatCompactEur(avgEur)}</strong>
            <small>Valor médio estimado</small>
          </div>
        `);
      }

      const metricsHtml = metricBoxes.length
        ? `<div class="club-about-metrics" data-count="${metricBoxes.length}">${metricBoxes.join('')}</div>`
        : '';

      const trophiesHtml = buildTrophiesSectionHtml(profile);

      aboutCard.innerHTML = `
        <div class="club-about-head">
          <div class="club-about-title">
            <h3>Sobre o Clube</h3>
            ${foundedChipHtml}
            ${nickHtml}
          </div>
          ${ageText ? `<small class="club-nickname-tag">${ageText}</small>` : ''}
        </div>

        <p class="club-about-text">${summaryText}</p>

        ${metricsHtml}
        ${trophiesHtml}
      `;

      // === TROPHIES-LISTENERS ===
      const moreBtn = aboutCard.querySelector('.club-trophies-more-btn');
      const panel = aboutCard.querySelector('#clubTrophiesPanel');
      if (moreBtn && panel) {
        moreBtn.addEventListener('click', () => {
          const open = moreBtn.dataset.open !== '1';
          panel.classList.toggle('is-open', open);
          moreBtn.dataset.open = open ? '1' : '0';
          moreBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
          const label = moreBtn.querySelector('.more-label');
          if (label) label.textContent = open ? 'Ver menos' : 'Ver mais';
        });
      }

      const toggleAllBtn = aboutCard.querySelector('.club-trophies-toggle-all');
      if (toggleAllBtn) {
        toggleAllBtn.addEventListener('click', () => {
          const allDetails = aboutCard.querySelectorAll('.trophy-item');
          const expand = toggleAllBtn.dataset.expanded !== '1';
          allDetails.forEach((d) => { d.open = expand; });
          toggleAllBtn.dataset.expanded = expand ? '1' : '0';
          toggleAllBtn.textContent = expand ? 'Ocultar anos' : 'Ver anos';
        });
      }

      header.insertAdjacentElement('afterend', aboutCard);
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    const detailSec = document.getElementById('clubDetailSection');
    if (!detailSec) return;
    const obs = new MutationObserver(() => injectClubProfile());
    obs.observe(detailSec, { childList: true, subtree: true, attributes: true, attributeFilter: ['style'] });
  });
})();



