# PriceWatch

Cross-platform iOS and Android starter built with Expo and React Native. The app has a product watchlist, retailer filters, target-price alerts, locally saved items, a small price-history chart, and a demo price-check flow with local notifications.

## Run it

1. Install Node.js and npm.
2. From this folder run `npm install`.
3. Run `npm start`, then open it in Expo Go or an iOS/Android simulator.

## Current scope

The prices and history shown in the initial watchlist are clearly marked sample data. A demo check changes a sample price and can display a local alert; it does not contact Kroger, Target, or Walmart. New products are saved on the device and begin without a live price.

Live retailer prices require approved product and store feeds, store/ZIP selection, and a backend that stores observations and checks for drops on a schedule. Keep retailer credentials on that backend; never put API secrets in the mobile bundle or source control. Kroger's public developer APIs are the most promising direct starting point. Retailer access and terms should be confirmed before launch. Target and Walmart feeds need separate provider research and access.

The supplied token was not used or saved. If it is a real credential, revoke it and issue a replacement.
