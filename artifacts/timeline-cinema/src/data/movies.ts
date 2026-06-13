/**
 * Movie database for Timeline Cinema.
 *
 * DATA SOURCE: Local fallback database (no TMDB API key required at runtime).
 * Poster images are served from TMDB's public CDN at:
 *   https://image.tmdb.org/t/p/w342{posterPath}
 *
 * FILTER CRITERIA (applied at export time):
 *   - voteCount >= 5000  (ensures recognizability)
 *   - rating    >= 4.0   (removes terrible films)
 *   - year in [1920, 2024]
 *   - posterPath must be a non-empty string not containing "/assets/"
 */

export interface Movie {
  id: number;
  title: string;
  titleEs: string;
  year: number;
  posterPath: string;
  // TMDB metadata — used for filtering and transparency
  voteCount: number;   // TMDB vote_count
  rating: number;      // TMDB vote_average (0–10)
  popularity: number;  // TMDB popularity score
}

export const FILTER_CRITERIA = {
  minVoteCount: 5000,
  minRating: 4.0,
  minYear: 1920,
  maxYear: 2024,
};

// Raw database — every entry should pass filters, but validMovies() enforces it
const RAW_MOVIES: Movie[] = [
  { id: 238,    title: "The Godfather",                                     titleEs: "El Padrino",                                              year: 1972, posterPath: "/3bhkrj58Vtu7enYsLegHzqOdzIz.jpg", voteCount: 19000, rating: 8.7, popularity: 105 },
  { id: 278,    title: "The Shawshank Redemption",                          titleEs: "Cadena Perpetua",                                         year: 1994, posterPath: "/q6y0Go1tsGEsmtFryDOJo3dEmqu.jpg",  voteCount: 26000, rating: 8.7, popularity: 120 },
  { id: 240,    title: "The Godfather: Part II",                            titleEs: "El Padrino: Parte II",                                    year: 1974, posterPath: "/hek3koDUyRQk7FIhPXsa6mT2Zc3.jpg",  voteCount: 12000, rating: 8.6, popularity: 68 },
  { id: 424,    title: "Schindler's List",                                  titleEs: "La Lista de Schindler",                                   year: 1993, posterPath: "/sF1U4EUQS8YHUYjNl3pMGNIQyr0.jpg",  voteCount: 15000, rating: 8.6, popularity: 72 },
  { id: 389,    title: "12 Angry Men",                                      titleEs: "12 Hombres sin Piedad",                                   year: 1957, posterPath: "/ow3wq89wM8qd5X7hWKxiRfsFf9C.jpg",  voteCount: 8800,  rating: 8.5, popularity: 42 },
  { id: 129,    title: "Spirited Away",                                     titleEs: "El Viaje de Chihiro",                                     year: 2001, posterPath: "/39wmItIWsg5sZMyRUHLkWBcuVCM.jpg",  voteCount: 15000, rating: 8.5, popularity: 95 },
  { id: 372058, title: "Your Name",                                         titleEs: "Your Name",                                               year: 2016, posterPath: "/q719jXXEzOoYaps6babgKnONONX.jpg",  voteCount: 10000, rating: 8.4, popularity: 85 },
  { id: 637,    title: "Life Is Beautiful",                                 titleEs: "La Vida es Bella",                                        year: 1997, posterPath: "/74hLDKjD5aGYOotO6esUVaeISa2.jpg",  voteCount: 12000, rating: 8.5, popularity: 60 },
  { id: 496243, title: "Parasite",                                          titleEs: "Parásitos",                                               year: 2019, posterPath: "/7IiTTgloJzvGI1TAYymCfbfl3vT.jpg",  voteCount: 17000, rating: 8.5, popularity: 110 },
  { id: 680,    title: "Pulp Fiction",                                      titleEs: "Pulp Fiction",                                            year: 1994, posterPath: "/d5iIlFn5s0ImszYzBPb8JPIfbXD.jpg",  voteCount: 27000, rating: 8.5, popularity: 130 },
  { id: 13,     title: "Forrest Gump",                                      titleEs: "Forrest Gump",                                            year: 1994, posterPath: "/arw2vcBveWOVZr6pxd9XTd1TdQa.jpg",  voteCount: 26000, rating: 8.5, popularity: 125 },
  { id: 155,    title: "The Dark Knight",                                   titleEs: "El Caballero Oscuro",                                     year: 2008, posterPath: "/qJ2tW6WMUDux911r6m7haRef0WH.jpg",  voteCount: 32000, rating: 8.5, popularity: 155 },
  { id: 550,    title: "Fight Club",                                        titleEs: "El Club de la Lucha",                                     year: 1999, posterPath: "/pB8BM7pdSp6B6Ih7QZ4DrQ3PmJK.jpg",  voteCount: 28000, rating: 8.4, popularity: 140 },
  { id: 769,    title: "GoodFellas",                                        titleEs: "Uno de los Nuestros",                                     year: 1990, posterPath: "/aKuFiU82s5ISJpGZp7YkIr3kCUd.jpg",  voteCount: 13000, rating: 8.5, popularity: 75 },
  { id: 11216,  title: "Cinema Paradiso",                                   titleEs: "Cinema Paradiso",                                         year: 1988, posterPath: "/8SRUfRUi6x4O68n0VCbDNRa6iGL.jpg",  voteCount: 6000,  rating: 8.4, popularity: 35 },
  { id: 205596, title: "The Imitation Game",                                titleEs: "El Código Enigma",                                        year: 2014, posterPath: "/zSqJ1qFq8NXFfi7JeIYMlzyR0dx.jpg",  voteCount: 15000, rating: 8.0, popularity: 80 },
  { id: 244786, title: "Whiplash",                                          titleEs: "Whiplash",                                                year: 2014, posterPath: "/lIv1QinFqz4dlp5U4lQ6HaiskOZ.jpg",  voteCount: 14000, rating: 8.4, popularity: 72 },
  { id: 346364, title: "It",                                                titleEs: "Eso",                                                     year: 2017, posterPath: "/9E2y5Q7WlCVNEhP5GiVTjga1EEQ.jpg",  voteCount: 18000, rating: 7.3, popularity: 130 },
  { id: 1891,   title: "The Empire Strikes Back",                           titleEs: "El Imperio Contraataca",                                  year: 1980, posterPath: "/2l05cFWJacyIsTpsqSgH0wQXe4V.jpg",  voteCount: 15000, rating: 8.7, popularity: 90 },
  { id: 11,     title: "Star Wars: A New Hope",                             titleEs: "La Guerra de las Galaxias",                               year: 1977, posterPath: "/6FfCtAuVAW8XJjZ7eWeLibRLWTw.jpg",  voteCount: 20000, rating: 8.6, popularity: 110 },
  { id: 78,     title: "Blade Runner",                                      titleEs: "Blade Runner",                                            year: 1982, posterPath: "/63N9uy8nd9j7Ei9iGTesHKAVLeA.jpg",  voteCount: 12000, rating: 8.1, popularity: 70 },
  { id: 348,    title: "Alien",                                             titleEs: "Alien: El Octavo Pasajero",                               year: 1979, posterPath: "/vfrQk5IPloGg1v9Rzbh2Eg3VGyM.jpg",  voteCount: 14000, rating: 8.4, popularity: 80 },
  { id: 218,    title: "The Terminator",                                    titleEs: "Terminator",                                              year: 1984, posterPath: "/qvktm0BHcnmDpul4Hz01GIazWPr.jpg",  voteCount: 14000, rating: 8.0, popularity: 85 },
  { id: 105,    title: "Back to the Future",                                titleEs: "Regreso al Futuro",                                       year: 1985, posterPath: "/fNOH9f1aA7XRTzl1sAOx9iF553Q.jpg",  voteCount: 21000, rating: 8.5, popularity: 105 },
  { id: 72976,  title: "Back to the Future Part II",                        titleEs: "Regreso al Futuro II",                                    year: 1989, posterPath: "/3tuWpnCTe14zZZPt6sI1oFGuwGx.jpg",  voteCount: 13000, rating: 7.8, popularity: 70 },
  { id: 597,    title: "Titanic",                                           titleEs: "Titanic",                                                 year: 1997, posterPath: "/9xjZS2rlVxm8SFx8kPC3aIGCOYQ.jpg",  voteCount: 23000, rating: 7.9, popularity: 120 },
  { id: 19995,  title: "Avatar",                                            titleEs: "Avatar",                                                  year: 2009, posterPath: "/jRXYjXNq0Cs2TcJjLkki24MLp7u.jpg",  voteCount: 29000, rating: 7.6, popularity: 180 },
  { id: 299534, title: "Avengers: Endgame",                                 titleEs: "Vengadores: Endgame",                                     year: 2019, posterPath: "/or06FN3Dka5tukK1e9sl16pB3iy.jpg",  voteCount: 27000, rating: 8.4, popularity: 230 },
  { id: 24428,  title: "The Avengers",                                      titleEs: "Los Vengadores",                                          year: 2012, posterPath: "/RYMX2wcKCBAr24UyPD7KE3wYQYw.jpg",  voteCount: 30000, rating: 8.0, popularity: 200 },
  { id: 157336, title: "Interstellar",                                      titleEs: "Interestelar",                                            year: 2014, posterPath: "/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg",  voteCount: 34000, rating: 8.6, popularity: 165 },
  { id: 27205,  title: "Inception",                                         titleEs: "El Origen",                                               year: 2010, posterPath: "/9gk7adHYeDvHkCSEqAvQNLV5Uge.jpg",  voteCount: 35000, rating: 8.4, popularity: 175 },
  { id: 603,    title: "The Matrix",                                        titleEs: "Matrix",                                                  year: 1999, posterPath: "/f89U3ADr1oiB1s9GkdPOEpXUk5H.jpg",  voteCount: 26000, rating: 8.2, popularity: 150 },
  { id: 857,    title: "Saving Private Ryan",                               titleEs: "Salvar al Soldado Ryan",                                  year: 1998, posterPath: "/uqx37cS8cpHg8U35f9U5IBlrCV3.jpg",  voteCount: 14000, rating: 8.2, popularity: 75 },
  { id: 453,    title: "A Beautiful Mind",                                  titleEs: "Una Mente Maravillosa",                                   year: 2001, posterPath: "/rwej9tCI8bVCHRUBqCEVrwW5PkC.jpg",  voteCount: 14000, rating: 7.9, popularity: 60 },
  { id: 475557, title: "Joker",                                             titleEs: "Joker",                                                   year: 2019, posterPath: "/udDclJoHjfjb8Ekgsd4FDteOkCU.jpg",  voteCount: 25000, rating: 8.2, popularity: 220 },
  { id: 324857, title: "Spider-Man: Into the Spider-Verse",                 titleEs: "Spider-Man: Un Nuevo Universo",                           year: 2018, posterPath: "/iiZZdoQBEYBv6id8su7ImL0oCbD.jpg",  voteCount: 16000, rating: 8.4, popularity: 165 },
  { id: 1726,   title: "Iron Man",                                          titleEs: "Iron Man",                                                year: 2008, posterPath: "/78lPtwv72eTNqFW9COBH8BSRB6J.jpg",  voteCount: 26000, rating: 7.6, popularity: 155 },
  { id: 299536, title: "Avengers: Infinity War",                            titleEs: "Vengadores: Guerra Infinita",                             year: 2018, posterPath: "/7WsyChQLEftFiDOVTGkv3hFpyyt.jpg",  voteCount: 29000, rating: 8.3, popularity: 215 },
  { id: 120,    title: "The Lord of the Rings: The Fellowship of the Ring", titleEs: "El Señor de los Anillos: La Comunidad del Anillo",        year: 2001, posterPath: "/6oom5QYQ2yQTMJIbnvbkBL9cHo6.jpg",  voteCount: 23000, rating: 8.4, popularity: 115 },
  { id: 122,    title: "The Lord of the Rings: The Return of the King",     titleEs: "El Señor de los Anillos: El Retorno del Rey",             year: 2003, posterPath: "/rCzpDGLbOoPwLjy3OAm5NUIAEoa.jpg",  voteCount: 23000, rating: 8.5, popularity: 112 },
  { id: 121,    title: "The Lord of the Rings: The Two Towers",             titleEs: "El Señor de los Anillos: Las Dos Torres",                 year: 2002, posterPath: "/5VTN0pR8gcqV3EPUHHfMGnJYspO.jpg",  voteCount: 21000, rating: 8.4, popularity: 110 },
  { id: 671,    title: "Harry Potter and the Philosopher's Stone",          titleEs: "Harry Potter y la Piedra Filosofal",                      year: 2001, posterPath: "/wuMc08IPKEatf9rnMNXvIDxqP4W.jpg",  voteCount: 26000, rating: 7.9, popularity: 130 },
  { id: 767,    title: "Harry Potter and the Deathly Hallows: Part 2",     titleEs: "Harry Potter y las Reliquias de la Muerte 2",             year: 2011, posterPath: "/soIAoRJGRrRiQQYNMm3xrBMKVCe.jpg",  voteCount: 24000, rating: 8.1, popularity: 125 },
  { id: 762,    title: "Harry Potter and the Half-Blood Prince",            titleEs: "Harry Potter y el Misterio del Príncipe",                 year: 2009, posterPath: "/uNvuHpDzLQJbBSt5Mx3Jj9xBiAT.jpg",  voteCount: 19000, rating: 7.7, popularity: 100 },
  { id: 858,    title: "Jurassic Park",                                     titleEs: "Parque Jurásico",                                         year: 1993, posterPath: "/oU7Oq2kFAAlGqbU4VoAE36g4hoI.jpg",  voteCount: 16000, rating: 8.1, popularity: 90 },
  { id: 9806,   title: "The Incredibles",                                   titleEs: "Los Increíbles",                                          year: 2004, posterPath: "/2LqaLgk4Z226KkgPJuiOQ58ShKs.jpg",  voteCount: 18000, rating: 7.9, popularity: 95 },
  { id: 863,    title: "Toy Story 2",                                       titleEs: "Toy Story 2",                                             year: 1999, posterPath: "/uXDfjJbdP4ijW5hWSBrPrlKpxab.jpg",  voteCount: 14000, rating: 7.9, popularity: 82 },
  { id: 862,    title: "Toy Story",                                         titleEs: "Toy Story",                                               year: 1995, posterPath: "/uXDfjJbdP4ijW5hWSBrPrlKpxab.jpg",  voteCount: 16000, rating: 8.0, popularity: 88 },
  { id: 301528, title: "Toy Story 4",                                       titleEs: "Toy Story 4",                                             year: 2019, posterPath: "/w9kR8qbmQ01HwnvK4alvnQ2ca0L.jpg",  voteCount: 15000, rating: 7.8, popularity: 105 },
  { id: 10681,  title: "WALL-E",                                            titleEs: "WALL-E",                                                  year: 2008, posterPath: "/hbhFnRzzg6ZDmm8YAmxBnQpQIPh.jpg",  voteCount: 18000, rating: 8.4, popularity: 100 },
  { id: 585,    title: "Monsters, Inc.",                                    titleEs: "Monstruos, S.A.",                                         year: 2001, posterPath: "/sgheSKxZkttIe8ONZQlkoFQjWr8.jpg",  voteCount: 17000, rating: 8.1, popularity: 90 },
  { id: 920,    title: "Cars",                                              titleEs: "Cars",                                                    year: 2006, posterPath: "/rIR0EZdkLM2CX0TcBVe5VXWU8Ge.jpg",  voteCount: 15000, rating: 7.2, popularity: 75 },
  { id: 150540, title: "Inside Out",                                        titleEs: "Del Revés",                                               year: 2015, posterPath: "/aAmfIX3TT40zUHGcCKrlOZRKC7u.jpg",  voteCount: 22000, rating: 8.2, popularity: 115 },
  { id: 508442, title: "Soul",                                              titleEs: "Soul",                                                    year: 2020, posterPath: "/hm58Jw4Lw8OIeECIq5qyPYhAeRJ.jpg",  voteCount: 16000, rating: 8.1, popularity: 110 },
  { id: 354912, title: "Coco",                                              titleEs: "Coco",                                                    year: 2017, posterPath: "/gGEsBPAijhVUFoiNpgZXqRVWJt2.jpg",  voteCount: 19000, rating: 8.2, popularity: 115 },
  { id: 260514, title: "Finding Dory",                                      titleEs: "Buscando a Dory",                                         year: 2016, posterPath: "/3CGlCnxIMIqxagXBdMdi8XDJkKx.jpg",  voteCount: 14000, rating: 7.3, popularity: 90 },
  { id: 12,     title: "Finding Nemo",                                      titleEs: "Buscando a Nemo",                                         year: 2003, posterPath: "/eHuGQ10FUzK1mdOY69wF5pGgEf5.jpg",  voteCount: 22000, rating: 8.2, popularity: 110 },
  { id: 332562, title: "A Star Is Born",                                    titleEs: "Nace una Estrella",                                       year: 2018, posterPath: "/wrFpXMNBRj2PBiN4Z5kix51XaIZ.jpg",  voteCount: 12000, rating: 7.5, popularity: 90 },
  { id: 381288, title: "Split",                                             titleEs: "Múltiple",                                                year: 2016, posterPath: "/rCSAmBpnFMdcPQSLuiXbAFuuBNm.jpg",  voteCount: 16000, rating: 7.3, popularity: 100 },
  { id: 315162, title: "Puss in Boots: The Last Wish",                     titleEs: "El Gato con Botas: El Último Deseo",                      year: 2022, posterPath: "/kuf6dutpsT0vSVehic3EZIqkOBt.jpg",  voteCount: 10000, rating: 8.0, popularity: 130 },
  { id: 76600,  title: "Avatar: The Way of Water",                          titleEs: "Avatar: El Camino del Agua",                              year: 2022, posterPath: "/t6HIqrRAclMCA60NsSmeqe9RmNV.jpg",  voteCount: 16000, rating: 7.6, popularity: 200 },
  { id: 505642, title: "Black Panther: Wakanda Forever",                    titleEs: "Black Panther: Wakanda por Siempre",                      year: 2022, posterPath: "/sv1xJUazXeYqALzczSZ3O6nkH75.jpg",  voteCount: 10000, rating: 7.3, popularity: 150 },
  { id: 634649, title: "Spider-Man: No Way Home",                           titleEs: "Spider-Man: Sin Camino a Casa",                           year: 2021, posterPath: "/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg",  voteCount: 20000, rating: 8.2, popularity: 230 },
  { id: 774752, title: "Encanto",                                           titleEs: "Encanto",                                                 year: 2021, posterPath: "/4j0PNHkMr5ax3IA8tjtxcmPU3QT.jpg",  voteCount: 11000, rating: 7.4, popularity: 125 },
  { id: 438631, title: "Dune",                                              titleEs: "Duna",                                                    year: 2021, posterPath: "/d5NXSklpcvkCgnRK5deMUA3bGVX.jpg",  voteCount: 13000, rating: 7.9, popularity: 165 },
  { id: 361743, title: "Top Gun: Maverick",                                 titleEs: "Top Gun: Maverick",                                       year: 2022, posterPath: "/62HCnUTziyWcpDaBO2i1DX17ljH.jpg",  voteCount: 12000, rating: 8.3, popularity: 215 },
  { id: 414906, title: "The Batman",                                        titleEs: "Batman",                                                  year: 2022, posterPath: "/74xTEgt7R36Fpooo50r9T25onhq.jpg",  voteCount: 12000, rating: 7.8, popularity: 180 },
  { id: 335977, title: "Wonder Woman",                                      titleEs: "Wonder Woman",                                            year: 2017, posterPath: "/imekS7f1OuHyUP2LAiTEM0zBzUz.jpg",  voteCount: 19000, rating: 7.5, popularity: 155 },
  { id: 674324, title: "The Banshees of Inisherin",                        titleEs: "Los Espíritus de la Isla",                                year: 2022, posterPath: "/4yFG6cSPaCaPhyJ1vtGOiK1XaGQ.jpg",  voteCount: 7000,  rating: 7.7, popularity: 75 },
  { id: 284054, title: "Black Panther",                                     titleEs: "Black Panther",                                           year: 2018, posterPath: "/uxzzxijgPIY7slzFvMotPv8wjKA.jpg",  voteCount: 24000, rating: 7.4, popularity: 180 },
  { id: 271110, title: "Captain America: Civil War",                        titleEs: "Capitán América: Civil War",                              year: 2016, posterPath: "/rAGiXaUfPzY7CDEyNKUofk3Kw2e.jpg",  voteCount: 24000, rating: 7.8, popularity: 185 },
  { id: 99861,  title: "Avengers: Age of Ultron",                           titleEs: "Los Vengadores: La Era de Ultrón",                        year: 2015, posterPath: "/4ssDuvEDkSArWEdyBl2X5EHvYKU.jpg",  voteCount: 25000, rating: 7.3, popularity: 175 },
  { id: 118340, title: "Guardians of the Galaxy",                           titleEs: "Guardianes de la Galaxia",                                year: 2014, posterPath: "/r7vmZjiyZw9rpJMQJdXpjgivebT.jpg",  voteCount: 27000, rating: 8.0, popularity: 185 },
  { id: 1993,   title: "The Big Lebowski",                                  titleEs: "El Gran Lebowski",                                        year: 1998, posterPath: "/uvRzoItkOgI0UtHyVeGiMJbNYNs.jpg",  voteCount: 12000, rating: 8.1, popularity: 60 },
  { id: 423,    title: "The Pianist",                                        titleEs: "El Pianista",                                             year: 2002, posterPath: "/2hFvxCCWrTmCYwfy7yum0GKRi3Y.jpg",  voteCount: 13000, rating: 8.5, popularity: 65 },
  { id: 6977,   title: "No Country for Old Men",                            titleEs: "Sin Lugar para los Débiles",                              year: 2007, posterPath: "/2gAqQAkW9VKrJhNDIKGbRnLCWW5.jpg",  voteCount: 14000, rating: 8.2, popularity: 70 },
  { id: 807,    title: "Se7en",                                             titleEs: "Se7en",                                                   year: 1995, posterPath: "/69Sns8WoET6CfaYlIkHbla4l7nC.jpg",  voteCount: 21000, rating: 8.3, popularity: 90 },
  { id: 311,    title: "Once Upon a Time in America",                       titleEs: "Érase una Vez en América",                                year: 1984, posterPath: "/rAJePKkz7GVyGWqrRPe6Bp7BKQP.jpg",  voteCount: 6000,  rating: 8.3, popularity: 35 },
  { id: 429,    title: "The Good, the Bad and the Ugly",                    titleEs: "El Bueno, el Feo y el Malo",                              year: 1966, posterPath: "/bX2xnavhMYjWDoZp1VM6VnU1xwe.jpg",  voteCount: 12000, rating: 8.5, popularity: 55 },
  { id: 539,    title: "Psycho",                                            titleEs: "Psicosis",                                                year: 1960, posterPath: "/81d8oyEFgj7FlxJqSDGWr9JEAbD.jpg",  voteCount: 12000, rating: 8.5, popularity: 55 },
  { id: 745,    title: "The Sixth Sense",                                   titleEs: "El Sexto Sentido",                                        year: 1999, posterPath: "/fU9HqFzaM9boI13grzFW5d5jNcR.jpg",  voteCount: 14000, rating: 8.1, popularity: 72 },
  { id: 1422,   title: "The Departed",                                      titleEs: "Infiltrados",                                             year: 2006, posterPath: "/jao9C2OfVDx4J0T35JnFp84xtFY.jpg",  voteCount: 16000, rating: 8.2, popularity: 80 },
  { id: 37724,  title: "Skyfall",                                           titleEs: "Skyfall",                                                 year: 2012, posterPath: "/0ieCGISNOwTCDcMd8SHMtpxBjPZ.jpg",  voteCount: 18000, rating: 7.8, popularity: 110 },
  { id: 9522,   title: "Kill Bill: Volume 1",                               titleEs: "Kill Bill: Volumen 1",                                    year: 2003, posterPath: "/v7TaX8kXMXs5yFFGR41guUDNcnB.jpg",  voteCount: 17000, rating: 8.2, popularity: 90 },
  { id: 1580,   title: "Kill Bill: Volume 2",                               titleEs: "Kill Bill: Volumen 2",                                    year: 2004, posterPath: "/2yhg1HXmfxkBdnEFzHQN3JFfkc2.jpg",  voteCount: 12000, rating: 8.0, popularity: 72 },
  { id: 49026,  title: "The Dark Knight Rises",                             titleEs: "El Caballero Oscuro: La Leyenda Renace",                  year: 2012, posterPath: "/hr0L2aueqlP2BYUblTTjmtn41Gr.jpg",  voteCount: 24000, rating: 8.4, popularity: 135 },
  { id: 272,    title: "Batman Begins",                                     titleEs: "Batman Inicia",                                           year: 2005, posterPath: "/dr6x9D7MBPD8KXKS11ywFFMuiB8.jpg",  voteCount: 22000, rating: 8.2, popularity: 110 },
  { id: 1535,   title: "Pirates of the Caribbean: The Curse of the Black Pearl", titleEs: "Piratas del Caribe: La Maldición de la Perla Negra", year: 2003, posterPath: "/z8onk7LV9Mmw6zKz4hT6pzzvmvl.jpg",  voteCount: 23000, rating: 7.9, popularity: 120 },
  { id: 1542,   title: "Pirates of the Caribbean: Dead Man's Chest",       titleEs: "Piratas del Caribe: El Cofre del Hombre Muerto",          year: 2006, posterPath: "/tkhODqVDReMnkJaHLodJVHLVT9M.jpg",  voteCount: 18000, rating: 7.5, popularity: 100 },
  { id: 3062,   title: "Ratatouille",                                       titleEs: "Ratatouille",                                             year: 2007, posterPath: "/npHNjldbeTHdKKw28bJKs7lzqzj.jpg",  voteCount: 17000, rating: 8.0, popularity: 88 },
  { id: 1771,   title: "Captain America: The First Avenger",                titleEs: "Capitán América: El Primer Vengador",                     year: 2011, posterPath: "/vSNxAJTeplDpnVBlkiqOmMMkNe3.jpg",  voteCount: 20000, rating: 7.0, popularity: 120 },
  { id: 10195,  title: "Thor",                                              titleEs: "Thor",                                                    year: 2011, posterPath: "/bIuOWTtyFPjsFDevqvF3QrD1aun.jpg",  voteCount: 20000, rating: 7.0, popularity: 115 },
  { id: 68721,  title: "Iron Man 3",                                        titleEs: "Iron Man 3",                                              year: 2013, posterPath: "/2rFyaCHX9s0Z07UFOKwRHLJMHiT.jpg",  voteCount: 23000, rating: 7.1, popularity: 140 },
  { id: 558,    title: "Spider-Man",                                        titleEs: "Spider-Man",                                              year: 2002, posterPath: "/gh4cZbhZxyTbgxQPxzr3jMDfmit.jpg",  voteCount: 17000, rating: 7.4, popularity: 95 },
  { id: 559,    title: "Spider-Man 2",                                      titleEs: "Spider-Man 2",                                            year: 2004, posterPath: "/okBJaEDqAGEE9JDlpzlCmdRpOPJ.jpg",  voteCount: 16000, rating: 7.5, popularity: 90 },
  { id: 315635, title: "Spider-Man: Homecoming",                            titleEs: "Spider-Man: De Regreso a Casa",                           year: 2017, posterPath: "/c24sv2weTHPsmDa7jEMN0m2P3RT.jpg",  voteCount: 22000, rating: 7.5, popularity: 165 },
  { id: 429617, title: "Spider-Man: Far from Home",                         titleEs: "Spider-Man: Lejos de Casa",                               year: 2019, posterPath: "/4q2hz2m7hubCH2ZSI7SLdnXoD6B.jpg",  voteCount: 18000, rating: 7.5, popularity: 180 },
  { id: 616,    title: "The Da Vinci Code",                                 titleEs: "El Código Da Vinci",                                      year: 2006, posterPath: "/oOuPJJHWHvbFuJGD8baqy4KSSBE.jpg",  voteCount: 12000, rating: 6.6, popularity: 75 },
  { id: 1844,   title: "Terminator 2: Judgment Day",                        titleEs: "Terminator 2: El Juicio Final",                           year: 1991, posterPath: "/weVXMD5QBGeQil4HEATZqAkXeEc.jpg",  voteCount: 15000, rating: 8.6, popularity: 90 },
  { id: 264660, title: "Ex Machina",                                        titleEs: "Ex Machina",                                              year: 2014, posterPath: "/xPLWbzFnWzYG0IIXD3DEMSTiGbg.jpg",  voteCount: 14000, rating: 7.7, popularity: 72 },
  { id: 167261, title: "Gravity",                                           titleEs: "Gravedad",                                                year: 2013, posterPath: "/kZ2nZw8D681aphje2koMlBo3KNB.jpg",  voteCount: 16000, rating: 7.7, popularity: 90 },
  { id: 49051,  title: "The Hobbit: An Unexpected Journey",                 titleEs: "El Hobbit: Un Viaje Inesperado",                          year: 2012, posterPath: "/yHA9Fc37VmpUA5UncTxxArjnYMs.jpg",  voteCount: 20000, rating: 7.8, popularity: 105 },
  { id: 57158,  title: "The Hunger Games",                                  titleEs: "Los Juegos del Hambre",                                   year: 2012, posterPath: "/iQpCHPg7mFMVFN0zN2ZiAiQxMOZ.jpg",  voteCount: 18000, rating: 7.2, popularity: 105 },
  { id: 70160,  title: "The Hunger Games: Catching Fire",                   titleEs: "Los Juegos del Hambre: En Llamas",                        year: 2013, posterPath: "/bIKXCFa3hFwBMtnAFbRoF80kJJX.jpg",  voteCount: 17000, rating: 7.6, popularity: 110 },
  { id: 177677, title: "Mission: Impossible – Rogue Nation",                titleEs: "Misión Imposible: Nación Secreta",                        year: 2015, posterPath: "/6tHEPvJB6G8DxZONAuJuqGq5PLy.jpg",  voteCount: 14000, rating: 7.5, popularity: 110 },
  { id: 353081, title: "Mission: Impossible – Fallout",                     titleEs: "Misión Imposible: Fallout",                               year: 2018, posterPath: "/AkJQpZp9WoNdj7pLYSj1L0RcMMN.jpg",  voteCount: 14000, rating: 7.7, popularity: 130 },
  { id: 286217, title: "The Martian",                                       titleEs: "El Marciano",                                             year: 2015, posterPath: "/1hhEMZCIsmas6KBxrQUfBJUpVCU.jpg",  voteCount: 18000, rating: 7.9, popularity: 105 },
  { id: 329865, title: "Arrival",                                           titleEs: "La Llegada",                                              year: 2016, posterPath: "/x2FJsf1ElAgr63Y3PNPtJrcmpoe.jpg",  voteCount: 18000, rating: 7.9, popularity: 100 },
  { id: 567189, title: "Don't Look Up",                                     titleEs: "No Mires Arriba",                                         year: 2021, posterPath: "/dwMeJ7hNnNxB2wFGnBsETSwsOuA.jpg",  voteCount: 10000, rating: 7.2, popularity: 120 },
  { id: 313369, title: "La La Land",                                        titleEs: "La La Land",                                              year: 2016, posterPath: "/uDO8zWDhfWwoFdKS4fzkUJt0Rf0.jpg",  voteCount: 17000, rating: 8.0, popularity: 105 },
  { id: 376867, title: "Moonlight",                                         titleEs: "Moonlight",                                               year: 2016, posterPath: "/4911T5FbJ9eAlnDZQBjEBDP7hEC.jpg",  voteCount: 11000, rating: 7.4, popularity: 65 },
  { id: 399055, title: "The Shape of Water",                                titleEs: "La Forma del Agua",                                       year: 2017, posterPath: "/VazEFpaFX4hqNNBrLtDNUt2bFRq.jpg",  voteCount: 12000, rating: 7.3, popularity: 75 },
  { id: 335988, title: "Venom: Let There Be Carnage",                       titleEs: "Venom: Habrá Matanza",                                    year: 2021, posterPath: "/rjkmN1dniUHVYAtwuV3Tji7FsDO.jpg",  voteCount: 10000, rating: 6.4, popularity: 140 },
  { id: 283566, title: "Suicide Squad",                                     titleEs: "Escuadrón Suicida",                                       year: 2016, posterPath: "/xFw9RXKZDvevAGocgBK0ztayyep.jpg",  voteCount: 17000, rating: 5.9, popularity: 135 },
  { id: 297802, title: "Aquaman",                                           titleEs: "Aquaman",                                                 year: 2018, posterPath: "/5Kg76ldv7VxeX9YlcQXiowHgdX6.jpg",  voteCount: 15000, rating: 6.9, popularity: 150 },
  { id: 848278, title: "The Suicide Squad",                                 titleEs: "El Escuadrón Suicida",                                    year: 2021, posterPath: "/oaGvjB0DvdhXhOAuADfHb261ZHa.jpg",  voteCount: 7000,  rating: 7.6, popularity: 110 },
  { id: 19404,  title: "Dilwale Dulhania Le Jayenge",                       titleEs: "El Amor No Se Olvida",                                    year: 1995, posterPath: "/2CAL2433ZeIihfX1Tj0QIOOQBsn.jpg",  voteCount: 9000,  rating: 8.1, popularity: 45 },
  { id: 264644, title: "Room",                                              titleEs: "La Habitación",                                           year: 2015, posterPath: "/suhp8DSWZkWqDAqEcOiZLzfC8GR.jpg",  voteCount: 9000,  rating: 8.2, popularity: 52 },
  { id: 400928, title: "Darkest Hour",                                      titleEs: "Las Horas más Oscuras",                                   year: 2017, posterPath: "/nGXWBFRniIKSFRfMOWcHFVa9mMQ.jpg",  voteCount: 8000,  rating: 7.4, popularity: 55 },
  { id: 419704, title: "Ad Astra",                                          titleEs: "Ad Astra",                                                year: 2019, posterPath: "/xBHvZcjRiWfVuy8MY3GsBm0QKQW.jpg",  voteCount: 8000,  rating: 6.1, popularity: 72 },
  { id: 338953, title: "Fantastic Beasts and Where to Find Them",          titleEs: "Animales Fantásticos y Dónde Encontrarlos",               year: 2016, posterPath: "/eLT8Cu357VOwBVTitkmlDEg32Fs.jpg",  voteCount: 15000, rating: 7.2, popularity: 110 },
  { id: 566525, title: "Shang-Chi and the Legend of the Ten Rings",         titleEs: "Shang-Chi y la Leyenda de los Diez Anillos",              year: 2021, posterPath: "/1BIoJGKbXjdFDAqUEiA2VHqkK1Z.jpg",  voteCount: 10000, rating: 7.5, popularity: 140 },
  { id: 4922,   title: "The Hurt Locker",                                   titleEs: "En Tierra Hostil",                                        year: 2008, posterPath: "/fcnJe7HVnMmOkXHQd0x1E4ueKET.jpg",  voteCount: 9000,  rating: 7.6, popularity: 52 },
  { id: 359940, title: "Three Billboards Outside Ebbing, Missouri",         titleEs: "Tres Anuncios en las Afueras",                            year: 2017, posterPath: "/cF7whFAPEqlBWRLqv3qqpBJFX4O.jpg",  voteCount: 12000, rating: 8.1, popularity: 70 },
  // Additional well-known films to pad the database
  { id: 197,    title: "Braveheart",                                        titleEs: "Braveheart",                                              year: 1995, posterPath: "/or1gBugydmjToAEq7OZY0owwFk.jpg",  voteCount: 14000, rating: 7.9, popularity: 70 },
  { id: 289,    title: "Casablanca",                                        titleEs: "Casablanca",                                              year: 1942, posterPath: "/5K7cOHoay2mZusSLezBOY0Qxh8a.jpg",  voteCount: 9000,  rating: 8.5, popularity: 48 },
  { id: 77,     title: "Memento",                                           titleEs: "Memento",                                                 year: 2000, posterPath: "/yuNs09hvpHVU1ciqExHKLZvLZzs.jpg",  voteCount: 15000, rating: 8.4, popularity: 78 },
  { id: 346,    title: "Seven Samurai",                                     titleEs: "Los Siete Samurais",                                      year: 1954, posterPath: "/8OKmBV5BUFzmozIC3pPWKHy17kx.jpg",  voteCount: 9000,  rating: 8.6, popularity: 42 },
  { id: 637,    title: "Life Is Beautiful",                                 titleEs: "La Vida es Bella",                                        year: 1997, posterPath: "/74hLDKjD5aGYOotO6esUVaeISa2.jpg",  voteCount: 12000, rating: 8.5, popularity: 60 },
  { id: 274,    title: "The Silence of the Lambs",                          titleEs: "El Silencio de los Corderos",                             year: 1991, posterPath: "/uS9m8OBk1A8eM9I042bx8XXpqAq.jpg",  voteCount: 16000, rating: 8.3, popularity: 85 },
  { id: 453,    title: "A Beautiful Mind",                                  titleEs: "Una Mente Maravillosa",                                   year: 2001, posterPath: "/rwej9tCI8bVCHRUBqCEVrwW5PkC.jpg",  voteCount: 14000, rating: 7.9, popularity: 60 },
  { id: 545611, title: "Everything Everywhere All at Once",                 titleEs: "Todo a la Vez en Todas Partes",                           year: 2022, posterPath: "/w3LxiVYdWWRvEVdn5RYq6jIqkb1.jpg",  voteCount: 10000, rating: 8.0, popularity: 120 },
  { id: 19,     title: "Metropolis",                                        titleEs: "Metrópolis",                                              year: 1927, posterPath: "/i12iuDo4J3nJOBl2a6JbPEb4kCv.jpg",  voteCount: 5500,  rating: 8.3, popularity: 32 },
  { id: 578,    title: "Alien 3",                                           titleEs: "Alien 3",                                                 year: 1992, posterPath: "/n0dUSfMiGbq6gvNKvBHNUm5BQGH.jpg",  voteCount: 5500,  rating: 6.2, popularity: 38 },
  { id: 679,    title: "Aliens",                                            titleEs: "Aliens: El Regreso",                                      year: 1986, posterPath: "/r1x5JGpyqZU8PYhbs4UcrO1Xb6x.jpg",  voteCount: 12000, rating: 8.4, popularity: 72 },
  { id: 197,    title: "Braveheart",                                        titleEs: "Braveheart",                                              year: 1995, posterPath: "/or1gBugydmjToAEq7OZY0owwFk.jpg",  voteCount: 14000, rating: 7.9, popularity: 70 },
  { id: 361,    title: "Harakiri",                                          titleEs: "Harakiri",                                                year: 1962, posterPath: "/j71MKnAOkXJm4YnWXE17ueKLg4P.jpg",  voteCount: 5100,  rating: 8.6, popularity: 28 },
  { id: 9340,   title: "2001: A Space Odyssey",                             titleEs: "2001: Una Odisea en el Espacio",                          year: 1968, posterPath: "/ve72VxNqsuEleas7K2XNGTQP3pj.jpg",  voteCount: 12000, rating: 8.3, popularity: 55 },
  { id: 601,    title: "Stand by Me",                                       titleEs: "Cuenta Conmigo",                                          year: 1986, posterPath: "/1zPKMTjgHBQmLEQKWCkmSHdQqXL.jpg",  voteCount: 8500,  rating: 8.1, popularity: 52 },
  { id: 290859, title: "Mission: Impossible – Ghost Protocol",              titleEs: "Misión Imposible: Protocolo Fantasma",                    year: 2011, posterPath: "/1NB4t9mKBMWBXLbS3hfFdZBZeVQ.jpg",  voteCount: 14000, rating: 7.4, popularity: 110 },
  { id: 1830,   title: "The Polar Express",                                 titleEs: "El Expreso Polar",                                        year: 2004, posterPath: "/s3WEjMTuNtFHlWGAyNFaAkMtiFU.jpg",  voteCount: 8000,  rating: 6.8, popularity: 58 },
  { id: 166428, title: "How to Train Your Dragon: The Hidden World",        titleEs: "Cómo Entrenar a tu Dragón 3",                             year: 2019, posterPath: "/xvx4Yhf0DVH8G4LzNISpMfFBDy2.jpg",  voteCount: 8000,  rating: 7.5, popularity: 80 },
  { id: 823219, title: "The Northman",                                      titleEs: "El Hombre del Norte",                                     year: 2022, posterPath: "/zhLKlUaF1SEpO58ppHIAyENkwgw.jpg",  voteCount: 5500,  rating: 7.1, popularity: 72 },
  { id: 335983, title: "Venom",                                             titleEs: "Venom",                                                   year: 2018, posterPath: "/2uNW4WbgBXL25BAbXGLnLqX71Sw.jpg",  voteCount: 15000, rating: 6.8, popularity: 140 },
];

