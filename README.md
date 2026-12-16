# PriceWatch website

This is a standalone desktop-friendly browser version of PriceWatch. It runs without a build step and saves watchlist edits in this browser's local storage.

## Preview on this computer

Open `index.html` in a browser, or from the project root run `npx serve website` and visit the local address it prints. The server is not started automatically.

## Scope

The initial watchlist contains sample prices. “Demo check” changes the sample price locally; there is no live retailer data or scheduled checking. Live pricing needs approved retailer feeds and a secure backend. Do not put API credentials in this website's JavaScript.
