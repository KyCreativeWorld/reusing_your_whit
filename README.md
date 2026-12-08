# Reusing Your Whit

Website for Reusing Your Whit, a college- and student-run thrift store.
Built with React + Vite. It has two pages:

- `index.html`: home page (about, how it works, donating, hours and location)
- `shop.html`: searchable, filterable list of items, where staff can add new items
- `rentals.html`: interview and formal wear students can borrow, with a mock reservation flow (pick-up and return dates, rental fee, refundable deposit)

## Run it

```bash
npm install
npm run dev      # local dev server with live reload
npm run build    # production build in dist/
npm run preview  # serve the production build
```

## Edit store details

Hours, location, contact info and sale dates all live in `src/storeInfo.js`.
Anything in `[square brackets]` is a placeholder.

## Shop page

- **Items are stored in a Google Sheet.** Follow [`google-apps-script/SETUP.md`](google-apps-script/SETUP.md)
  to connect it, then paste the web app URL into `src/config.js`.
- Until the sheet is connected, the shop runs in **demo mode**: items are saved only in your browser,
  and the staff passcode is `whit`.
- **Adding items:** click **Staff sign-in** at the bottom of the shop page and enter the passcode.
  A yellow **+** button appears for adding items.
- **Modifying items:** when signed in as staff, every card has a yellow **Modify** button that opens the same form
  with the item's current details (change anything, swap or remove the photo, then **Save changes**). This works on
  both the shop and rentals pages.
- **Removing items:** delete the row in the Google Sheet. (You can also fix typos and prices there directly.)
- Filter options (categories, sizes, conditions, colors) are in `src/shopOptions.js`.
- **Rentals** are stored in a separate **Rentals** tab of the same sheet. Renting an outfit costs one flat price
  (`RENTAL_OUTFIT_PRICE`, currently $20) that covers every piece in it. That price, the rental categories, event
  types and the maximum rental length (`RENTAL_MAX_DAYS`) are in `src/shopOptions.js`. After updating `Code.gs`, redeploy it
  as a new version (see SETUP.md).
- The Buy and Rent buttons open **mock** checkouts: nothing is saved or charged.

## Design

- Colors come from the brand palette in `color scheme/`, defined as CSS variables at the top of `src/index.css`.
- Headlines use **Lora** (per the brand guide). Body text uses **Figtree**, a free stand-in for the licensed Vito font.
