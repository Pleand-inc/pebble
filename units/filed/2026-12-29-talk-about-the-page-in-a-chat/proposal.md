# Proposal

## Why

A person can write about one picked part of a page. They cannot say something about the page as a whole, such as "make all of it brighter", and nothing keeps what was said: the next words, "but leave the buttons", reach the server without the ones before. The tooltip also goes at each load of the page, and a person loads the page again to see each change.

## What Changes

- While pebble is on in a tab and no part is picked, the person can open a chat for that tab. It stands beside the page, in the side panel of Chrome, and stays when the page is loaded again and when another page is opened in the tab.
- Words that are sent in the chat are about the page as a whole. They go to the server with the address of the page that the tab shows, and without a part.
- What is sent from one tab is one conversation, and each request carries its value. Words that are sent from the tooltip belong to it too, and the chat shows them with the part that they are about. So a server can know what "the button from before" means.
- The person can begin a new conversation, and then sees an empty chat.
- The chat says how each request stands, in the words of the tooltip, and offers what the person can do about it: to stop waiting, to load the page again, to sign in, to connect a server, to send the words again.
- While the server works on one request, the person can write and send the next one.
- What was said, the words that are being written and the work that goes on are found again when the chat was closed and is opened anew in the tab.
- When words have to be sent again after a sign-in or a connection, the tooltip says so after the press of `로그인` or `서버 연결`, in place of the sentence that held before the press.

What this does not do:

- It has nothing that releases a change, and changes nothing in the page by itself.
- It keeps no conversation beyond its tab, the end of the browser or an update of pebble, and shows no list of earlier conversations.
- It adds no request, no field and no kind of answer to the protocol.
- pebble still asks for no access to a site when it is installed. On a page of another site the person presses the action of pebble once more before words about that page can go out.

## Who it is for

Any person who changes pages with a server that keeps the protocol.
