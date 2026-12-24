# Dillsekashmir

Open `index.html` in a browser. No build step or server is needed. To put it online, upload this whole folder to any web host.

- `index.html`: all pages. Each has its own address: `#map`, `#districts`, `#district-kotli`, `#tehsil-baloch`, `#jk-srinagar`, `#postcodes`, `#post-azad-sudhnoti-baloch`, `#about`
- `css/style.css`: colours and layout (flag green, white and saffron are at the top)
- `data/info.js`: district and tehsil names, Urdu names, descriptions, population
- `data/postoffices.js`: every post office, one per line (code, name, position, area, type). Edit here to add, fix or remove one
- `data/addresses.js`: street addresses, one line per post office. Add yours here
- `data/status.js`: closed and active post offices. Add a line to mark one closed
- `data/places.js`: villages and area outlines
- `data/thumbs.js`: small pictures for the district cards (generated)
- `data/terrain.js`, `data/mesh.js`: borders, 3D shapes and overview pictures (generated)
- `data/closeup/`: sharp satellite picture of each district, loaded when it is opened (generated)
- `js/map.js`: the 3D map. `js/app.js`: panels, search and lists

Fonts load from Google Fonts, so they need an internet connection.

Keep the source credits in the footer: Copernicus Sentinel, OpenStreetMap (ODbL), GeoNames (CC BY) and AWS Terrain Tiles require them.
