# Heartsyandpetals local studio

Double-click **Start.cmd** on this PC. Open [Home](http://127.0.0.1:5163/), [Gift shop](http://127.0.0.1:5163/gifts) or [My gifts](http://127.0.0.1:5163/studio). If the server is already running the launcher opens it directly.

## Try it

1. Search for a gift and open its detail page. Use **Try it live** for the sample or **Create this gift** to edit.
2. Enter the names, change the words and choose photos in the available sections. Open Preview.
3. Choose **Create this gift** and **Save gift on this PC**. No billing details or payment are required. Avoid entering real checkout details.
4. Open the gift or copy the link. The server listens only on this PC. The link works again after restarting the server from this same folder.
5. The profile icon opens the local library. Saved links hold separate snapshots. Editing makes another version. Some complex editors restore only basic fields.

## Scope

This is a local adaptation of the public Heartsyandpetals HTML, styles, scripts and visual assets with a separately written Flask and SQLite backend. It includes 195 mapped pages and previews, including 69 catalog designs. Some related listings and links lead to features that are outside the local build. Sample badges and some original promotional, price and checkout text remain visible. Counters and reviews are snapshots.

The first ten were selected in homepage link order. They are Love Story Book, Christmas Wonderland 3D, Christmas Magic, North Pole Express, New Year Classic, New Year Jar, New Year Book, Birthday Surprise, Birthday Handmade and Cute Apology. The book lays out your own writing and memories. It does not generate a novel.

Live payments, subscriptions, cloud accounts, public sharing, delivery, email, AI services, live support, promotional rewards, paid extras, commercial songs and video rendering are unavailable. External links may open a real website. Some music controls, advanced customizations and secondary buttons may have no effect. Gift photos and database records are stored locally without encryption and can be read by other users of this PC. Keep this server on loopback.

## Files and verification

- app.py handles routes, drafts, media and gift links. book.py formats personal books.
- pages and templates hold the adapted page and preview files. routes.json maps URLs to files.
- public contains assets and local.js, which connects the editors to the local backend.
- data contains studio.sqlite and uploaded files. Back up this folder together with the project.
- Run **python test_studio.py** in this folder for isolated tests of all 69 route pairs, personalization, saved links, photo handling and tab separation. These tests inspect server responses. They do not exercise every animated scene or every control.
- For a fresh Python environment run **python -m pip install -r requirements.txt**, then **python app.py**. Stop a foreground server with Ctrl+C. The server launched during setup also stops on PC restart.

