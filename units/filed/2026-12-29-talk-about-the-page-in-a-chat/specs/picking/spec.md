# picking

## MODIFIED Requirements

### Requirement: A hint says that pebble is on

While pebble is on and nothing is picked, the sentence `바꿀 곳을 눌러 주세요. Esc를 누르면 꺼져요` SHALL stand at the lower edge of the window with the button `채팅 열기` beside it, both whole in a window of 320 pixels too, and a screen reader SHALL be told the sentence. The button SHALL stand there too while the hint says something else. The hint SHALL take no pointer but on its button.

#### Scenario: Before and after a pick

- **WHEN** the person turns pebble on, then picks a part, and then ends the pick with Escape
- **THEN** the hint is shown, then not shown, and then shown again, each time with the role `status`

#### Scenario: The place of the hint

- **WHEN** the hint is shown in a window of 1,000 and in one of 320 pixels
- **THEN** the whole hint and its button are inside the window, and 16 pixels lie between the hint and the lower edge

#### Scenario: A part under the hint

- **WHEN** the person clicks a part of the page that lies under the hint
- **THEN** that part is picked

#### Scenario: The hint while the server works

- **WHEN** the server works on words of the tooltip, and the person presses Escape and then `채팅 열기`
- **THEN** the hint says that the server works, with the button, and the chat opens

#### Scenario: The pointer over the button of the hint

- **WHEN** the pointer moves over a part of the page and then over the button of the hint, which covers the part
- **THEN** the part is outlined first, and nothing is outlined while the pointer is over the button
