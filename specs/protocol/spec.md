# protocol

## Purpose

What goes between pebble and a server, so that anyone can build a server for it. The document `docs/protocol.md` states it whole.

## Requirements

### Requirement: The document and pebble say the same

Each request that pebble sends SHALL have the shape that `docs/protocol.md` gives for it, and pebble SHALL read each answer that the document gives as an example as the kind that it names, with the address and the offer that it holds. The document SHALL name its version, and SHALL say what a pebble and a server of the version before do with what the version added.

#### Scenario: The examples of the document

- **WHEN** the examples of the document are read, words are sent from the tooltip and in the chat to a server that first answers `working`, an offer is pressed in each and the server first answers `working` too, and each example of an answer is given to pebble
- **THEN** the body of the first request of each has the fields of the example of a request of that place and no other, that of the press has those of the example of a press, that of each question is the example of a question, and each example of an answer is shown as its kind, with its address and its offer where it has one

#### Scenario: The version of the document

- **WHEN** the document is read
- **THEN** it says that it is version 1.1, and its section on the versions names `see`, `offer` and `accepts` for a pebble of 1.0 and for a server of 1.0

### Requirement: A request says which part and which words

A request with words SHALL be a `POST` of JSON to `/pebble/v1/requests` with an id of its own, the whole address of the page and the words as they were written. When it is sent from the tooltip it SHALL hold the part: its tag, its attributes, a path of selectors that leads to it, its text and its outer HTML.

#### Scenario: Words about a link

- **WHEN** the person picks a link in a list of a page whose address has a query and a fragment, writes two lines and presses `보내기`
- **THEN** the server gets one such request with the address, the two lines, the tag, the attributes, the text and the outer HTML of the link, and the path leads to that link in the document

#### Scenario: A part in an open shadow root

- **WHEN** the person picks an element inside an open shadow root and sends words
- **THEN** the path has two selectors, of which the first leads to the element that holds the shadow root and the second to the part inside it

### Requirement: The part is told as it was when it was picked

The address of the page and the part SHALL be those of the moment of the pick.

#### Scenario: The page changes after the pick

- **WHEN** the person picks a part, the page changes its text and its class, takes it out and changes its own address without a load, and the person sends words
- **THEN** the request holds the address and each field of the part as they were at the moment of the pick

### Requirement: A large part is cut

A value of an attribute SHALL be cut after 1,000 characters, the text after 2,000 and the outer HTML after 20,000. A cut SHALL leave no half of a character that takes two units of UTF-16.

#### Scenario: A part with much in it

- **WHEN** the person picks a part whose attribute, text and outer HTML are longer than that, with a character of two units at each cut, and sends words
- **THEN** each arrives as long as its limit, and none holds half a character

### Requirement: Nothing of pebble is told of the page

The request SHALL hold nothing that pebble put into the page.

#### Scenario: A part that pebble stands in

- **WHEN** the person picks a modal dialog of the page, in which pebble then stands, and sends words, picks it again and sends other words
- **THEN** each field of the part is in both requests what it is on the page without pebble

### Requirement: The request comes from the extension and in the name of the person

Each request SHALL carry the cookies that the browser holds for the server, also those with `HttpOnly` and `SameSite`, and the origin of the extension. The page SHALL make no request, and SHALL get nothing of the answer.

#### Scenario: A person who is signed in

- **WHEN** the browser holds cookies of the server with `HttpOnly` and `SameSite=Lax` and with `SameSite=Strict`, the page has a policy that lets it connect to nothing and listens to each change of itself, and the person sends words to a server that answers `working` and then `said`
- **THEN** the sending and the question after it each carry the cookies and the origin of the extension, the page made no request, and it saw nothing of the text of the answer

### Requirement: The words go to the server that the person set and nowhere else

pebble SHALL follow no redirect of an answer.

#### Scenario: A server that sends on to another address

- **WHEN** the server answers with a redirect that keeps the method and the body, to another origin and then to another path of its own
- **THEN** nothing arrives at the address of either redirect, and the tooltip says each time that the answer could not be read

### Requirement: A request that did not end keeps its id

Until the server ended a request, sending the same words again SHALL send the same request with the same id. A request SHALL have an id of its own when the one before it ended, and when the words or the part are others.

#### Scenario: The same words after no end

- **WHEN** the server answers nothing that can be read, and the person presses `보내기` again
- **THEN** the second request equals the first

#### Scenario: Other words, another part and a request that ended

- **WHEN** the server answers nothing that can be read, the person changes the words and sends, picks another part and sends, gets the answer `failed`, and sends the same words again
- **THEN** the four requests have four ids, and the third is about the other part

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
