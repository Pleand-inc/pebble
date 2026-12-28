## MODIFIED Requirements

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
