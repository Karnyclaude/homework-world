# โลกการบ้าน – Homework World

A cartoon 3D action game that runs in the browser on phones, tablets and computers.

**Play:** https://karnyclaude.github.io/homework-world/  
**Guide:** https://karnyclaude.github.io/homework-world/guide/ (every character, move, island and boss)

- No build step: the folder is the website. `js-…` and `css-…` carry the version of the game in their name.
- Player vs player (1v1, 2v2) connects the players of a room directly with each other (WebRTC). The database only helps them to find each other.
- `data/web.json` holds the address of the website and the public settings of the Firebase project for "Continue with Google".
- `firestore.rules` are the database rules: every player can read, change and delete only their own save. The admin can see all saves, take Krit away, reset or ban a player, and start the game over for everyone. Signed-in players can open rooms for player vs player; only the two sides of a connection can read its set-up messages.
