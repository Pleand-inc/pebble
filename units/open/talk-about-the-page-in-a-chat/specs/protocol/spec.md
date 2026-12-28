# protocol

## ADDED Requirements

### Requirement: Words of the chat are about the page as a whole

A request that is sent in the chat SHALL hold no part, and SHALL hold the whole address of the page that the tab shows when the person presses `보내기`.

#### Scenario: Words about two pages

- **WHEN** the person sends words of two lines in the chat beside a page whose address has a query and a fragment, opens another page of the site, whose script then changes the address without a load, and sends other words
- **THEN** the server gets two requests, each with the words as they were written and with the address that the tab showed, and neither has a part

### Requirement: Each request says its conversation

Each request SHALL hold a `conversation`, a UUID that pebble makes. Requests that are sent from one tab SHALL hold the same value, those of the tooltip and those of the chat, until the person begins a new conversation. No two conversations SHALL have the same value. A request that goes out again SHALL keep the value that it had.

#### Scenario: The tooltip, the chat and another page

- **WHEN** the person sends words from the tooltip, then in the chat, opens another page of the site and sends words from the tooltip there, presses `새 대화` and sends words from both, and sends words in another tab
- **THEN** the first three requests hold one value, the next two another, and the last a third, each of them a UUID

#### Scenario: The same words after a new conversation

- **WHEN** nothing that can be read answers words of the tooltip, and the person presses `새 대화` in the chat and then `보내기` in the tooltip again
- **THEN** the second request equals the first

## MODIFIED Requirements

### Requirement: The document and pebble say the same

Each request that pebble sends SHALL have the shape that `docs/protocol.md` gives for it, and pebble SHALL read each answer that the document gives as an example as the kind that it names.

#### Scenario: The examples of the document

- **WHEN** the examples of the document are read, words are sent from the tooltip and in the chat to a server that first answers `working`, and each example of an answer is given to pebble
- **THEN** the body of the first request of each has the fields of the example of a request of that place and no other, that of the second is the example of a question, and each example of an answer is shown as its kind

### Requirement: A request says which part and which words

A request SHALL be a `POST` of JSON to `/pebble/v1/requests` with an id of its own, the whole address of the page and the words as they were written. When it is sent from the tooltip it SHALL hold the part: its tag, its attributes, a path of selectors that leads to it, its text and its outer HTML.

#### Scenario: Words about a link

- **WHEN** the person picks a link in a list of a page whose address has a query and a fragment, writes two lines and presses `보내기`
- **THEN** the server gets one such request with the address, the two lines, the tag, the attributes, the text and the outer HTML of the link, and the path leads to that link in the document

#### Scenario: A part in an open shadow root

- **WHEN** the person picks an element inside an open shadow root and sends words
- **THEN** the path has two selectors, of which the first leads to the element that holds the shadow root and the second to the part inside it