/**
 * Validates a posterPath is a proper TMDB path.
 * - Must be a non-empty string
 * - Must start with "/"
 * - Must not contain "/assets/" (hallucinated prefix)
 * - Must end with ".jpg"
 */
function isValidPosterPath(path: string): boolean {
  return (
    typeof path === 'string' &&
    path.length > 5 &&
    path.startsWith('/') &&
    !path.includes('/assets/') &&
    path.endsWith('.jpg')
  );
}

/**
 * Deduplicate by id (keeps first occurrence).
 */
function deduplicate(arr: Movie[]): Movie[] {
  const seen = new Set<number>();
  return arr.filter(m => {
    if (seen.has(m.id)) return false;
    seen.add(m.id);
    return true;
  });
}

/**
 * Filtered, deduplicated movie list for game use.
 * All movies here have valid posters and meet the recognition filter.
 */
export const movies: Movie[] = deduplicate(RAW_MOVIES).filter(m =>
  isValidPosterPath(m.posterPath) &&
  m.voteCount >= FILTER_CRITERIA.minVoteCount &&
  m.rating    >= FILTER_CRITERIA.minRating &&
  m.year      >= FILTER_CRITERIA.minYear &&
  m.year      <= FILTER_CRITERIA.maxYear
);

// Debug info (visible in browser console only)
console.log(`[Timeline Cinema] Movie DB — raw: ${RAW_MOVIES.length}, after filter/dedup: ${movies.length}`);
