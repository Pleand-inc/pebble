# Proposal

## Why

A person can pick a part of the page and write what to change in it, and the words go nowhere. pebble holds no way to change a page by itself: a server does that, one that the person or their company runs, or one that a product offers. So pebble has to know which server, say to it which part of which page the words are about, and show what it answers.

pebble is one extension for every such server. It names none, and any server that keeps the protocol can be used with it.

## What Changes

- A person sets the address of one server in the options of pebble, and can change or clear it there. pebble then asks Chrome for the access to that one origin, and to no other site.
- Sending takes the words, the address of the page and a description of the picked part to that server. The request goes out with the cookies that the browser holds for the server, so a person who is signed in there is known to it. pebble keeps no secret and has no sign-in of its own.
- The document `docs/protocol.md` states each request and each answer, so that anyone can build a server against it. It has room for a request without a part and for requests that belong together, which pebble does not send yet.
- An answer is data of one of six kinds: the server works on it, it said something, it changed the page, nobody is signed in, the person may not do this, or it could not do it. pebble runs nothing that a server sends, and shows a text of a server as text.
- A server can work on a change for as long as it takes. The tooltip shows that the work goes on, and the person can go on looking at the page. When the tooltip was closed or the page was loaded again, the answer is still found in that tab.
- When nobody is signed in at the server, the tooltip says so and opens the sign-in of the server in a new tab. The words stay, and go out again after the sign-in.
- The words of a person are not lost when the server is not there, answers too late, or answers something outside the protocol.
- The extension has the same id on every machine, so that a server can name the extension that it answers.

What this does not do:

- It has no chat beside the page, and nothing that releases a change.
- It changes nothing in the page by itself. After a change the person loads the page again.
- It holds no server. The tests start one of their own.
- It follows one request at a time in a tab.
- It is not made ready for the Chrome Web Store: it has no icons and no privacy policy.

## Who it is for

Any person who changes pages with a server that keeps the protocol. The first ones own shopping malls in Korea, so the words that they read are Korean.
