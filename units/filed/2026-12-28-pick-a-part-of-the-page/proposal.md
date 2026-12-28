# Proposal

## Why

pebble is to change the page that is open: a person points at a part of it, says what to change, and a server answers with the change. The repository holds no code yet. The first thing that the person needs is the way to say "this part", and everything after it rests on that: the words go to a server together with the part, and the answer comes back to the part.

## What Changes

- A press on the action of pebble turns it on for that tab, and the next press turns it off. Off leaves the page as it was, with nothing of pebble in it.
- While pebble is on, the part under the pointer is outlined, and a click picks that part in place of what the click would do on the page. Escape ends the pick, and a second Escape turns pebble off.
- A part that the keyboard can focus is outlined and picked with the keyboard.
- At the picked part stands a tooltip with one field for what to change and a button to send. It stays at the part when the page scrolls or changes, and stays inside the window.
- Sending has no server to go to yet. The tooltip says so in one sentence and keeps the words.
- pebble asks for no access to a site. It reaches a page only after the person pressed its action there.
- The repository gets what its first code needs: the manifest, a build that writes a folder which Chrome loads unpacked, the settings of TypeScript, Oxlint and Oxfmt, tests that start a browser, one script that runs every check, and a workflow that runs that script on each pull request.

What this does not do:

- It sends nothing, keeps nothing and changes nothing of the page. It has no setting of a server, no side panel and no storage.
- It does not name the picked part in a way that a server could find it by. That comes with the unit that sends.
- It does not reach inside a frame: a frame is picked as one part, and with the pointer alone, because the keys that are pressed inside a frame stay there.
- It does not widen a pick to the element around it. An element that its children cover wholly cannot be picked.
- It is not made ready for the Chrome Web Store: it has no icons and no privacy policy.

## Who it is for

The first people who use it own shopping malls in Korea, so the words that they read are Korean.
