# pins

## Purpose

Each talk about a part of the page leaves a pin at that part, which opens the talk again.

## Requirements

### Requirement: A talk leaves a pin at its part

For each talk of the draft that has a place and is not settled, a pin SHALL stand at that point of its element, on the page that the talk is about. It SHALL be named by the name of the talk and its first words, and SHALL cover nothing of the page but itself. Where the points of several pins are so near that one would cover another, they SHALL stand side by side.

#### Scenario: A pin for each talk

- **WHEN** the person sends words about two parts, and about the page as a whole in the chat, and the draft holds the three talks and a settled one with a place
- **THEN** two pins stand on the page, each with the name and the words of its talk, and a click beside a pin picks the part

#### Scenario: Three talks at one point

- **WHEN** the draft holds three talks with one place, and the person presses each of the pins
- **THEN** no pin covers another, and each opens its own talk

#### Scenario: Pins of other pages

- **WHEN** the draft holds a talk of a page with a query, and the person opens the page with that query, with one more name in the query, with another value of the query, and a page of another path
- **THEN** the pin stands on the first two pages alone

### Requirement: A pin stays at its place

A pin SHALL stand at its point when the page scrolls and when the page or the draft moves the element or changes its size. While the element is not in the page or is not shown, no pin SHALL stand. Where the draft took the element out, the pin SHALL stand at the upper left corner of what follows at that place, or of the element around it when nothing follows.

#### Scenario: The part moves

- **WHEN** a talk has a place at a quarter of the width and half of the height of a part, the page scrolls, the page moves the part and makes it larger, and the draft makes it larger and moves it
- **THEN** the lower left corner of the pin is at that point of the part each time

#### Scenario: A part that the page took out

- **WHEN** the page takes the part of a pin out and puts it in again, and hides it and shows it again
- **THEN** no pin stands while the part is gone or hidden, and then it stands at the part again

#### Scenario: A part that the draft took out

- **WHEN** a change of a talk takes its own part out, once a part that another one follows and once the last one of its section
- **THEN** a pin stands at the upper left corner of the one that follows and one at that of the section, and each opens its talk

### Requirement: A pin opens its talk

The press of a pin SHALL open the tooltip at the part with what was said in the talk, the words of the person and the answers in their order, each as text. The field SHALL have the focus and SHALL be empty, but for words that were written in the tooltip and not sent. Words that are sent there SHALL belong to the conversation of the talk and SHALL carry its place.

#### Scenario: More words in a talk

- **WHEN** a talk holds two turns, of which one answer holds markup, and the person presses its pin, writes words and sends them
- **THEN** the tooltip shows the words and the answers of the two turns in their order as characters, with an empty field into which the letters go, the server gets the words with the conversation and the place of the talk and with the part, and the answer is shown there

#### Scenario: A pin while words stand in the tooltip

- **WHEN** the person wrote words in the tooltip at one part, and presses the pin of another
- **THEN** the tooltip stands at the other part with its talk, and the field holds the words

### Requirement: Each picked part begins a talk of its own

With a server that keeps a draft, the words about a part that was picked SHALL begin a conversation of their own, and words that follow in the same tooltip SHALL belong to it.

#### Scenario: Two parts, and more words about the second

- **WHEN** the person sends words about one part, picks another and sends words, and sends more words after the answer
- **THEN** the server gets three requests, the first with a conversation of its own and the other two with another one

### Requirement: The person goes on while the server works

With a server that keeps a draft, picking another part, pressing another pin or ending the pick while the server works SHALL leave the work of the first alone, and the tooltip SHALL be ready for new words.

#### Scenario: Two works at once

- **WHEN** the person sends words about one part, picks another part while the server works, sends words there, and the server ends the second and then the first
- **THEN** the server gets both, the tooltip at the second part shows its own end alone, and both changes are drawn

#### Scenario: Another talk while the server works

- **WHEN** the server works on words about a part, and the person presses the pin of another talk, sends words there, and presses Escape while the server works on both
- **THEN** the tooltip took the words at the pin, the server gets both and is asked about both until it ends them, and both changes are drawn

### Requirement: A pin shows the work and a new answer

From the press of `보내기` a pin SHALL stand at the part and show that the server works. When something came of the request that the person has not seen, the pin SHALL show it as new until its talk is opened, and the hint SHALL say `보낸 결과가 나왔어요` with the button `보기`, which opens the talk with it. The name of the pin SHALL tell the two too, as `작업 중` and `새 답`.

#### Scenario: An answer after the pick ended

- **WHEN** the person sends words about a part and presses Escape, the server works and then answers, and the person presses `보기` and then Escape
- **THEN** the pin shows the work and is named so, then the new answer and is named so, the talk opens with the answer, and after that the pin is as usual and the hint too

#### Scenario: Words that did not arrive after the tooltip went on

- **WHEN** the person sends words about one part and presses Escape, and the server drops the request
- **THEN** the hint says the sentence with `보기`, which opens the tooltip at the part with the sentence that the server was not reached and with the words

#### Scenario: A load while the server works on a talk

- **WHEN** pebble has the access to the address, the server works on a talk, the person loads the page again, and the server ends the work
- **THEN** the pin shows the work after the load, and then the change is drawn and the pin shows the new answer

### Requirement: The person settles a talk

The tooltip of a talk that the server keeps SHALL hold the button `해결`. Its press SHALL ask the server to settle the talk, SHALL close the tooltip, and the pin SHALL go. The changes of the talk SHALL stay drawn.

#### Scenario: A talk is settled

- **WHEN** the person opens a pin whose talk made a change, and presses `해결`
- **THEN** the server gets the conversation and the address of the page, the tooltip and the pin are gone, and the change is drawn

#### Scenario: A part without a talk

- **WHEN** the person picks a part about which nothing was said
- **THEN** the tooltip holds no `해결`
