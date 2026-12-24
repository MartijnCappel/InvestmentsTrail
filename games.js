// The games on the start screen, in the order they appear.
// To add a game: copy one block, change the fields, and save.
//
//   name     — shown under the icon
//   tagline  — one short line about the game
//   url      — where the game lives (a folder in this site like "trail/", or a full https:// address)
//   icon     — one of: compass, vault, banana, key, puzzle, map, star, flag, lock, trophy
//   colors   — two colours for the icon background [top, bottom]
//   players  — optional, e.g. "Teams · 60 min"
window.HUB = {
  title: "Pick a game",
  subtitle: "Team games and escape rooms. Tap a game to start.",
  games: [
    {
      name: "The Escape Trail",
      tagline: "An outdoor scavenger hunt on the map. Unlock each stop by walking there.",
      url: "trail/",
      icon: "compass",
      colors: ["#0B8A82", "#00534F"],
      players: "Teams · outdoors",
    },
    {
      name: "The Lost Strategy",
      tagline: "A digital escape room: crack three rooms and recover the 2027 strategy.",
      url: "https://martijncappel.github.io/LostStrategy/",
      icon: "vault",
      colors: ["#2A9D6E", "#0B5B47"],
      players: "Teams · 15 min",
    },
    {
      name: "Operatie Kerstbanaan",
      tagline: "Kerst-escaperoom: haal Vader Banaan samen terug uit Barabara. Eén laptop, vier telefoons.",
      url: "kerstbanaan/",
      icon: "banana",
      colors: ["#E0344A", "#7A1222"],
      players: "4 teams · 60 min",
    },
  ],
};
