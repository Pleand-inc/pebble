# Proposal

## Why

A server may change a page in two steps: first on a copy that no visitor sees, and then, when the person says so, on the page itself. Two things are missing for it.

- It has no way to say where the change is seen. pebble says that a change shows when the page is loaded again, and that is false for a change of a copy.
- It has no way to ask for the second step. It can say so in words alone, and the person can answer in words alone. Words such as "yes" may be about something else, and a server that takes them for the last step shows visitors what the person did not decide.

## What Changes

- An answer that ends a request can carry an address at which the person sees what it tells of. pebble shows the host of it and a button that opens it in a new tab, and says of a change that it is seen there.
- An answer that ends a request can carry an offer: a text that says what a press does, and the label of a button. pebble shows both at that answer. The press sends a new request of the same conversation that names the offer in place of words, and its answer is shown as each answer is.
- Both stand in the tooltip and in the chat.
- Such a request goes out only when the person pressed that button. A page, a key that was held down since before, a load of the page, an answer that arrives under a click that was meant for something else, and the second press of a double click send none.
- An offer is pressed once. When the press did not arrive at the server, or nobody was signed in, the same button stands again and sends the same request.
- An offer goes to the server that made it, and to no other.
- `docs/protocol.md` becomes version 1.1. It says what a pebble and a server of version 1.0 do with what is new.

What this does not do:

- pebble does not know whether an offer still stands. The server says so, in words, when the person pressed.
- pebble does not look at the page at the address, and does not say whether the change is there.
- An answer carries one address and one offer at most.
- An offer that the tooltip showed is not shown there again after a load of the page. It stands in the chat for as long as the conversation does.
- pebble asks for no further permission.

## Who it is for

Any person who changes pages with a server that keeps the protocol, and anyone who builds a server that shows a change before visitors see it.
